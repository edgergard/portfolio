import {
  BufferGeometry, CatmullRomCurve3, Color, ExtrudeGeometry,
  Float32BufferAttribute, LatheGeometry, Mesh, RingGeometry, Shape, SphereGeometry, SplineCurve,
  TorusGeometry, TorusKnotGeometry, TubeGeometry, Vector2, Vector3,
  type Material, type Matrix4, type MeshStandardMaterial, type Object3D,
} from 'three';

/** Points spread over a surface, and which way the surface faces at each of them. */
export type Cloud = { at: Float32Array; face: Float32Array };

/** A small seeded generator (mulberry32): the same dust on every visit, and pure in render. */
export const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);

  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** The running total of a geometry's triangle areas: where a random share of its surface is. */
const areasOf = (geometry: BufferGeometry) => {
  const { position } = geometry.attributes;
  const { index } = geometry;
  const count = (index ? index.count : position.count) / 3;
  const totals = new Float32Array(count);
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  let total = 0;

  for (let i = 0; i < count; i += 1) {
    a.fromBufferAttribute(position, index ? index.getX(i * 3) : i * 3);
    b.fromBufferAttribute(position, index ? index.getX(i * 3 + 1) : i * 3 + 1).sub(a);
    c.fromBufferAttribute(position, index ? index.getX(i * 3 + 2) : i * 3 + 2).sub(a);
    total += b.cross(c).length() / 2;
    totals[i] = total;
  }

  return { totals, total };
};

type Areas = ReturnType<typeof areasOf>;
type Solid = {
  geometry: BufferGeometry;
  areas: Areas;
  /** How much of the dust it gets. */
  weight: number;
  matrix?: Matrix4;
};

const corner = new Vector3();

/** One random point of the solid and its normal, into `at` and `face`. */
const pickPoint = (
  { geometry, areas, matrix }: Solid, random: () => number, at: Vector3, face: Vector3,
) => {
  const { position, normal } = geometry.attributes;
  const { index } = geometry;
  const wanted = random() * areas.total;
  let low = 0;
  let high = areas.totals.length - 1;

  while (low < high) {
    const middle = (low + high) >> 1;

    if (areas.totals[middle] < wanted) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }

  let u = random();
  let v = random();

  if (u + v > 1) {
    u = 1 - u;
    v = 1 - v;
  }

  at.set(0, 0, 0);
  face.set(0, 0, 0);

  for (let k = 0; k < 3; k += 1) {
    const vertex = index ? index.getX(low * 3 + k) : low * 3 + k;
    const share = k === 0 ? 1 - u - v : k === 1 ? u : v;

    at.addScaledVector(corner.fromBufferAttribute(position, vertex), share);
    face.addScaledVector(corner.fromBufferAttribute(normal, vertex), share);
  }

  if (matrix) {
    at.applyMatrix4(matrix);
    face.transformDirection(matrix);
  } else {
    face.normalize();
  }
};

/** Rows of grains from bottom to top; within a row they go around the upright axis. */
export const ROWS = 40;

/**
 * Puts the points in the same order in every cloud, bottom to top and around, so a grain flows to
 * the same region of the next form instead of crossing the whole stage.
 */
const orderOf = ({ at }: Cloud) => {
  const count = at.length / 3;
  const row = count / ROWS;
  const heights = new Float32Array(count);
  const angles = new Float32Array(count);
  const order = new Uint16Array(count);

  for (let i = 0; i < count; i += 1) {
    heights[i] = at[i * 3 + 1];
    angles[i] = Math.atan2(at[i * 3 + 2], at[i * 3]);
    order[i] = i;
  }

  order.sort((a, b) => heights[a] - heights[b]);

  for (let r = 0; r < ROWS; r += 1) {
    order.subarray(r * row, (r + 1) * row).sort((a, b) => angles[a] - angles[b]);
  }

  return order;
};

/** Spreads the points over the solids by weight; `onPoint` hears which solid each one is from. */
const scatter = (solids: Solid[], count: number, random: () => number) => {
  const cloud: Cloud = { at: new Float32Array(count * 3), face: new Float32Array(count * 3) };
  const from = new Uint16Array(count);
  const total = solids.reduce((sum, { weight }) => sum + weight, 0);
  const [at, face] = [new Vector3(), new Vector3()];
  let which = 0;
  let passed = solids[0].weight;

  for (let i = 0; i < count; i += 1) {
    while (((i + 0.5) / count) * total > passed && which < solids.length - 1) {
      which += 1;
      passed += solids[which].weight;
    }

    pickPoint(solids[which], random, at, face);
    at.toArray(cloud.at, i * 3);
    face.toArray(cloud.face, i * 3);
    from[i] = which;
  }

  const sorted: Cloud = { at: new Float32Array(count * 3), face: new Float32Array(count * 3) };
  const order = orderOf(cloud);

  for (let i = 0; i < count * 3; i += 1) {
    const k = order[Math.floor(i / 3)] * 3 + (i % 3);

    sorted.at[i] = cloud.at[k];
    sorted.face[i] = cloud.face[k];
  }

  return { cloud: sorted, from: order.map(o => from[o]) };
};

type Vec3 = [number, number, number];

const colorOf = (material: Material) => {
  const { color, emissive } = material as MeshStandardMaterial;

  // Glowing parts are black and shine in their colour.
  return emissive && emissive.r + emissive.g + emissive.b > 0
    ? emissive
    : color ?? new Color('#c4c4ca');
};

/** Dust in the shape and the colours of the model or one of its parts, in the space of `space`. */
export const dustOf = (model: Object3D, space: Object3D, count: number, random: () => number) => {
  const solids: Solid[] = [];
  const colors: Color[] = [];
  const known = new Map<BufferGeometry, Areas>();

  space.updateWorldMatrix(true, false);
  const toSpace = space.matrixWorld.clone().invert();

  model.traverse((object) => {
    const { full } = object.userData as { full?: Vec3 };

    if (!(object instanceof Mesh) || !full) {
      return;
    }

    // A part may be popping in or out right now; the dust takes its whole size.
    const { x, y, z } = object.scale;

    object.scale.set(...full);
    object.updateWorldMatrix(true, false);
    const geometry = object.geometry as BufferGeometry;
    const matrix = object.matrixWorld.clone().premultiply(toSpace);
    const areas = known.get(geometry) ?? areasOf(geometry);

    known.set(geometry, areas);
    object.scale.set(x, y, z);
    solids.push({
      geometry, areas, matrix, weight: areas.total * Math.cbrt(Math.abs(matrix.determinant())) ** 2,
    });
    colors.push(colorOf(object.material as Material));
  });

  if (solids.length === 0) {
    return null;
  }

  const { cloud, from } = scatter(solids, count, random);
  const tint = new Float32Array(count * 3);

  from.forEach((which, i) => colors[which].toArray(tint, i * 3));

  return { ...cloud, tint };
};

const curve = (points: Vec3[], closed = false) =>
  new CatmullRomCurve3(points.map(p => new Vector3(...p)), closed);

const tube = (points: Vec3[], radius: number) =>
  new TubeGeometry(curve(points), points.length * 8, radius, 8);

const rod = (from: Vec3, to: Vec3, radius: number) =>
  new TubeGeometry(curve([from, to]), 1, radius, 8);

/** A ring lying flat at a height. */
const hoop = (radius: number, thickness: number, y: number) =>
  new TorusGeometry(radius, thickness, 8, 56).rotateX(Math.PI / 2).translate(0, y, 0);

/** A smooth profile (radius, height) spun around the upright axis. */
const spun = (profile: [number, number][]) =>
  new LatheGeometry(
    new SplineCurve(profile.map(([x, y]) => new Vector2(x, y)))
      .getPoints(profile.length * 8).map(p => p.setX(Math.max(0, p.x))),
    48,
  );

/** An outline blown up like a cushion. */
const cushion = (outline: (angle: number) => [number, number], depth: number) => {
  const geometry = new SphereGeometry(1, 72, 36);
  const { position } = geometry.attributes;

  for (let i = 0; i < position.count; i += 1) {
    // The sphere's poles point at the visitor.
    const [x, y, z] = [position.getX(i), position.getZ(i), -position.getY(i)];
    const [ox, oy] = outline(Math.atan2(x, y));
    const reach = Math.hypot(x, y);

    position.setXYZ(i, ox * reach, oy * reach, z * depth);
  }

  geometry.computeVertexNormals();

  return geometry;
};

/** Flat faces, three corners each. */
const folded = (corners: number[][]) => {
  const geometry = new BufferGeometry();

  geometry.setAttribute('position', new Float32BufferAttribute(corners.flat(), 3));
  geometry.computeVertexNormals();

  return geometry;
};

const planet = () => [
  { geometry: new SphereGeometry(0.5, 48, 24), share: 0.56 },
  { geometry: new RingGeometry(0.66, 0.76, 96).rotateX(-1.3).rotateZ(-0.38), share: 0.2 },
  { geometry: new RingGeometry(0.79, 0.93, 96).rotateX(-1.3).rotateZ(-0.38), share: 0.24 },
];

/** A cube in a cube, corner to corner. */
const cube = () => {
  const [big, small] = [0.56, 0.27];
  const ends = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [i & 1, i & 2, i & 4].map(bit => (bit ? 1 : -1)));
  const at = (i: number, size: number) => ends[i].map(v => v * size) as Vec3;
  const edges = ends.flatMap((_, i) =>
    [1, 2, 4].filter(bit => !(i & bit)).map(bit => [i, i | bit]));

  // Seen from a corner, or it is just squares.
  return [
    ...edges.map(([a, b]) => ({ geometry: rod(at(a, big), at(b, big), 0.02), share: 5 })),
    ...edges.map(([a, b]) => ({ geometry: rod(at(a, small), at(b, small), 0.014), share: 2.2 })),
    ...ends.map((_, i) => ({ geometry: rod(at(i, small), at(i, big), 0.01), share: 1.3 })),
  ].map(({ geometry, share }) => ({ geometry: geometry.rotateY(0.4), share }));
};

const heart = () => [{
  geometry: cushion(t => [
    0.046 * 16 * Math.sin(t) ** 3,
    0.046 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) + 0.1,
  ], 0.34),
  share: 1,
}];

const bulb = () => [
  {
    geometry: spun([
      [0.2, -0.42], [0.22, -0.3], [0.36, -0.06], [0.5, 0.2], [0.46, 0.5], [0.27, 0.7], [0, 0.77],
    ]),
    share: 0.6,
  },
  ...[-0.48, -0.56, -0.64].map(y => ({ geometry: hoop(0.19, 0.03, y), share: 0.07 })),
  { geometry: spun([[0, -0.79], [0.1, -0.76], [0.15, -0.68]]), share: 0.04 },
  {
    geometry: tube([
      [-0.07, -0.4, 0], [-0.15, 0.1, 0], [-0.17, 0.24, 0], [-0.09, 0.12, 0], [-0.04, 0.27, 0],
      [0.04, 0.12, 0], [0.09, 0.27, 0], [0.17, 0.2, 0], [0.15, 0.1, 0], [0.07, -0.4, 0],
    ], 0.012),
    share: 0.15,
  },
];

const helix = () => {
  const steps = Array.from({ length: 33 }, (_, i) => i / 32);
  const strand = (turn: number) => steps.map((s): Vec3 => {
    const angle = s * Math.PI * 3.4 + turn;

    return [0.36 * Math.cos(angle), (s - 0.5) * 1.62, 0.36 * Math.sin(angle)];
  });
  const [one, two] = [strand(0), strand(Math.PI)];

  return [
    { geometry: tube(one, 0.05), share: 0.38 },
    { geometry: tube(two, 0.05), share: 0.38 },
    ...one.map((point, i) => ({
      geometry: rod(point, two[i], 0.012), share: i % 2 ? 0.015 : 0,
    })),
  ];
};

const rocket = () => {
  const fin = new Shape([[0.2, -0.1], [0.47, -0.42], [0.45, -0.66], [0.19, -0.46]]
    .map(([x, y]) => new Vector2(x, y)));

  return [
    {
      geometry: spun([
        [0.17, -0.5], [0.25, -0.2], [0.28, 0.12], [0.22, 0.46], [0.1, 0.74], [0, 0.86],
      ]),
      share: 0.56,
    },
    ...[0, 1, 2].map(i => ({
      geometry: new ExtrudeGeometry(fin, { depth: 0.03, bevelEnabled: false })
        .translate(0, 0, -0.015).rotateY((i * 2 * Math.PI) / 3 + 0.5),
      share: 0.09,
    })),
    { geometry: new TorusGeometry(0.1, 0.022, 8, 32).translate(0, 0.24, 0.26), share: 0.07 },
    { geometry: spun([[0, -0.9], [0.07, -0.78], [0.13, -0.64], [0.12, -0.54]]), share: 0.1 },
    // On its way up and to the right.
  ].map(({ geometry, share }) => ({ geometry: geometry.rotateZ(-0.34), share }));
};

const knot = () => [{ geometry: new TorusKnotGeometry(0.46, 0.13, 160, 16), share: 1 }];

const cup = () => {
  const steam = (x: number, low: number, high: number) =>
    tube(Array.from({ length: 13 }, (_, i): Vec3 => [
      x + 0.045 * Math.sin((i / 12) * Math.PI * 3), low + ((high - low) * i) / 12, 0,
    ]), 0.018);

  return [
    {
      geometry: spun([
        [0, -0.52], [0.26, -0.52], [0.4, -0.36], [0.45, -0.08], [0.46, 0.18], [0.43, 0.18],
      ]),
      share: 0.52,
    },
    { geometry: hoop(0.455, 0.02, 0.19), share: 0.1 },
    {
      geometry: new TorusGeometry(0.18, 0.045, 10, 32, Math.PI * 1.1)
        .rotateZ(-Math.PI * 0.55).translate(0.46, -0.1, 0),
      share: 0.12,
    },
    {
      geometry: new RingGeometry(0.34, 0.7, 64).rotateX(-Math.PI / 2).translate(0, -0.57, 0),
      share: 0.12,
    },
    { geometry: steam(-0.16, 0.32, 0.72), share: 0.045 },
    { geometry: steam(0, 0.36, 0.84), share: 0.05 },
    { geometry: steam(0.16, 0.32, 0.72), share: 0.045 },
  ];
};

/** A paper plane, nose to the upper right. */
const plane = () => {
  const nose: Vec3 = [0.8, 0, 0];
  const keel: Vec3 = [-0.54, 0, 0];
  const low = [-0.52, -0.34, 0];
  const wing = (side: number) => [-0.8, 0.16, 0.7 * side];
  // The tail is notched where the wings meet, or it would look like a wedge.
  const fold = (side: number) => [-0.54, 0.04, 0.06 * side];

  return [
    // Both wings face up, to the light.
    { geometry: folded([nose, fold(1), wing(1), nose, wing(-1), fold(-1)]), share: 0.7 },
    { geometry: folded([1, -1].flatMap(side => [nose, fold(side), low])), share: 0.24 },
    { geometry: rod(nose, keel, 0.008), share: 0.06 },
  ].map(({ geometry, share }) => ({
    geometry: geometry.rotateX(0.62).rotateZ(0.42), share,
  }));
};

/** Ten folds from a peak in the middle, on both sides. */
const star = () => {
  const tip = (i: number) => {
    const [reach, angle] = [i % 2 ? 0.34 : 0.84, (i * Math.PI) / 5];

    return [reach * Math.sin(angle), reach * Math.cos(angle) - 0.05, 0];
  };

  const folds = Array.from({ length: 10 }, (_, i) => [
    [0, -0.05, 0.24], tip(i + 1), tip(i), [0, -0.05, -0.24], tip(i), tip(i + 1),
  ]);

  return [{ geometry: folded(folds.flat()), share: 1 }];
};

/** What the dust tries out while Claude thinks, in this order: things and pure forms in turns. */
export const FORMS = [planet, heart, cube, bulb, helix, rocket, knot, cup, star, plane];

/** One of the forms, by number, as so many points. */
export const formOf = (which: number, count: number): Cloud => {
  const solids = FORMS[which]().map(({ geometry, share }) => ({
    geometry, areas: areasOf(geometry), weight: share,
  }));
  const { cloud } = scatter(solids, count, seeded(which));

  solids.forEach(({ geometry }) => geometry.dispose());

  return cloud;
};

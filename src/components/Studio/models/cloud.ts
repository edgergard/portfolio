import { slab, type Point, type Vec3 } from './shapes';

/** The same outline lying on the ground, as a path for a tube. */
export const rim = (width: number, depth: number, radius: number) =>
  slab(width, depth, radius).map(([x, z]): Vec3 => [x, 0, z]);

/** A closed outline with soft corners: every corner becomes a short curve. */
const soften = (corners: Point[], radii: number[]): Point[] =>
  corners.flatMap((corner, i) => {
    const before = corners[(i + corners.length - 1) % corners.length];
    const after = corners[(i + 1) % corners.length];
    const towards = (to: Point): Point => {
      const length = Math.hypot(to[0] - corner[0], to[1] - corner[1]);

      return [
        corner[0] + ((to[0] - corner[0]) / length) * radii[i],
        corner[1] + ((to[1] - corner[1]) / length) * radii[i],
      ];
    };

    const [a, b] = [towards(before), towards(after)];

    return [0, 0.25, 0.5, 0.75, 1].map((t): Point => [
      (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * corner[0] + t * t * b[0],
      (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * corner[1] + t * t * b[1],
    ]);
  });

const arrow = soften(
  [
    [0, 0.46], [0.42, 0.02], [0.16, 0.02], [0.16, -0.4],
    [-0.16, -0.4], [-0.16, 0.02], [-0.42, 0.02],
  ],
  [0.09, 0.09, 0.04, 0.07, 0.07, 0.04, 0.09],
);

/** Heights of the three units and of what stands on their fronts. */
const UNITS = [0.52, 1.12, 1.72];
const FRONT = 0.76;
const TOP = 2;
const CLOUD = 2.74;

const unit = (name: string, y: number) =>
  ({ shape: 'box', name, color: '#e4e4e7', finish: 'gloss', size: [2.2, 0.56, 1.4], round: 0.13, at: [0, y, 0] });
const panel = (y: number) =>
  ({ shape: 'extrude', name: 'Front panel', color: '#1e1e21', finish: 'gloss', outline: slab(1.7, 0.36, 0.1), depth: 0.05, bevel: 0.015, at: [0, y, 0.71] });

/** A ball of the cloud: x, height above its flat bottom, z, radius. */
const puff = (name: string, x: number, y: number, z: number, radius: number) =>
  ({ shape: 'sphere', name, color: '#ffffff', finish: 'gloss', radius, at: [x, CLOUD + y, z] });

export const parts: unknown[] = [
  { shape: 'extrude', name: 'Base', color: '#1e1e21', outline: slab(2.66, 1.9, 0.5), depth: 0.12, bevel: 0.02, at: [0, 0.08, 0], turn: [-90, 0, 0] },
  { shape: 'tube', name: 'Base edge', color: '#e4e4e7', finish: 'metal', path: rim(2.6, 1.84, 0.47), radius: 0.03, closed: true, at: [0, 0.16, 0] },
  { shape: 'box', name: 'Rack core', color: '#3a3a40', size: [1.96, 1.8, 1.2], round: 0.05, at: [0, 1.08, 0] },
  unit('Bottom unit', UNITS[0]),
  unit('Middle unit', UNITS[1]),
  unit('Top unit', UNITS[2]),
  panel(UNITS[0]),
  panel(UNITS[1]),
  panel(UNITS[2]),
  { shape: 'tube', name: 'Handles', color: '#c4c4ca', finish: 'metal', path: [[0, -0.15, 0], [0, -0.14, 0.1], [0, 0, 0.13], [0, 0.14, 0.1], [0, 0.15, 0]], radius: 0.038, at: [0.98, UNITS[1], 0.68], grid: { count: [1, 3, 1], gap: [0, 0.6, 0] }, mirror: 'x' },
  { shape: 'box', name: 'Wide drives', color: '#6b6b73', finish: 'gloss', size: [0.52, 0.22, 0.06], round: 0.028, at: [-0.23, UNITS[0], FRONT + 0.02], grid: { count: [2, 1, 1], gap: [0.58, 0, 0] } },
  { shape: 'box', name: 'Drive lines', color: '#ffffff', finish: 'glow', size: [0.3, 0.045, 0.02], at: [-0.23, UNITS[0], FRONT + 0.055], grid: { count: [2, 1, 1], gap: [0.58, 0, 0] } },
  { shape: 'box', name: 'Drives', color: '#c4c4ca', finish: 'gloss', size: [0.22, 0.24, 0.06], round: 0.028, at: [-0.23, UNITS[1], FRONT + 0.02], grid: { count: [4, 1, 1], gap: [0.29, 0, 0] } },
  { shape: 'box', name: 'Burgundy drive', color: '#d0213f', finish: 'gloss', size: [0.24, 0.26, 0.12], round: 0.03, at: [-0.085, UNITS[1], FRONT + 0.05] },
  { shape: 'box', name: 'Vents', color: '#9a9aa2', size: [0.055, 0.22, 0.03], round: 0.012, at: [-0.23, UNITS[2], FRONT], grid: { count: [8, 1, 1], gap: [0.14, 0, 0] } },
  { shape: 'sphere', name: 'White lights', color: '#ffffff', finish: 'glow', radius: 0.05, at: [0.485, UNITS[1], FRONT + 0.01], grid: { count: [2, 3, 1], gap: [0.14, 0.6, 0] } },
  { shape: 'sphere', name: 'Burgundy lights', color: '#d0213f', finish: 'glow', radius: 0.05, at: [0.695, UNITS[1], FRONT + 0.01], grid: { count: [1, 3, 1], gap: [0, 0.6, 0] } },
  { shape: 'box', name: 'Side vents', color: '#6b6b73', size: [0.03, 0.22, 0.06], round: 0.012, at: [1.1, UNITS[1], 0], grid: { count: [1, 3, 4], gap: [0, 0.6, 0.19] }, mirror: 'x' },
  { shape: 'extrude', name: 'Back panels', color: '#1e1e21', finish: 'gloss', outline: slab(1.7, 0.36, 0.1), depth: 0.05, bevel: 0.015, at: [0, UNITS[1], -0.71], grid: { count: [1, 3, 1], gap: [0, 0.6, 0] } },
  { shape: 'torus', name: 'Fans', color: '#9a9aa2', radius: 0.1, tube: 0.025, at: [0, UNITS[1], -0.76], grid: { count: [4, 3, 1], gap: [0.38, 0.6, 0] } },
  { shape: 'cylinder', name: 'Ports', color: '#1e1e21', finish: 'gloss', radius: 0.16, top: 0.13, height: 0.1, at: [0, TOP + 0.04, 0.25], grid: { count: [3, 1, 1], gap: [0.7, 0, 0] } },
  { shape: 'tube', name: 'Main cable', color: '#d0213f', finish: 'glow', path: [[0, 0, 0], [0, 0.4, 0], [0, 0.85, 0]], radius: 0.045, at: [0, TOP + 0.06, 0.25] },
  { shape: 'tube', name: 'Side cables', color: '#ffffff', finish: 'glow', path: [[0, 0, 0], [0.02, 0.16, 0], [0.12, 0.34, 0], [0.22, 0.52, 0], [0.24, 0.85, 0]], radius: 0.045, at: [0.7, TOP + 0.06, 0.25], mirror: 'x' },
  { shape: 'sphere', name: 'Packet', color: '#ffffff', finish: 'gloss', radius: 0.11, at: [0, TOP + 0.44, 0.25] },
  { shape: 'sphere', name: 'Packet', color: '#d0213f', finish: 'gloss', radius: 0.11, at: [-0.78, TOP + 0.33, 0.25] },
  { shape: 'sphere', name: 'Packet', color: '#d0213f', finish: 'gloss', radius: 0.11, at: [0.88, TOP + 0.5, 0.25] },
  puff('Cloud', 0.02, 0.84, 0, 0.82),
  { shape: 'box', name: 'Cloud floor', color: '#ffffff', finish: 'gloss', size: [2, 0.7, 1.2], round: 0.3, at: [0.02, CLOUD + 0.36, 0] },
  puff('Cloud left', -0.68, 0.76, -0.04, 0.6),
  puff('Cloud right', 0.76, 0.7, -0.04, 0.54),
  puff('Left puff', -1.14, 0.5, 0, 0.5),
  puff('Right puff', 1.18, 0.45, 0, 0.45),
  puff('Front puff', -0.62, 0.42, 0.4, 0.42),
  puff('Front puff', 0.66, 0.39, 0.4, 0.39),
  puff('Back puff', 0.6, 0.46, -0.38, 0.46),
  puff('Back puff', -0.46, 0.5, -0.4, 0.5),
  { shape: 'extrude', name: 'Upload arrow', color: '#d0213f', finish: 'gloss', outline: arrow, depth: 0.28, bevel: 0.03, at: [0.02, CLOUD + 0.8, 0.75] },
];

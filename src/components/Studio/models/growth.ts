import { slab, type Point, type Vec3 } from './shapes';

/** A slice of a donut between two angles, in degrees from the right, counterclockwise. */
const slice = (from: number, to: number, outer: number, inner: number): Point[] => {
  const arc = (radius: number, a: number, b: number) =>
    Array.from({ length: 20 }, (_, i): Point => {
      const angle = ((a + ((b - a) * i) / 19) * Math.PI) / 180;

      return [radius * Math.cos(angle), radius * Math.sin(angle)];
    });

  return [...arc(outer, from, to), ...arc(inner, to, from)];
};

const DECK = 0.2;
const BAR = { width: 0.54, depth: 0.68, z: 0.15 };

export const bar = (name: string, color: string, x: number, height: number, finish = 'gloss') => ({
  shape: 'box', name, color, finish,
  size: [BAR.width, height, BAR.depth], round: 0.1, at: [x, DECK + height / 2 - 0.02, BAR.z],
});

/** A curve that climbs faster and faster from the left end of the row; `forward` brings its end closer to the viewer. */
export const climb = (x: number, y: number, power: number, forward = 0): Vec3[] =>
  Array.from({ length: 11 }, (_, i): Vec3 => {
    const t = i / 10;

    const out = forward * t * t * (3 - 2 * t);

    return [-1.76 + (x + 1.76) * t, 1.05 + (y - 1.05) * t ** power, BAR.z + out];
  });

/** The trend arrow along a path: its round tail, the tube and the head, which looks along the end of the path. */
export const arrow = (path: Vec3[]) => {
  const [before, end] = path.slice(-2);
  const d = end.map((v, i) => v - before[i]);
  const long = Math.hypot(...d);
  const turn = [
    (Math.atan2(d[2], d[1]) * 180) / Math.PI,
    0,
    (Math.asin(-d[0] / long) * 180) / Math.PI,
  ];

  return [
    { shape: 'sphere', name: 'Arrow start', color: '#ffffff', finish: 'gloss', radius: 0.17, at: path[0] },
    { shape: 'tube', name: 'Trend arrow', color: '#ffffff', finish: 'gloss', path, radius: 0.1 },
    {
      shape: 'lathe', name: 'Arrow head', color: '#ffffff', finish: 'gloss',
      profile: [
        [0, -0.12], [0.22, -0.13], [0.3, -0.1], [0.3, -0.03],
        [0.2, 0.18], [0.08, 0.42], [0.035, 0.48], [0, 0.49],
      ],
      at: end, turn,
    },
  ];
};

const DONUT: Vec3 = [-1.2, 2.7, -0.8];
const CARD: Vec3 = [1.68, 1.36, 0.72];
const TILE: Vec3 = [2.18, 1.79, 0.86];

const wedge = (name: string, color: string, from: number, to: number, out = 0) => {
  const middle = (((from + to) / 2) * Math.PI) / 180;

  return {
    shape: 'extrude', name, color, finish: 'gloss', outline: slice(from, to, 0.72, 0.36), depth: 0.18, bevel: 0.03,
    at: [DONUT[0] + out * Math.cos(middle), DONUT[1] + out * Math.sin(middle), DONUT[2]],
  };
};

/** Something on the front of a card, measured from the card's middle. */
const on = ([x, y, z]: Vec3, dx: number, dy: number, dz: number): Vec3 => [x + dx, y + dy, z + dz];

export const parts: unknown[] = [
  { shape: 'cylinder', name: 'Base', color: '#1e1e21', radius: 1.98, top: 1.9, height: DECK, at: [0, DECK / 2, 0] },
  { shape: 'torus', name: 'Base edge', color: '#e4e4e7', finish: 'metal', radius: 1.91, tube: 0.045, at: [0, DECK, 0], turn: [90, 0, 0] },
  { shape: 'extrude', name: 'Floor', color: '#3a3a40', outline: slab(3.04, 1.12, 0.24), depth: 0.04, bevel: 0.015, at: [-0.24, DECK + 0.02, 0.21], turn: [-90, 0, 0] },
  bar('First bar', '#6b6b73', -1.46, 0.55),
  bar('Second bar', '#9a9aa2', -0.85, 0.9),
  bar('Third bar', '#c4c4ca', -0.24, 1.32),
  bar('Fourth bar', '#ffffff', 0.37, 1.84),
  bar('Last bar', '#b8233f', 0.98, 2.55),
  { shape: 'capsule', name: 'Bar labels', color: '#c4c4ca', radius: 0.05, height: 0.24, at: [-0.545, DECK + 0.06, 0.64], turn: [0, 0, 90], stretch: [0.5, 1, 1], grid: { count: [4, 1, 1], gap: [0.61, 0, 0] } },
  { shape: 'capsule', name: 'Last label', color: '#d0213f', finish: 'glow', radius: 0.05, height: 0.24, at: [0.98, DECK + 0.06, 0.64], turn: [0, 0, 90], stretch: [0.5, 1, 1] },
  { shape: 'cylinder', name: 'Donut foot', color: '#3a3a40', finish: 'gloss', radius: 0.28, top: 0.22, height: 0.1, at: [DONUT[0], 0.25, DONUT[2]] },
  { shape: 'cylinder', name: 'Donut stand', color: '#c4c4ca', finish: 'metal', radius: 0.05, height: 1.76, at: [DONUT[0], 1.14, DONUT[2]] },
  { shape: 'capsule', name: 'Donut holder', color: '#1e1e21', finish: 'gloss', radius: 0.1, height: 0.12, at: [DONUT[0], 1.92, DONUT[2]] },
  wedge('White slice', '#ffffff', 95, 204),
  wedge('Light slice', '#9a9aa2', 215, 294),
  wedge('Dark slice', '#3a3a40', 305, 365),
  wedge('Best slice', '#d0213f', 14, 86, 0.18),
  ...arrow(climb(1.14, 3.72, 1.65)),
  { shape: 'cylinder', name: 'Card foot', color: '#3a3a40', finish: 'gloss', radius: 0.17, top: 0.13, height: 0.1, at: [CARD[0] - 0.1, 0.25, CARD[2]] },
  { shape: 'cylinder', name: 'Card stand', color: '#c4c4ca', finish: 'metal', radius: 0.04, height: 0.8, at: [CARD[0] - 0.1, 0.68, CARD[2]] },
  { shape: 'extrude', name: 'Chart card', color: '#ffffff', finish: 'gloss', outline: slab(1.08, 0.78, 0.15), depth: 0.06, bevel: 0.02, at: CARD },
  { shape: 'box', name: 'Card title', color: '#3a3a40', size: [0.4, 0.075, 0.03], round: 0.012, at: on(CARD, -0.23, 0.22, 0.06) },
  { shape: 'tube', name: 'Small line chart', color: '#d0213f', finish: 'glow', path: [[-0.4, -0.22, 0.075], [-0.22, -0.1, 0.075], [-0.04, -0.17, 0.075], [0.12, -0.04, 0.075], [0.27, 0.01, 0.075]], radius: 0.032, at: CARD },
  { shape: 'sphere', name: 'Chart point', color: '#d0213f', finish: 'glow', radius: 0.07, at: on(CARD, 0.27, 0.01, 0.075) },
  { shape: 'extrude', name: 'Percent badge', color: '#1e1e21', finish: 'gloss', outline: slab(0.58, 0.58, 0.285), depth: 0.06, bevel: 0.02, at: TILE },
  { shape: 'capsule', name: 'Percent line', color: '#ffffff', finish: 'glow', radius: 0.026, height: 0.25, at: on(TILE, 0, 0, 0.06), turn: [0, 0, -38] },
  { shape: 'torus', name: 'Percent circle', color: '#ffffff', finish: 'glow', radius: 0.055, tube: 0.024, at: on(TILE, -0.1, 0.085, 0.06) },
  { shape: 'torus', name: 'Percent circle', color: '#ffffff', finish: 'glow', radius: 0.055, tube: 0.024, at: on(TILE, 0.1, -0.085, 0.06) },
];

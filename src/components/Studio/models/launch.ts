import { slab, type Vec3 } from './shapes';

type Matrix = [Vec3, Vec3, Vec3];
type Place = { at: Vec3; turn: Vec3 };

const rad = (degrees: number) => (degrees * Math.PI) / 180;
const neat = (n: number) => Math.round(n * 1000) / 1000 + 0;

/** The rotation three.js makes of a part's `turn`. */
const rotation = ([x, y, z]: Vec3): Matrix => {
  const [a, b, c, d, e, f] = [x, y, z].flatMap(turn => [Math.cos(rad(turn)), Math.sin(rad(turn))]);

  return [
    [c * e, -c * f, d],
    [a * f + b * e * d, a * e - b * f * d, -b * c],
    [b * f - a * e * d, b * e + a * f * d, a * c],
  ];
};

const times = (a: Matrix, b: Matrix) =>
  a.map(row =>
    [0, 1, 2].map(i => row[0] * b[0][i] + row[1] * b[1][i] + row[2] * b[2][i])) as Matrix;

/** Places parts on something that leans: `at` and `turn` are given as if it stood upright at the origin. */
export const leaning = (origin: Vec3, lean: Vec3) => {
  const frame = rotation(lean);

  return (at: Vec3 = [0, 0, 0], turn: Vec3 = [0, 0, 0]): Place => {
    const m = times(frame, rotation(turn));
    const flat = Math.abs(m[0][2]) > 0.99999;
    const angles = [
      flat ? Math.atan2(m[2][1], m[1][1]) : Math.atan2(-m[1][2], m[2][2]),
      Math.asin(Math.max(-1, Math.min(1, m[0][2]))),
      flat ? 0 : Math.atan2(-m[0][1], m[0][0]),
    ];

    return {
      at: frame.map((row, i) =>
        neat(origin[i] + row[0] * at[0] + row[1] * at[1] + row[2] * at[2])) as Vec3,
      turn: angles.map(angle => neat((angle * 180) / Math.PI)) as Vec3,
    };
  };
};

/** On the open lid: x to the right, y up from the hinge, z out of the screen. */
const lid = leaning([0, 0.19, -0.74], [-12, 0, 0]);

/** On the rocket: y runs along it from the bottom of the body. */
export const rocket = leaning([0.25, 2.1, 0.2], [0, 0, -15]);

/** A line of code on the screen, from `left`. */
const code = (color: string, left: number, y: number, width: number) =>
  ({ shape: 'box', name: 'Code', color, finish: 'glow', size: [width, 0.09, 0.02], ...lid([neat(left + width / 2), y, 0.105]) });

/** A ball of smoke, or two of them `apart`. */
const puff = (color: string, radius: number, at: Vec3, apart = 0) =>
  ({ shape: 'sphere', name: 'Smoke', color, radius, at, ...(apart && { grid: { count: [2, 1, 1], gap: [apart, 0, 0] } }) });

/** One of three fins, `angle` degrees away from the window. */
const fin = (angle: number) => ({
  shape: 'extrude', name: 'Fin', color: '#b8233f', finish: 'gloss', depth: 0.06, bevel: 0.025, smooth: true,
  outline: [[0.26, 0.66], [0.56, 0.46], [0.78, 0.05], [0.77, -0.28], [0.56, -0.1], [0.24, 0.04]],
  ...rocket([0, 0, 0], [0, angle - 90, 0]),
});

export const parts: unknown[] = [
  { shape: 'extrude', name: 'Laptop', color: '#c4c4ca', finish: 'gloss', outline: slab(3.2, 1.88, 0.22), depth: 0.12, bevel: 0.03, at: [0, 0.1, 0.18], turn: [-90, 0, 0] },
  { shape: 'extrude', name: 'Keyboard', color: '#9a9aa2', outline: slab(2.94, 1.04, 0.08), depth: 0.02, at: [0, 0.198, -0.12], turn: [-90, 0, 0] },
  { shape: 'box', name: 'Keys', color: '#1e1e21', size: [0.195, 0.07, 0.195], round: 0.025, at: [0, 0.235, -0.12], grid: { count: [12, 1, 4], gap: [0.24, 0, 0.245] } },
  // Covers the two small keys under it.
  { shape: 'box', name: 'Enter key', color: '#d0213f', size: [0.44, 0.08, 0.2], round: 0.025, at: [1.2, 0.236, 0.0025] },
  { shape: 'extrude', name: 'Trackpad', color: '#9a9aa2', finish: 'gloss', outline: slab(1.1, 0.52, 0.08), depth: 0.02, at: [0, 0.198, 0.75], turn: [-90, 0, 0] },
  { shape: 'cylinder', name: 'Hinge', color: '#3a3a40', radius: 0.07, height: 2.5, at: [0, 0.2, -0.74], turn: [0, 0, 90] },
  { shape: 'extrude', name: 'Lid', color: '#c4c4ca', finish: 'gloss', outline: slab(3.2, 2.06, 0.2), depth: 0.08, bevel: 0.03, ...lid([0, 1.1, 0]) },
  { shape: 'extrude', name: 'Screen', color: '#0a0a0b', finish: 'gloss', outline: slab(3.1, 1.96, 0.16), depth: 0.04, ...lid([0, 1.1, 0.07]) },
  { shape: 'extrude', name: 'Lid badge', color: '#b8233f', finish: 'gloss', outline: [[0, 0.28], [0.27, 0], [0.11, 0], [0.11, -0.26], [-0.11, -0.26], [-0.11, 0], [-0.27, 0]], depth: 0.03, bevel: 0.015, ...lid([0, 1.12, -0.08]) },
  { shape: 'box', name: 'Window bar', color: '#3a3a40', finish: 'glow', size: [2.84, 0.19, 0.02], ...lid([0, 1.88, 0.105]) },
  { shape: 'sphere', name: 'Window buttons', color: '#d0213f', finish: 'glow', radius: 0.05, stretch: [1, 1, 0.4], ...lid([-1.15, 1.88, 0.12]), grid: { count: [3, 1, 1], gap: [0.16, 0, 0] } },
  code('#d0213f', -1.32, 1.6, 0.5),
  code('#9a9aa2', -0.72, 1.6, 1.5),
  code('#ffffff', -1.12, 1.36, 0.85),
  code('#6b6b73', -1.12, 1.12, 2.35),
  code('#d0213f', -1.32, 0.88, 0.42),
  puff('#c4c4ca', 0.34, [-0.1, 0.41, -0.2], 1.08),
  puff('#ffffff', 0.36, [-0.32, 0.45, 0.02]),
  puff('#e4e4e7', 0.33, [0.17, 0.5, 0.04]),
  puff('#ffffff', 0.22, [-0.08, 0.32, 0.22], 1.22),
  puff('#e4e4e7', 0.17, [0.13, 0.3, 0.37]),
  puff('#e4e4e7', 0.18, [-0.35, 0.86, 0.06]),
  puff('#ffffff', 0.25, [-0.08, 0.85, 0.17]),
  { shape: 'lathe', name: 'Flame', color: '#d0213f', finish: 'glow', profile: [[0.02, -1.2], [0.13, -0.92], [0.22, -0.6], [0.255, -0.32], [0.17, -0.08]], ...rocket() },
  { shape: 'sphere', name: 'Flame core', color: '#ffffff', finish: 'glow', radius: 0.15, stretch: [1, 2, 1], ...rocket([0, -0.38, 0.14]) },
  { shape: 'cylinder', name: 'Nozzle', color: '#e4e4e7', finish: 'metal', radius: 0.28, top: 0.19, height: 0.2, ...rocket([0, -0.05, 0]) },
  { shape: 'lathe', name: 'Rocket', color: '#ffffff', finish: 'gloss', profile: [[0.26, 0], [0.41, 0.28], [0.47, 0.68], [0.435, 1.11], [0.31, 1.46]], ...rocket() },
  fin(60),
  fin(-60),
  fin(180),
  { shape: 'lathe', name: 'Nose', color: '#b8233f', finish: 'gloss', profile: [[0.31, 0], [0.225, 0.22], [0.105, 0.42], [0.01, 0.53]], ...rocket([0, 1.46, 0]) },
  { shape: 'torus', name: 'Nose ring', color: '#e4e4e7', finish: 'metal', radius: 0.31, tube: 0.032, ...rocket([0, 1.46, 0], [90, 0, 0]) },
  { shape: 'torus', name: 'Window frame', color: '#e4e4e7', finish: 'metal', radius: 0.185, tube: 0.045, ...rocket([0, 0.94, 0.43], [-6, 0, 0]) },
  { shape: 'sphere', name: 'Window', color: '#1e1e21', finish: 'gloss', radius: 0.185, stretch: [1, 1, 0.35], ...rocket([0, 0.94, 0.415]) },
  { shape: 'sphere', name: 'Window shine', color: '#ffffff', finish: 'glow', radius: 0.035, stretch: [1, 1, 0.4], ...rocket([-0.06, 1.01, 0.475]) },
];

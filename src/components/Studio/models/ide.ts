import { arc, pill, slab, type Point } from './shapes';

/** A thick bent line with round ends, a → b → c: brackets, prompts and ticks. The bend turns left. */
export const bend = (a: Point, b: Point, c: Point, radius: number): Point[] => {
  const angle = (from: Point, to: Point) =>
    (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI;
  const one = angle(a, b);
  const turn = ((angle(b, c) - one + 540) % 360) - 180;
  const two = one + turn;
  const half = ((180 - turn) * Math.PI) / 360;
  const inner = ((one + turn / 2 + 90) * Math.PI) / 180;
  const reach = radius / Math.sin(half);

  return [
    ...arc(a, radius, one + 90, one + 270, 10),
    ...arc(b, radius, one - 90, two - 90, 12),
    ...arc(c, radius, two - 90, two + 90, 10),
    [b[0] + reach * Math.cos(inner), b[1] + reach * Math.sin(inner)],
  ];
};

/** The middle of the window, and the code area in it: where a line starts and how far apart lines are. */
const Y = 1.84;
const LINE = { x: -0.42, y: Y + 0.87, gap: 0.205, z: 0.225 };

type Place = [indent: number, line: number];

/** One bar of code and a second one of the same length: the first turned half a circle around their middle. */
const code = (color: string, width: number, one: Place, two: Place, repeat = 0) => {
  const [a, b] = [one, two].map(([indent, line]) =>
    [LINE.x + indent + width / 2, LINE.y - (line + repeat / 2) * LINE.gap, LINE.z]);

  return {
    shape: 'extrude', name: 'Code', color, finish: 'glow', outline: pill(width, 0.1), depth: 0.04, at: a,
    ring: { count: 2, axis: 'z', center: a.map((v, i) => (v + b[i]) / 2) },
    ...(repeat && { grid: { count: [1, 2, 1], gap: [0, repeat * LINE.gap, 0] } }),
  };
};

const BRACKETS = [1.22, Y + 1.54, 0.62];

export const parts: unknown[] = [
  { shape: 'lathe', name: 'Base', color: '#1e1e21', smooth: false, profile: [[0, 0], [1.42, 0], [1.42, 0.01], [1.36, 0.15], [1.35, 0.16], [0.92, 0.16], [0.91, 0.17], [0.86, 0.38], [0.85, 0.39], [0, 0.39]] },
  { shape: 'torus', name: 'Base edge', color: '#e4e4e7', finish: 'metal', radius: 1.34, tube: 0.035, at: [0, 0.15, 0], turn: [90, 0, 0] },
  { shape: 'extrude', name: 'Window', color: '#e4e4e7', finish: 'gloss', outline: slab(3.7, 2.86, 0.22), depth: 0.24, bevel: 0.05, at: [0, Y, -0.03] },
  { shape: 'extrude', name: 'Screen', color: '#0a0a0b', finish: 'gloss', outline: slab(3.66, 2.82, 0.2), depth: 0.08, at: [0, Y, 0.16] },
  { shape: 'extrude', name: 'Title bar', color: '#3a3a40', finish: 'gloss', outline: slab(3.69, 0.37, 0.215, 0.01), depth: 0.08, at: [0, Y + 1.24, 0.2], mirror: 'z' },
  { shape: 'extrude', name: 'Status bar', color: '#b8233f', finish: 'gloss', outline: slab(3.69, 0.26, 0.01, 0.215), depth: 0.08, at: [0, Y - 1.295, 0.2], mirror: 'z' },
  { shape: 'box', name: 'Activity bar', color: '#3a3a40', size: [0.36, 2.2, 0.05], at: [-1.65, Y - 0.06, 0.225] },
  { shape: 'box', name: 'File list', color: '#1e1e21', size: [0.8, 2.2, 0.03], at: [-1.06, Y - 0.06, 0.215] },

  { shape: 'cylinder', name: 'Close button', color: '#d0213f', finish: 'gloss', radius: 0.065, height: 0.05, at: [-1.65, Y + 1.23, 0.26], turn: [90, 0, 0] },
  { shape: 'cylinder', name: 'Window buttons', color: '#e4e4e7', finish: 'gloss', radius: 0.065, height: 0.05, at: [-1.35, Y + 1.23, 0.26], turn: [90, 0, 0], grid: { count: [2, 1, 1], gap: [0.2, 0, 0] } },
  { shape: 'extrude', name: 'Open tab', color: '#ffffff', finish: 'gloss', outline: slab(0.84, 0.29, 0.09, 0.01), depth: 0.05, bevel: 0.01, at: [-0.22, Y + 1.2, 0.27] },
  { shape: 'extrude', name: 'Tab name', color: '#b8233f', finish: 'glow', outline: pill(0.52, 0.1), depth: 0.02, at: [-0.22, Y + 1.21, 0.315] },
  { shape: 'extrude', name: 'Other tab', color: '#9a9aa2', finish: 'glow', outline: pill(0.3, 0.09), depth: 0.02, at: [0.43, Y + 1.21, 0.25] },

  { shape: 'extrude', name: 'Files icon', color: '#ffffff', finish: 'glow', outline: [[-0.08, -0.105], [0.08, -0.105], [0.08, 0.04], [0.015, 0.105], [-0.08, 0.105]], depth: 0.03, at: [-1.65, Y + 0.83, 0.27] },
  { shape: 'torus', name: 'Search icon', color: '#9a9aa2', finish: 'glow', radius: 0.07, tube: 0.022, at: [-1.65, Y + 0.48, 0.27] },
  { shape: 'cylinder', name: 'Settings icon', color: '#9a9aa2', finish: 'glow', radius: 0.095, height: 0.03, sides: 6, at: [-1.65, Y - 0.95, 0.27], turn: [90, 0, 0] },

  { shape: 'extrude', name: 'Chosen file', color: '#ffffff', finish: 'gloss', outline: slab(0.8, 0.2, 0.01), depth: 0.03, at: [-1.06, Y + 0.39, 0.235] },
  { shape: 'extrude', name: 'Folders', color: '#c4c4ca', finish: 'glow', outline: pill(0.42, 0.09), depth: 0.03, at: [-1.17, Y + 0.37, 0.25], grid: { count: [1, 2, 1], gap: [0, 0.96, 0] } },
  { shape: 'extrude', name: 'Files', color: '#6b6b73', finish: 'glow', outline: pill(0.38, 0.08), depth: 0.03, at: [-1.02, Y + 0.37, 0.265], grid: { count: [1, 3, 1], gap: [0, 0.24, 0] }, ring: { count: 2, axis: 'z', center: [-1.02, Y - 0.11, 0.265] } },
  { shape: 'extrude', name: 'Status marks', color: '#ffffff', finish: 'glow', outline: pill(0.3, 0.08), depth: 0.02, at: [0, Y - 1.29, 0.25], grid: { count: [2, 1, 1], gap: [2.8, 0, 0] } },
  { shape: 'extrude', name: 'Line numbers', color: '#3a3a40', finish: 'glow', outline: pill(0.1, 0.07), depth: 0.02, at: [-0.56, LINE.y - 4.5 * LINE.gap, 0.215], grid: { count: [1, 10, 1], gap: [0, LINE.gap, 0] } },

  code('#d0213f', 0.34, [0, 0], [0.2, 1], 5),
  code('#ffffff', 0.62, [0.42, 0], [0.2, 2]),
  code('#9a9aa2', 0.3, [1.12, 0], [0.9, 2]),
  code('#9a9aa2', 0.5, [0.62, 1], [0.4, 3], 5),
  code('#ffffff', 0.56, [0.42, 5], [0.4, 7]),
  code('#ffffff', 0.2, [0, 4], [0, 9]),
  { shape: 'box', name: 'Cursor', color: '#ffffff', finish: 'glow', size: [0.045, 0.18, 0.04], at: [LINE.x + 1.29, LINE.y - 2 * LINE.gap, 0.24] },

  { shape: 'extrude', name: 'Suggestions', color: '#ffffff', finish: 'gloss', outline: slab(1.36, 0.88, 0.12), depth: 0.07, bevel: 0.02, at: [1.34, Y - 0.14, 0.55] },
  { shape: 'extrude', name: 'Chosen suggestion', color: '#b8233f', finish: 'gloss', outline: slab(1.24, 0.22, 0.07), depth: 0.04, at: [1.34, Y + 0.14, 0.62] },
  { shape: 'extrude', name: 'Suggested code', color: '#ffffff', finish: 'glow', outline: pill(0.82, 0.09), depth: 0.02, at: [1.24, Y + 0.14, 0.65] },
  { shape: 'extrude', name: 'More suggestions', color: '#6b6b73', finish: 'glow', outline: pill(0.7, 0.08), depth: 0.02, at: [1.18, Y - 0.26, 0.61], grid: { count: [1, 3, 1], gap: [0, 0.2, 0] } },

  { shape: 'extrude', name: 'Brackets', color: '#ffffff', finish: 'gloss', outline: bend([0.15, 0.3], [-0.15, 0], [0.15, -0.3], 0.07), depth: 0.16, bevel: 0.04, at: [BRACKETS[0] - 0.5, BRACKETS[1], BRACKETS[2]], ring: { count: 2, axis: 'z', center: BRACKETS } },
  { shape: 'extrude', name: 'Slash', color: '#d0213f', finish: 'gloss', outline: pill(0.92, 0.15), depth: 0.16, bevel: 0.04, at: BRACKETS, turn: [0, 0, 68] },
];

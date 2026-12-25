import { parts as cloud, rim } from './cloud';
import { slab } from './shapes';

/** The smaller racks: where they stand, the heights of their two units, their front and top. */
const X = 2.1;
const Z = 0.2;
const UNITS = [0.45, 0.94];
const MIDDLE = 0.695;
const FRONT = Z + 0.5;
const TOP = 1.17;

const unit = (name: string, y: number) =>
  ({ shape: 'box', name, color: '#e4e4e7', finish: 'gloss', size: [1.12, 0.46, 0.96], round: 0.11, at: [X, y, Z], mirror: 'x' });

const added: unknown[] = [
  { shape: 'extrude', name: 'New bases', color: '#1e1e21', outline: slab(1.34, 1.24, 0.36), depth: 0.12, bevel: 0.02, at: [X, 0.08, Z], turn: [-90, 0, 0], mirror: 'x' },
  { shape: 'tube', name: 'New base edges', color: '#e4e4e7', finish: 'metal', path: rim(1.28, 1.18, 0.33), radius: 0.028, closed: true, at: [X, 0.16, Z], mirror: 'x' },
  { shape: 'box', name: 'New cores', color: '#3a3a40', size: [0.96, 0.9, 0.8], round: 0.05, at: [X, 0.62, Z], mirror: 'x' },
  unit('New bottom units', UNITS[0]),
  unit('New top units', UNITS[1]),
  { shape: 'extrude', name: 'New front panels', color: '#1e1e21', finish: 'gloss', outline: slab(0.8, 0.28, 0.08), depth: 0.05, bevel: 0.015, at: [X, MIDDLE, Z + 0.49], grid: { count: [1, 2, 1], gap: [0, 0.49, 0] }, mirror: 'x' },
  { shape: 'extrude', name: 'New back panels', color: '#1e1e21', finish: 'gloss', outline: slab(0.8, 0.28, 0.08), depth: 0.05, bevel: 0.015, at: [X, MIDDLE, Z - 0.49], grid: { count: [1, 2, 1], gap: [0, 0.49, 0] }, mirror: 'x' },
  { shape: 'torus', name: 'New fans', color: '#9a9aa2', radius: 0.08, tube: 0.022, at: [X, MIDDLE, Z - 0.535], grid: { count: [1, 2, 1], gap: [0, 0.49, 0] }, mirror: 'x' },
  { shape: 'tube', name: 'New handles', color: '#c4c4ca', finish: 'metal', path: [[0, -0.12, 0], [0, -0.11, 0.08], [0, 0, 0.1], [0, 0.11, 0.08], [0, 0.12, 0]], radius: 0.03, at: [X, MIDDLE, Z + 0.46], grid: { count: [2, 2, 1], gap: [0.96, 0.49, 0] }, mirror: 'x' },
  { shape: 'box', name: 'New drives', color: '#c4c4ca', finish: 'gloss', size: [0.17, 0.18, 0.05], round: 0.022, at: [X - 0.15, UNITS[0], FRONT + 0.04], grid: { count: [2, 1, 1], gap: [0.22, 0, 0] }, mirror: 'x' },
  { shape: 'box', name: 'New vents', color: '#9a9aa2', size: [0.045, 0.17, 0.03], round: 0.012, at: [X - 0.15, UNITS[1], FRONT + 0.03], grid: { count: [4, 1, 1], gap: [0.11, 0, 0] }, mirror: 'x' },
  { shape: 'sphere', name: 'New white lights', color: '#ffffff', finish: 'glow', radius: 0.042, at: [X + 0.16, MIDDLE, FRONT + 0.035], grid: { count: [1, 2, 1], gap: [0, 0.49, 0] }, mirror: 'x' },
  { shape: 'sphere', name: 'New burgundy lights', color: '#d0213f', finish: 'glow', radius: 0.042, at: [X + 0.28, MIDDLE, FRONT + 0.035], grid: { count: [1, 2, 1], gap: [0, 0.49, 0] }, mirror: 'x' },
  { shape: 'box', name: 'New side vents', color: '#6b6b73', size: [0.03, 0.17, 0.05], round: 0.012, at: [X + 0.56, MIDDLE, Z], grid: { count: [1, 2, 3], gap: [0, 0.49, 0.17] }, mirror: 'x' },
  { shape: 'cylinder', name: 'New ports', color: '#1e1e21', finish: 'gloss', radius: 0.15, top: 0.12, height: 0.1, at: [X, TOP + 0.04, Z], mirror: 'x' },
  { shape: 'tube', name: 'New cables', color: '#ffffff', finish: 'glow', path: [[0, 0, 0], [0.02, 0.4, 0], [0, 0.85, 0], [-0.16, 1.28, -0.04], [-0.45, 1.62, -0.1], [-0.78, 1.82, -0.16]], radius: 0.045, at: [X, TOP + 0.06, Z], mirror: 'x' },
  { shape: 'sphere', name: 'New packets', color: '#d0213f', finish: 'gloss', radius: 0.11, at: [X + 0.02, TOP + 0.46, Z], mirror: 'x' },
  { shape: 'sphere', name: 'New packets', color: '#d0213f', finish: 'gloss', radius: 0.11, at: [X - 0.16, TOP + 1.34, Z - 0.04], mirror: 'x' },
];

export const parts: unknown[] = [...cloud, ...added];

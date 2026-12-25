import { bend, parts as before } from './ide';
import { pill, slab } from './shapes';

/** The terminal floats in front of the lower part of the window. */
const [X, Y, Z] = [-0.45, 1.06, 0.92];
const ROW = 0.29;
const row = (i: number) => Y + 0.435 - i * ROW;
const rows = { count: [1, 3, 1], gap: [0, ROW, 0] };

/** The same IDE after a test run: every part stays as it was, the terminal comes last. */
export const parts: unknown[] = [
  ...before,
  { shape: 'extrude', name: 'Terminal', color: '#e4e4e7', finish: 'gloss', outline: slab(2.6, 1.3, 0.17), depth: 0.08, bevel: 0.03, at: [X, Y, Z] },
  { shape: 'extrude', name: 'Terminal screen', color: '#0a0a0b', finish: 'gloss', outline: slab(2.54, 1.24, 0.14), depth: 0.04, at: [X, Y, Z + 0.075] },
  { shape: 'extrude', name: 'Prompt', color: '#d0213f', finish: 'glow', outline: bend([-0.055, -0.09], [0.05, 0], [-0.055, 0.09], 0.026), depth: 0.03, at: [X - 1.03, row(0), Z + 0.115] },
  { shape: 'extrude', name: 'Command', color: '#ffffff', finish: 'glow', outline: pill(0.9, 0.11), depth: 0.03, at: [X - 0.36, row(0), Z + 0.115] },
  { shape: 'cylinder', name: 'Passed tests', color: '#b8233f', finish: 'gloss', radius: 0.115, height: 0.05, at: [X - 1.03, row(2), Z + 0.12], turn: [90, 0, 0], grid: rows },
  { shape: 'extrude', name: 'Ticks', color: '#ffffff', finish: 'glow', outline: bend([0.06, 0.045], [-0.018, -0.042], [-0.058, 0.002], 0.014), depth: 0.02, at: [X - 1.03, row(2), Z + 0.155], grid: rows },
  { shape: 'extrude', name: 'Results', color: '#c4c4ca', finish: 'glow', outline: pill(1.4, 0.11), depth: 0.03, at: [X - 0.11, row(2), Z + 0.115], grid: rows },
  { shape: 'extrude', name: 'Times', color: '#6b6b73', finish: 'glow', outline: pill(0.3, 0.11), depth: 0.03, at: [X + 0.95, row(2), Z + 0.115], grid: rows },
];

import { arrow, bar, climb, parts as before } from './growth';

/** The last bar doubles its step over the one before; the arrow swings in front of it and past its top. */
const changed = [
  bar('Last bar', '#b8233f', 0.98, 3.4),
  ...arrow(climb(1.68, 4.04, 1.45, 0.62)),
];

/** Top of the last bar. */
const TOP = 3.58;
const POLE = 0.86;

const star = (outer: number, inner: number): [number, number][] =>
  Array.from({ length: 10 }, (_, i): [number, number] => {
    const angle = Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 ? inner : outer;

    return [radius * Math.cos(angle), radius * Math.sin(angle)];
  });

export const parts: unknown[] = [
  ...before.map((part) => {
    const { name } = part as { name: string };

    return changed.find(one => one.name === name) ?? part;
  }),
  { shape: 'cylinder', name: 'Flag foot', color: '#1e1e21', finish: 'gloss', radius: 0.12, top: 0.09, height: 0.07, at: [POLE, TOP + 0.03, 0.15] },
  { shape: 'cylinder', name: 'Flag pole', color: '#e4e4e7', finish: 'gloss', radius: 0.035, height: 1.06, at: [POLE, TOP + 0.54, 0.15] },
  { shape: 'sphere', name: 'Pole tip', color: '#ffffff', finish: 'gloss', radius: 0.07, at: [POLE, TOP + 1.1, 0.15] },
  { shape: 'extrude', name: 'Flag', color: '#d0213f', finish: 'gloss', outline: [[0, 0.27], [-0.86, 0.27], [-0.66, 0], [-0.86, -0.27], [0, -0.27]], depth: 0.05, bevel: 0.015, at: [POLE - 0.03, TOP + 0.74, 0.15] },
  { shape: 'extrude', name: 'Star', color: '#ffffff', finish: 'glow', outline: star(0.19, 0.085), depth: 0.12, at: [POLE - 0.35, TOP + 0.735, 0.15] },
];

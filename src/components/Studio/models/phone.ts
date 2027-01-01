import type { PartInput } from '@/lib/model3d/spec';
import { slab } from './shapes';

export const parts: PartInput[] = [
  { shape: 'cylinder', name: 'Base', color: '#1e1e21', radius: 1.3, top: 1.22, height: 0.16, at: [0, 0.08, 0] },
  { shape: 'torus', name: 'Base edge', color: '#e4e4e7', finish: 'metal', radius: 1.24, tube: 0.035, at: [0, 0.16, 0], turn: [90, 0, 0] },
  { shape: 'extrude', name: 'Phone', color: '#e4e4e7', finish: 'metal', outline: slab(1.96, 3.86, 0.36), depth: 0.16, bevel: 0.05, at: [0, 2.14, 0] },
  { shape: 'extrude', name: 'Screen', color: '#0a0a0b', finish: 'gloss', outline: slab(1.86, 3.76, 0.31), depth: 0.04, at: [0, 2.14, 0.14] },
  { shape: 'box', name: 'Side buttons', color: '#c4c4ca', finish: 'metal', size: [0.05, 0.34, 0.09], round: 0.02, at: [1.03, 2.75, 0], mirror: 'x' },
  { shape: 'capsule', name: 'Camera', color: '#3a3a40', radius: 0.055, height: 0.28, at: [0, 3.79, 0.165], turn: [0, 0, 90], stretch: [1, 1, 0.3] },
  { shape: 'box', name: 'Clock', color: '#ffffff', finish: 'glow', size: [0.24, 0.06, 0.02], at: [-0.6, 3.79, 0.17] },
  { shape: 'box', name: 'Battery', color: '#ffffff', finish: 'glow', size: [0.17, 0.08, 0.02], at: [0.63, 3.79, 0.17] },
  { shape: 'box', name: 'Title', color: '#ffffff', finish: 'glow', size: [0.86, 0.12, 0.02], at: [-0.31, 3.46, 0.17] },
  { shape: 'box', name: 'Subtitle', color: '#6b6b73', finish: 'glow', size: [0.56, 0.07, 0.02], at: [-0.46, 3.28, 0.17] },
  { shape: 'cylinder', name: 'Avatar', color: '#b8233f', finish: 'gloss', radius: 0.16, height: 0.06, at: [0.6, 3.38, 0.18], turn: [90, 0, 0] },
  { shape: 'extrude', name: 'Card', color: '#b8233f', finish: 'gloss', outline: slab(2.16, 1.08, 0.18), depth: 0.07, bevel: 0.02, at: [0, 2.55, 0.5] },
  { shape: 'box', name: 'Card title', color: '#ffffff', finish: 'glow', size: [0.62, 0.09, 0.02], at: [-0.6, 2.88, 0.57] },
  { shape: 'tube', name: 'Chart', color: '#ffffff', finish: 'glow', path: [[-0.88, 2.24, 0.58], [-0.52, 2.42, 0.58], [-0.2, 2.32, 0.58], [0.18, 2.62, 0.58], [0.5, 2.54, 0.58], [0.86, 2.82, 0.58]], radius: 0.028 },
  { shape: 'sphere', name: 'Chart point', color: '#ffffff', finish: 'glow', radius: 0.075, at: [0.86, 2.82, 0.58] },
  { shape: 'extrude', name: 'Tile', color: '#ffffff', finish: 'gloss', outline: slab(0.8, 0.74, 0.14), depth: 0.06, bevel: 0.02, at: [-0.46, 1.5, 0.34] },
  { shape: 'extrude', name: 'Heart', color: '#d0213f', finish: 'glow', outline: [[0, -0.2], [0.2, 0.02], [0.18, 0.16], [0.08, 0.18], [0, 0.1], [-0.08, 0.18], [-0.18, 0.16], [-0.2, 0.02]], depth: 0.04, smooth: true, at: [-0.46, 1.51, 0.41] },
  { shape: 'extrude', name: 'Tile', color: '#3a3a40', finish: 'gloss', outline: slab(0.8, 0.74, 0.14), depth: 0.06, bevel: 0.02, at: [0.46, 1.5, 0.34] },
  { shape: 'torus', name: 'Progress', color: '#ffffff', finish: 'glow', radius: 0.19, tube: 0.035, arc: 270, at: [0.46, 1.5, 0.41] },
  { shape: 'box', name: 'List', color: '#6b6b73', finish: 'glow', size: [1.12, 0.08, 0.02], at: [0.14, 0.94, 0.17], grid: { count: [1, 2, 1], gap: [0, 0.17, 0] } },
  { shape: 'sphere', name: 'List dots', color: '#d0213f', finish: 'glow', radius: 0.05, at: [-0.62, 0.94, 0.17], stretch: [1, 1, 0.4], grid: { count: [1, 2, 1], gap: [0, 0.17, 0] } },
  { shape: 'extrude', name: 'Tab bar', color: '#ffffff', finish: 'gloss', outline: slab(1.6, 0.34, 0.17), depth: 0.05, bevel: 0.015, at: [0, 0.56, 0.3] },
  { shape: 'sphere', name: 'Tabs', color: '#9a9aa2', radius: 0.06, at: [0.18, 0.56, 0.35], stretch: [1, 1, 0.4], grid: { count: [3, 1, 1], gap: [0.36, 0, 0] } },
  { shape: 'capsule', name: 'Open tab', color: '#b8233f', finish: 'gloss', radius: 0.07, height: 0.1, at: [-0.54, 0.56, 0.35], turn: [0, 0, 90], stretch: [1, 1, 0.4] },
  { shape: 'cylinder', name: 'Notification', color: '#d0213f', finish: 'gloss', radius: 0.21, height: 0.12, at: [1.06, 3.12, 0.58], turn: [90, 0, 0] },
  { shape: 'box', name: 'One', color: '#ffffff', finish: 'glow', size: [0.05, 0.2, 0.02], at: [1.06, 3.12, 0.65] },
];

/** The same app by day. */
const BY_DAY: Record<string, PartInput['color']> = {
  Screen: '#ffffff', Clock: '#1e1e21', Battery: '#1e1e21', Title: '#1e1e21', Subtitle: '#9a9aa2', List: '#c4c4ca', 'Tab bar': '#1e1e21', Phone: '#3a3a40', Camera: '#0a0a0b',
};

/** The app in light mode. */
export const byDay = parts.map(part => ({ ...part, color: BY_DAY[part.name] ?? part.color }));

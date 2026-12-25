import { PartSchema, type Part, type PartInput } from '@/lib/model3d/spec';

/**
 * Models Claude made earlier, in the format it answers in (lib/model3d/prompt.ts). They take turns
 * on the first screen until the visitor writes something; playing them costs no request.
 */
const COMPUTER: PartInput[] = [
  { shape: 'box', name: 'Stand', color: '#c4c4ca', size: [2.3, 0.3, 1.9], round: 0.1, at: [0, 0.15, 0] },
  { shape: 'box', name: 'Case', color: '#e4e4e7', size: [3.3, 2.8, 2.5], round: 0.3, at: [0, 1.68, 0] },
  { shape: 'box', name: 'Back', color: '#c4c4ca', size: [2.5, 2.1, 0.7], round: 0.25, at: [0, 1.7, -1.35] },
  { shape: 'box', name: 'Bezel', color: '#9a9aa2', size: [2.72, 1.95, 0.16], round: 0.07, at: [0, 1.92, 1.23] },
  { shape: 'box', name: 'Screen', color: '#0a0a0b', finish: 'gloss', size: [2.36, 1.6, 0.14], round: 0.06, at: [0, 1.92, 1.29] },
  { shape: 'box', name: 'Code', color: '#d0213f', finish: 'glow', size: [0.62, 0.09, 0.02], at: [-0.7, 2.45, 1.375] },
  { shape: 'box', name: 'Code', color: '#ffffff', finish: 'glow', size: [0.86, 0.09, 0.02], at: [0.16, 2.45, 1.375] },
  { shape: 'box', name: 'Code', color: '#9a9aa2', finish: 'glow', size: [1.1, 0.09, 0.02], at: [-0.26, 2.22, 1.375] },
  { shape: 'box', name: 'Code', color: '#ffffff', finish: 'glow', size: [0.5, 0.09, 0.02], at: [-0.56, 1.99, 1.375] },
  { shape: 'box', name: 'Code', color: '#d0213f', finish: 'glow', size: [0.74, 0.09, 0.02], at: [0.2, 1.99, 1.375] },
  { shape: 'box', name: 'Code', color: '#9a9aa2', finish: 'glow', size: [0.92, 0.09, 0.02], at: [-0.35, 1.76, 1.375] },
  { shape: 'box', name: 'Code', color: '#ffffff', finish: 'glow', size: [0.42, 0.09, 0.02], at: [-0.8, 1.53, 1.375] },
  { shape: 'box', name: 'Cursor', color: '#ffffff', finish: 'glow', size: [0.1, 0.15, 0.02], at: [-0.48, 1.53, 1.375] },
  { shape: 'box', name: 'Disk slot', color: '#3a3a40', size: [1, 0.07, 0.05], at: [0.75, 0.64, 1.24] },
  { shape: 'box', name: 'Disk button', color: '#9a9aa2', size: [0.2, 0.1, 0.06], round: 0.02, at: [1.12, 0.52, 1.25] },
  { shape: 'sphere', name: 'Power light', color: '#d0213f', finish: 'glow', radius: 0.055, at: [-1.28, 0.6, 1.25] },
  { shape: 'box', name: 'Badge', color: '#b8233f', finish: 'gloss', size: [0.26, 0.12, 0.04], round: 0.02, at: [-0.98, 0.6, 1.25] },
  { shape: 'box', name: 'Vents', color: '#9a9aa2', size: [0.05, 0.05, 1.5], at: [1.63, 2.55, -0.1], grid: { count: [1, 5, 1], gap: [0, 0.14, 0] }, mirror: 'x' },
  { shape: 'box', name: 'Keyboard', color: '#e4e4e7', size: [3.1, 0.2, 1.12], round: 0.09, at: [-0.1, 0.13, 2.35], turn: [5, 0, 0] },
  { shape: 'box', name: 'Keys', color: '#ffffff', size: [0.2, 0.1, 0.17], round: 0.03, at: [-0.1, 0.25, 2.2], turn: [5, 0, 0], grid: { count: [12, 1, 3], gap: [0.236, 0, 0.21] } },
  { shape: 'box', name: 'Space bar', color: '#ffffff', size: [1.3, 0.1, 0.17], round: 0.03, at: [-0.1, 0.22, 2.63], turn: [5, 0, 0] },
  { shape: 'box', name: 'Enter key', color: '#b8233f', size: [0.42, 0.1, 0.17], round: 0.03, at: [1.09, 0.22, 2.63], turn: [5, 0, 0] },
  { shape: 'sphere', name: 'Mouse', color: '#e4e4e7', radius: 0.25, at: [1.95, 0.13, 2.45], stretch: [0.85, 0.65, 1.25] },
  { shape: 'tube', name: 'Mouse cable', color: '#9a9aa2', path: [[1.95, 0.12, 2.16], [2.05, 0.05, 1.7], [1.75, 0.04, 1.2], [1.3, 0.06, 0.9]], radius: 0.028 },
];

/** A flat rounded rectangle: phones, screens and cards. */
const slab = (width: number, height: number, radius: number): [number, number][] =>
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([x, y], corner) =>
    [0, 1, 2, 3, 4, 5, 6].map((step): [number, number] => {
      const angle = ((corner + step / 6) * Math.PI) / 2;

      return [
        x * (width / 2 - radius) + radius * Math.cos(angle),
        y * (height / 2 - radius) + radius * Math.sin(angle),
      ];
    }));

const PHONE: PartInput[] = [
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

const ROCKET: PartInput[] = [
  { shape: 'cylinder', name: 'Launch pad', color: '#1e1e21', radius: 1.35, top: 1.25, height: 0.16, at: [0, 0.08, 0] },
  { shape: 'torus', name: 'Pad edge', color: '#e4e4e7', finish: 'metal', radius: 1.27, tube: 0.05, at: [0, 0.16, 0], turn: [90, 0, 0] },
  { shape: 'sphere', name: 'Smoke', color: '#ffffff', radius: 0.36, at: [0.72, 0.38, 0], ring: { count: 7, axis: 'y' } },
  { shape: 'sphere', name: 'Smoke', color: '#c4c4ca', radius: 0.26, at: [1.05, 0.34, 0.3], ring: { count: 6, axis: 'y' } },
  { shape: 'lathe', name: 'Flame', color: '#d0213f', finish: 'glow', profile: [[0.02, -0.55], [0.2, -0.25], [0.3, 0.1], [0.22, 0.35]], at: [0, 0.75, 0] },
  { shape: 'lathe', name: 'Flame core', color: '#ffffff', finish: 'glow', profile: [[0.32, 0.36], [0.33, 0.1], [0.24, -0.1], [0.2, -0.12]], at: [0, 0.78, 0] },
  { shape: 'cylinder', name: 'Nozzle', color: '#e4e4e7', finish: 'metal', radius: 0.46, top: 0.32, height: 0.3, at: [0, 1.16, 0] },
  { shape: 'lathe', name: 'Body', color: '#ffffff', finish: 'gloss', profile: [[0.42, 0], [0.66, 0.45], [0.76, 1.1], [0.7, 1.8], [0.5, 2.35]], at: [0, 1.25, 0] },
  { shape: 'lathe', name: 'Nose', color: '#b8233f', finish: 'gloss', profile: [[0.5, 0], [0.36, 0.35], [0.17, 0.66], [0.02, 0.85]], at: [0, 3.6, 0] },
  { shape: 'torus', name: 'Nose ring', color: '#e4e4e7', finish: 'metal', radius: 0.5, tube: 0.045, at: [0, 3.6, 0], turn: [90, 0, 0] },
  { shape: 'torus', name: 'Lower ring', color: '#b8233f', finish: 'gloss', radius: 0.63, tube: 0.06, at: [0, 1.62, 0], turn: [90, 0, 0] },
  { shape: 'extrude', name: 'Fins', color: '#b8233f', finish: 'gloss', outline: [[0.5, 0.95], [0.95, 0.5], [1.12, -0.25], [0.98, -0.3], [0.7, 0.02], [0.45, 0.08]], depth: 0.09, bevel: 0.03, smooth: true, at: [0, 1.25, 0], ring: { count: 4, axis: 'y' }, turn: [0, 45, 0] },
  { shape: 'torus', name: 'Window frame', color: '#e4e4e7', finish: 'metal', radius: 0.27, tube: 0.06, at: [0, 2.72, 0.7], turn: [-6, 0, 0] },
  { shape: 'sphere', name: 'Window', color: '#1e1e21', finish: 'gloss', radius: 0.27, at: [0, 2.72, 0.66], stretch: [1, 1, 0.35] },
  { shape: 'sphere', name: 'Window shine', color: '#ffffff', finish: 'glow', radius: 0.05, at: [-0.09, 2.82, 0.76], stretch: [1, 1, 0.4] },
  { shape: 'torus', name: 'Small frame', color: '#e4e4e7', finish: 'metal', radius: 0.15, tube: 0.04, at: [0, 2.1, 0.75] },
  { shape: 'sphere', name: 'Small window', color: '#1e1e21', finish: 'gloss', radius: 0.15, at: [0, 2.1, 0.72], stretch: [1, 1, 0.4] },
  { shape: 'sphere', name: 'Rivets', color: '#e4e4e7', finish: 'metal', radius: 0.03, at: [0.735, 1.98, 0], ring: { count: 16, axis: 'y' } },
  { shape: 'cylinder', name: 'Antenna', color: '#e4e4e7', finish: 'metal', radius: 0.02, height: 0.3, at: [0, 4.55, 0] },
  { shape: 'sphere', name: 'Antenna tip', color: '#d0213f', finish: 'glow', radius: 0.06, at: [0, 4.73, 0] },
  { shape: 'extrude', name: 'Stars', color: '#ffffff', finish: 'glow', outline: [[0, 0.14], [0.04, 0.04], [0.14, 0], [0.04, -0.04], [0, -0.14], [-0.04, -0.04], [-0.14, 0], [-0.04, 0.04]], depth: 0.03, at: [1.45, 2.9, 0], ring: { count: 5, axis: 'y' }, spin: 'y' },
];

const BOOSTERS: PartInput[] = [
  { shape: 'cylinder', name: 'Boosters', color: '#ffffff', finish: 'gloss', radius: 0.25, height: 1.5, at: [1.02, 2.3, 0], mirror: 'x' },
  { shape: 'cylinder', name: 'Booster noses', color: '#b8233f', finish: 'gloss', radius: 0.25, top: 0.02, height: 0.5, at: [1.02, 3.3, 0], mirror: 'x' },
  { shape: 'torus', name: 'Booster bands', color: '#1e1e21', finish: 'gloss', radius: 0.25, tube: 0.035, at: [1.02, 2.3, 0], turn: [90, 0, 0], mirror: 'x', grid: { count: [1, 2, 1], gap: [0, 0.9, 0] } },
  { shape: 'cylinder', name: 'Booster nozzles', color: '#e4e4e7', finish: 'metal', radius: 0.23, top: 0.16, height: 0.2, at: [1.02, 1.46, 0], mirror: 'x' },
  { shape: 'cylinder', name: 'Booster flames', color: '#d0213f', finish: 'glow', radius: 0.02, top: 0.16, height: 0.5, at: [1.02, 1.12, 0], mirror: 'x' },
];

const ROBOT: PartInput[] = [
  { shape: 'box', name: 'Feet', color: '#3a3a40', size: [0.62, 0.28, 0.85], round: 0.12, at: [0.42, 0.14, 0.08], mirror: 'x' },
  { shape: 'cylinder', name: 'Legs', color: '#e4e4e7', finish: 'metal', radius: 0.13, height: 0.4, at: [0.42, 0.42, 0], mirror: 'x' },
  { shape: 'box', name: 'Body', color: '#e4e4e7', finish: 'gloss', size: [1.75, 1.35, 1.15], round: 0.32, at: [0, 1.25, 0] },
  { shape: 'box', name: 'Chest panel', color: '#ffffff', size: [1.1, 0.68, 0.1], round: 0.05, at: [0, 1.3, 0.56] },
  { shape: 'extrude', name: 'Heart', color: '#d0213f', finish: 'glow', outline: [[0, -0.16], [0.17, 0.02], [0.15, 0.14], [0.07, 0.15], [0, 0.08], [-0.07, 0.15], [-0.15, 0.14], [-0.17, 0.02]], depth: 0.04, smooth: true, at: [-0.28, 1.31, 0.63] },
  { shape: 'cylinder', name: 'Buttons', color: '#b8233f', finish: 'gloss', radius: 0.06, height: 0.06, at: [0.24, 1.42, 0.63], turn: [90, 0, 0], grid: { count: [3, 1, 1], gap: [0.18, 0, 0] } },
  { shape: 'box', name: 'Display', color: '#1e1e21', finish: 'gloss', size: [0.5, 0.18, 0.05], round: 0.02, at: [0.24, 1.18, 0.62] },
  { shape: 'cylinder', name: 'Neck', color: '#e4e4e7', finish: 'metal', radius: 0.2, height: 0.25, at: [0, 2.02, 0] },
  { shape: 'torus', name: 'Collar', color: '#3a3a40', radius: 0.26, tube: 0.05, at: [0, 2.0, 0], turn: [90, 0, 0] },
  { shape: 'box', name: 'Head', color: '#ffffff', finish: 'gloss', size: [2.1, 1.35, 1.25], round: 0.4, at: [0, 2.8, 0] },
  { shape: 'box', name: 'Face', color: '#0a0a0b', finish: 'gloss', size: [1.65, 0.86, 0.16], round: 0.07, at: [0, 2.8, 0.58] },
  { shape: 'capsule', name: 'Eyes', color: '#ffffff', finish: 'glow', radius: 0.11, height: 0.13, at: [0.38, 2.87, 0.655], mirror: 'x', stretch: [1, 1, 0.3] },
  { shape: 'tube', name: 'Smile', color: '#ffffff', finish: 'glow', path: [[-0.17, 0.03, 0], [-0.08, -0.05, 0], [0, -0.075, 0], [0.08, -0.05, 0], [0.17, 0.03, 0]], radius: 0.024, at: [0, 2.6, 0.665] },
  { shape: 'sphere', name: 'Cheeks', color: '#d0213f', finish: 'glow', radius: 0.07, at: [0.6, 2.63, 0.65], mirror: 'x', stretch: [1.2, 0.7, 0.25] },
  { shape: 'cylinder', name: 'Ears', color: '#b8233f', finish: 'gloss', radius: 0.27, height: 0.18, at: [1.1, 2.8, 0], turn: [0, 0, 90], mirror: 'x' },
  { shape: 'cylinder', name: 'Antenna', color: '#e4e4e7', finish: 'metal', radius: 0.035, height: 0.45, at: [0, 3.65, 0] },
  { shape: 'sphere', name: 'Antenna light', color: '#d0213f', finish: 'glow', radius: 0.12, at: [0, 3.93, 0] },
  { shape: 'sphere', name: 'Shoulders', color: '#3a3a40', radius: 0.2, at: [0.95, 1.65, 0], mirror: 'x' },
  { shape: 'tube', name: 'Raised arm', color: '#e4e4e7', finish: 'metal', path: [[0.98, 1.65, 0], [1.4, 1.6, 0.05], [1.62, 1.95, 0.1], [1.66, 2.35, 0.12]], radius: 0.1 },
  { shape: 'sphere', name: 'Waving hand', color: '#1e1e21', finish: 'gloss', radius: 0.22, at: [1.67, 2.5, 0.12] },
  { shape: 'capsule', name: 'Fingers', color: '#1e1e21', finish: 'gloss', radius: 0.065, height: 0.14, at: [1.67, 2.73, 0.12], grid: { count: [3, 1, 1], gap: [0.15, 0, 0] } },
  { shape: 'tube', name: 'Lowered arm', color: '#e4e4e7', finish: 'metal', path: [[-0.98, 1.65, 0], [-1.28, 1.45, 0.03], [-1.32, 1.1, 0.1], [-1.24, 0.86, 0.18]], radius: 0.1 },
  { shape: 'sphere', name: 'Hand', color: '#1e1e21', finish: 'gloss', radius: 0.21, at: [-1.23, 0.75, 0.2] },
];

const HEADPHONES: PartInput[] = [
  { shape: 'torus', name: 'Headband', color: '#1e1e21', finish: 'gloss', radius: 1.2, tube: 0.09, arc: 180, at: [0, 2.82, 0] },
  { shape: 'cylinder', name: 'Ear cups', color: '#1e1e21', finish: 'gloss', radius: 0.42, height: 0.3, at: [1.2, 2.8, 0], turn: [0, 0, 90], mirror: 'x' },
  { shape: 'torus', name: 'Ear pads', color: '#6b6b73', radius: 0.32, tube: 0.1, at: [1.06, 2.8, 0], turn: [0, 90, 0], mirror: 'x' },
  { shape: 'cylinder', name: 'Ear cup caps', color: '#b8233f', finish: 'gloss', radius: 0.2, height: 0.04, at: [1.36, 2.8, 0], turn: [0, 0, 90], mirror: 'x' },
];

const COFFEE: PartInput[] = [
  { shape: 'lathe', name: 'Saucer', color: '#1e1e21', profile: [[0, 0.02], [0.8, 0.02], [1.35, 0.12], [1.8, 0.3], [1.84, 0.34], [1.78, 0.36], [1.3, 0.2], [0.8, 0.11], [0, 0.1]] },
  { shape: 'torus', name: 'Saucer rim', color: '#e4e4e7', finish: 'metal', radius: 1.81, tube: 0.025, at: [0, 0.345, 0], turn: [90, 0, 0] },
  { shape: 'lathe', name: 'Cup', color: '#ffffff', finish: 'gloss', profile: [[0, 0.12], [0.5, 0.12], [0.56, 0.2], [0.82, 0.5], [1.04, 1], [1.12, 1.55], [1.14, 1.62], [1.08, 1.62], [1.02, 1.5], [0.95, 1.05], [0.7, 0.5], [0, 0.35]] },
  { shape: 'torus', name: 'Cup rim', color: '#e4e4e7', finish: 'metal', radius: 1.11, tube: 0.028, at: [0, 1.63, 0], turn: [90, 0, 0] },
  { shape: 'cylinder', name: 'Coffee', color: '#0a0a0b', radius: 1.0, height: 0.06, at: [0, 1.4, 0] },
  { shape: 'extrude', name: 'Milk heart', color: '#ffffff', outline: [[0, -0.48], [0.44, 0.02], [0.4, 0.36], [0.17, 0.4], [0, 0.22], [-0.17, 0.4], [-0.4, 0.36], [-0.44, 0.02]], depth: 0.03, smooth: true, at: [0, 1.44, 0.02], turn: [-90, 0, 0] },
  { shape: 'tube', name: 'Handle', color: '#ffffff', finish: 'gloss', path: [[1.02, 1.3, 0], [1.45, 1.38, 0], [1.62, 1.05, 0], [1.36, 0.72, 0], [0.86, 0.62, 0]], radius: 0.095 },
  { shape: 'sphere', name: 'Spoon', color: '#e4e4e7', finish: 'metal', radius: 0.24, at: [-1.18, 0.37, 0.92], stretch: [0.8, 0.28, 1.2], turn: [0, 52, 0] },
  { shape: 'tube', name: 'Spoon handle', color: '#e4e4e7', finish: 'metal', path: [[-1.02, 0.38, 1.04], [-0.55, 0.46, 1.42], [-0.05, 0.42, 1.72], [0.3, 0.44, 1.92]], radius: 0.04 },
  { shape: 'box', name: 'Biscuit', color: '#b8233f', size: [0.62, 0.14, 0.42], round: 0.06, at: [1.12, 0.36, 1.0], turn: [0, 38, 8] },
  { shape: 'sphere', name: 'Biscuit dots', color: '#ffffff', radius: 0.03, at: [1.12, 0.44, 1.0], turn: [0, 38, 8], grid: { count: [3, 1, 2], gap: [0.15, 0, 0.13] } },
  { shape: 'tube', name: 'Steam', color: '#ffffff', finish: 'glow', path: [[-0.35, 1.75, 0], [-0.52, 2.1, 0.05], [-0.25, 2.45, 0], [-0.42, 2.85, -0.05]], radius: 0.035 },
  { shape: 'tube', name: 'Steam', color: '#ffffff', finish: 'glow', path: [[0.05, 1.8, 0.1], [-0.1, 2.25, 0.1], [0.2, 2.7, 0.05], [0.04, 3.25, 0]], radius: 0.04 },
  { shape: 'tube', name: 'Steam', color: '#ffffff', finish: 'glow', path: [[0.42, 1.75, -0.05], [0.28, 2.05, 0], [0.54, 2.4, 0], [0.4, 2.75, 0]], radius: 0.035 },
];

/** The same computer in black, as a change asked for in words. */
const IN_BLACK: Record<string, string> = {
  '#ffffff': '#3a3a40', '#e4e4e7': '#1e1e21', '#c4c4ca': '#1e1e21', '#9a9aa2': '#3a3a40', '#3a3a40': '#6b6b73',
};
const BLACK_COMPUTER: PartInput[] = [
  ...COMPUTER.filter(part => part.name !== 'Code' && part.name !== 'Cursor')
    .map(part => ({ ...part, color: IN_BLACK[part.color] ?? part.color })),
  { shape: 'extrude', name: 'Heart', color: '#d0213f', finish: 'glow', outline: [[0, -0.55], [0.56, 0.04], [0.5, 0.42], [0.22, 0.48], [0, 0.28], [-0.22, 0.48], [-0.5, 0.42], [-0.56, 0.04]], depth: 0.03, smooth: true, at: [0, 1.92, 1.375] },
];

/** Paints the named parts another colour. */
const painted = (parts: PartInput[], colors: Record<string, string>) =>
  parts.map(part => ({ ...part, color: colors[part.name] ?? part.color }));

const ready = (parts: PartInput[]): Part[] => parts.map(part => PartSchema.parse(part));

export type ExampleId = 'computer' | 'phone' | 'rocket' | 'robot' | 'coffee';

/** `title` and `prompt` are translation keys; `change` is a follow-up saved together with the model. */
export type Example = {
  id: ExampleId;
  title: string;
  prompt: string;
  parts: Part[];
  change: { title: string; prompt: string; parts: Part[] };
};

export const EXAMPLES: Example[] = [
  {
    id: 'computer',
    title: 'ai_ex_computer',
    prompt: 'ai_ex_computer_prompt',
    parts: ready(COMPUTER),
    change: { title: 'ai_ex_computer_black', prompt: 'ai_ex_computer_change', parts: ready(BLACK_COMPUTER) },
  },
  {
    id: 'phone',
    title: 'ai_ex_phone',
    prompt: 'ai_ex_phone_prompt',
    parts: ready(PHONE),
    change: { title: 'ai_ex_phone_light', prompt: 'ai_ex_phone_change', parts: ready(painted(PHONE, BY_DAY)) },
  },
  {
    id: 'rocket',
    title: 'ai_ex_rocket',
    prompt: 'ai_ex_rocket_prompt',
    parts: ready(ROCKET),
    change: { title: 'ai_ex_rocket_boosters', prompt: 'ai_ex_rocket_change', parts: ready([...ROCKET, ...BOOSTERS]) },
  },
  {
    id: 'robot',
    title: 'ai_ex_robot',
    prompt: 'ai_ex_robot_prompt',
    parts: ready(ROBOT),
    change: {
      title: 'ai_ex_robot_music',
      prompt: 'ai_ex_robot_change',
      parts: ready([...ROBOT.filter(part => part.name !== 'Ears'), ...HEADPHONES]),
    },
  },
  {
    id: 'coffee',
    title: 'ai_ex_coffee',
    prompt: 'ai_ex_coffee_prompt',
    parts: ready(COFFEE),
    change: {
      title: 'ai_ex_coffee_black',
      prompt: 'ai_ex_coffee_change',
      parts: ready(painted(COFFEE, { Cup: '#1e1e21', Handle: '#1e1e21', Saucer: '#ffffff', Coffee: '#5e0d1d' })),
    },
  },
];

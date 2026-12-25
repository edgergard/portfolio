import { PartSchema, type Part, type PartInput } from '@/lib/model3d/spec';

/**
 * Models Claude made earlier, in the format it answers in (lib/model3d/prompt.ts). They play
 * without a request: the first one greets the visitor, the others sit under the prompt field.
 */
const COMPUTER: PartInput[] = [
  { shape: 'box', name: 'Stand', color: '#d9c7a8', size: [2.3, 0.3, 1.9], round: 0.1, at: [0, 0.15, 0] },
  { shape: 'box', name: 'Case', color: '#efe3cc', size: [3.3, 2.8, 2.5], round: 0.3, at: [0, 1.68, 0] },
  { shape: 'box', name: 'Back', color: '#e2d2b4', size: [2.5, 2.1, 0.7], round: 0.25, at: [0, 1.7, -1.35] },
  { shape: 'box', name: 'Bezel', color: '#cdb994', size: [2.72, 1.95, 0.16], round: 0.07, at: [0, 1.92, 1.23] },
  { shape: 'box', name: 'Screen', color: '#1d2b2a', finish: 'gloss', size: [2.36, 1.6, 0.14], round: 0.06, at: [0, 1.92, 1.29] },
  { shape: 'box', name: 'Code', color: '#ff7a90', finish: 'glow', size: [0.62, 0.09, 0.02], at: [-0.7, 2.45, 1.375] },
  { shape: 'box', name: 'Code', color: '#ffe3b0', finish: 'glow', size: [0.86, 0.09, 0.02], at: [0.16, 2.45, 1.375] },
  { shape: 'box', name: 'Code', color: '#7fe3c4', finish: 'glow', size: [1.1, 0.09, 0.02], at: [-0.26, 2.22, 1.375] },
  { shape: 'box', name: 'Code', color: '#ffe3b0', finish: 'glow', size: [0.5, 0.09, 0.02], at: [-0.56, 1.99, 1.375] },
  { shape: 'box', name: 'Code', color: '#ff7a90', finish: 'glow', size: [0.74, 0.09, 0.02], at: [0.2, 1.99, 1.375] },
  { shape: 'box', name: 'Code', color: '#7fe3c4', finish: 'glow', size: [0.92, 0.09, 0.02], at: [-0.35, 1.76, 1.375] },
  { shape: 'box', name: 'Code', color: '#ffe3b0', finish: 'glow', size: [0.42, 0.09, 0.02], at: [-0.8, 1.53, 1.375] },
  { shape: 'box', name: 'Cursor', color: '#ffffff', finish: 'glow', size: [0.1, 0.15, 0.02], at: [-0.48, 1.53, 1.375] },
  { shape: 'box', name: 'Disk slot', color: '#4d4234', size: [1, 0.07, 0.05], at: [0.75, 0.64, 1.24] },
  { shape: 'box', name: 'Disk button', color: '#cdb994', size: [0.2, 0.1, 0.06], round: 0.02, at: [1.12, 0.52, 1.25] },
  { shape: 'sphere', name: 'Power light', color: '#7dff9f', finish: 'glow', radius: 0.055, at: [-1.28, 0.6, 1.25] },
  { shape: 'box', name: 'Badge', color: '#d0213f', finish: 'gloss', size: [0.26, 0.12, 0.04], round: 0.02, at: [-0.98, 0.6, 1.25] },
  { shape: 'box', name: 'Vents', color: '#bda981', size: [0.05, 0.05, 1.5], at: [1.63, 2.55, -0.1], grid: { count: [1, 5, 1], gap: [0, 0.14, 0] }, mirror: 'x' },
  { shape: 'box', name: 'Keyboard', color: '#efe3cc', size: [3.1, 0.2, 1.12], round: 0.09, at: [-0.1, 0.13, 2.35], turn: [5, 0, 0] },
  { shape: 'box', name: 'Keys', color: '#fffaf0', size: [0.2, 0.1, 0.17], round: 0.03, at: [-0.1, 0.25, 2.2], turn: [5, 0, 0], grid: { count: [12, 1, 3], gap: [0.236, 0, 0.21] } },
  { shape: 'box', name: 'Space bar', color: '#fffaf0', size: [1.3, 0.1, 0.17], round: 0.03, at: [-0.1, 0.22, 2.63], turn: [5, 0, 0] },
  { shape: 'box', name: 'Enter key', color: '#d0213f', size: [0.42, 0.1, 0.17], round: 0.03, at: [1.09, 0.22, 2.63], turn: [5, 0, 0] },
  { shape: 'sphere', name: 'Mouse', color: '#efe3cc', radius: 0.25, at: [1.95, 0.13, 2.45], stretch: [0.85, 0.65, 1.25] },
  { shape: 'tube', name: 'Mouse cable', color: '#cdb994', path: [[1.95, 0.12, 2.16], [2.05, 0.05, 1.7], [1.75, 0.04, 1.2], [1.3, 0.06, 0.9]], radius: 0.028 },
];

const ROCKET: PartInput[] = [
  { shape: 'cylinder', name: 'Launch pad', color: '#c9d3dc', radius: 1.35, top: 1.25, height: 0.16, at: [0, 0.08, 0] },
  { shape: 'torus', name: 'Pad edge', color: '#f4b942', finish: 'gloss', radius: 1.27, tube: 0.05, at: [0, 0.16, 0], turn: [90, 0, 0] },
  { shape: 'sphere', name: 'Smoke', color: '#fff4ec', radius: 0.36, at: [0.72, 0.38, 0], ring: { count: 7, axis: 'y' } },
  { shape: 'sphere', name: 'Smoke', color: '#ffe2d3', radius: 0.26, at: [1.05, 0.34, 0.3], ring: { count: 6, axis: 'y' } },
  { shape: 'lathe', name: 'Flame', color: '#ff8a2b', finish: 'glow', profile: [[0.02, -0.55], [0.2, -0.25], [0.3, 0.1], [0.22, 0.35]], at: [0, 0.75, 0] },
  { shape: 'lathe', name: 'Flame core', color: '#ffe27a', finish: 'glow', profile: [[0.32, 0.36], [0.33, 0.1], [0.24, -0.1], [0.2, -0.12]], at: [0, 0.78, 0] },
  { shape: 'cylinder', name: 'Nozzle', color: '#8d99a6', finish: 'metal', radius: 0.46, top: 0.32, height: 0.3, at: [0, 1.16, 0] },
  { shape: 'lathe', name: 'Body', color: '#fdf6ea', finish: 'gloss', profile: [[0.42, 0], [0.66, 0.45], [0.76, 1.1], [0.7, 1.8], [0.5, 2.35]], at: [0, 1.25, 0] },
  { shape: 'lathe', name: 'Nose', color: '#e2344f', finish: 'gloss', profile: [[0.5, 0], [0.36, 0.35], [0.17, 0.66], [0.02, 0.85]], at: [0, 3.6, 0] },
  { shape: 'torus', name: 'Nose ring', color: '#f4b942', finish: 'metal', radius: 0.5, tube: 0.045, at: [0, 3.6, 0], turn: [90, 0, 0] },
  { shape: 'torus', name: 'Lower ring', color: '#e2344f', finish: 'gloss', radius: 0.63, tube: 0.06, at: [0, 1.62, 0], turn: [90, 0, 0] },
  { shape: 'extrude', name: 'Fins', color: '#e2344f', finish: 'gloss', outline: [[0.5, 0.95], [0.95, 0.5], [1.12, -0.25], [0.98, -0.3], [0.7, 0.02], [0.45, 0.08]], depth: 0.09, bevel: 0.03, smooth: true, at: [0, 1.25, 0], ring: { count: 4, axis: 'y' }, turn: [0, 45, 0] },
  { shape: 'torus', name: 'Window frame', color: '#f4b942', finish: 'metal', radius: 0.27, tube: 0.06, at: [0, 2.72, 0.7], turn: [-6, 0, 0] },
  { shape: 'sphere', name: 'Window', color: '#7fd0f5', finish: 'gloss', radius: 0.27, at: [0, 2.72, 0.66], stretch: [1, 1, 0.35] },
  { shape: 'sphere', name: 'Window shine', color: '#ffffff', finish: 'glow', radius: 0.05, at: [-0.09, 2.82, 0.76], stretch: [1, 1, 0.4] },
  { shape: 'torus', name: 'Small frame', color: '#f4b942', finish: 'metal', radius: 0.15, tube: 0.04, at: [0, 2.1, 0.75] },
  { shape: 'sphere', name: 'Small window', color: '#7fd0f5', finish: 'gloss', radius: 0.15, at: [0, 2.1, 0.72], stretch: [1, 1, 0.4] },
  { shape: 'sphere', name: 'Rivets', color: '#d8c9ad', finish: 'metal', radius: 0.03, at: [0.735, 1.98, 0], ring: { count: 16, axis: 'y' } },
  { shape: 'cylinder', name: 'Antenna', color: '#c9d3dc', finish: 'metal', radius: 0.02, height: 0.3, at: [0, 4.55, 0] },
  { shape: 'sphere', name: 'Antenna tip', color: '#ffe27a', finish: 'glow', radius: 0.06, at: [0, 4.73, 0] },
  { shape: 'extrude', name: 'Stars', color: '#ffe9a8', finish: 'glow', outline: [[0, 0.14], [0.04, 0.04], [0.14, 0], [0.04, -0.04], [0, -0.14], [-0.04, -0.04], [-0.14, 0], [-0.04, 0.04]], depth: 0.03, at: [1.45, 2.9, 0], ring: { count: 5, axis: 'y' }, spin: 'y' },
];

const ROBOT: PartInput[] = [
  { shape: 'box', name: 'Feet', color: '#5d7285', size: [0.62, 0.28, 0.85], round: 0.12, at: [0.42, 0.14, 0.08], mirror: 'x' },
  { shape: 'cylinder', name: 'Legs', color: '#a9b8c4', finish: 'metal', radius: 0.13, height: 0.4, at: [0.42, 0.42, 0], mirror: 'x' },
  { shape: 'box', name: 'Body', color: '#bfe3dc', finish: 'gloss', size: [1.75, 1.35, 1.15], round: 0.32, at: [0, 1.25, 0] },
  { shape: 'box', name: 'Chest panel', color: '#f8f4ea', size: [1.1, 0.68, 0.1], round: 0.05, at: [0, 1.3, 0.56] },
  { shape: 'extrude', name: 'Heart', color: '#ff4d6a', finish: 'glow', outline: [[0, -0.16], [0.17, 0.02], [0.15, 0.14], [0.07, 0.15], [0, 0.08], [-0.07, 0.15], [-0.15, 0.14], [-0.17, 0.02]], depth: 0.04, smooth: true, at: [-0.28, 1.31, 0.63] },
  { shape: 'cylinder', name: 'Buttons', color: '#f4b942', finish: 'gloss', radius: 0.06, height: 0.06, at: [0.24, 1.42, 0.63], turn: [90, 0, 0], grid: { count: [3, 1, 1], gap: [0.18, 0, 0] } },
  { shape: 'box', name: 'Display', color: '#33505a', finish: 'gloss', size: [0.5, 0.18, 0.05], round: 0.02, at: [0.24, 1.18, 0.62] },
  { shape: 'cylinder', name: 'Neck', color: '#a9b8c4', finish: 'metal', radius: 0.2, height: 0.25, at: [0, 2.02, 0] },
  { shape: 'torus', name: 'Collar', color: '#5d7285', radius: 0.26, tube: 0.05, at: [0, 2.0, 0], turn: [90, 0, 0] },
  { shape: 'box', name: 'Head', color: '#d6f0ea', finish: 'gloss', size: [2.1, 1.35, 1.25], round: 0.4, at: [0, 2.8, 0] },
  { shape: 'box', name: 'Face', color: '#1f3138', finish: 'gloss', size: [1.65, 0.86, 0.16], round: 0.07, at: [0, 2.8, 0.58] },
  { shape: 'capsule', name: 'Eyes', color: '#8ff5dd', finish: 'glow', radius: 0.11, height: 0.13, at: [0.38, 2.87, 0.655], mirror: 'x', stretch: [1, 1, 0.3] },
  { shape: 'tube', name: 'Smile', color: '#8ff5dd', finish: 'glow', path: [[-0.17, 0.03, 0], [-0.08, -0.05, 0], [0, -0.075, 0], [0.08, -0.05, 0], [0.17, 0.03, 0]], radius: 0.024, at: [0, 2.6, 0.665] },
  { shape: 'sphere', name: 'Cheeks', color: '#ff9db0', finish: 'glow', radius: 0.07, at: [0.6, 2.63, 0.65], mirror: 'x', stretch: [1.2, 0.7, 0.25] },
  { shape: 'cylinder', name: 'Ears', color: '#f4b942', finish: 'gloss', radius: 0.27, height: 0.18, at: [1.1, 2.8, 0], turn: [0, 0, 90], mirror: 'x' },
  { shape: 'cylinder', name: 'Antenna', color: '#a9b8c4', finish: 'metal', radius: 0.035, height: 0.45, at: [0, 3.65, 0] },
  { shape: 'sphere', name: 'Antenna light', color: '#ff4d6a', finish: 'glow', radius: 0.12, at: [0, 3.93, 0] },
  { shape: 'sphere', name: 'Shoulders', color: '#5d7285', radius: 0.2, at: [0.95, 1.65, 0], mirror: 'x' },
  { shape: 'tube', name: 'Raised arm', color: '#a9b8c4', finish: 'metal', path: [[0.98, 1.65, 0], [1.4, 1.6, 0.05], [1.62, 1.95, 0.1], [1.66, 2.35, 0.12]], radius: 0.1 },
  { shape: 'sphere', name: 'Waving hand', color: '#f4b942', finish: 'gloss', radius: 0.22, at: [1.67, 2.5, 0.12] },
  { shape: 'capsule', name: 'Fingers', color: '#f4b942', finish: 'gloss', radius: 0.065, height: 0.14, at: [1.67, 2.73, 0.12], grid: { count: [3, 1, 1], gap: [0.15, 0, 0] } },
  { shape: 'tube', name: 'Lowered arm', color: '#a9b8c4', finish: 'metal', path: [[-0.98, 1.65, 0], [-1.28, 1.45, 0.03], [-1.32, 1.1, 0.1], [-1.24, 0.86, 0.18]], radius: 0.1 },
  { shape: 'sphere', name: 'Hand', color: '#f4b942', finish: 'gloss', radius: 0.21, at: [-1.23, 0.75, 0.2] },
];

const HEADPHONES: PartInput[] = [
  { shape: 'torus', name: 'Headband', color: '#e2344f', finish: 'gloss', radius: 1.2, tube: 0.09, arc: 180, at: [0, 2.82, 0] },
  { shape: 'cylinder', name: 'Ear cups', color: '#e2344f', finish: 'gloss', radius: 0.42, height: 0.3, at: [1.2, 2.8, 0], turn: [0, 0, 90], mirror: 'x' },
  { shape: 'torus', name: 'Ear pads', color: '#3b2a30', radius: 0.32, tube: 0.1, at: [1.06, 2.8, 0], turn: [0, 90, 0], mirror: 'x' },
  { shape: 'cylinder', name: 'Ear cup caps', color: '#fdf6ea', finish: 'gloss', radius: 0.2, height: 0.04, at: [1.36, 2.8, 0], turn: [0, 0, 90], mirror: 'x' },
];

const COFFEE: PartInput[] = [
  { shape: 'lathe', name: 'Saucer', color: '#f7efe2', finish: 'gloss', profile: [[0, 0.02], [0.8, 0.02], [1.35, 0.12], [1.8, 0.3], [1.84, 0.34], [1.78, 0.36], [1.3, 0.2], [0.8, 0.11], [0, 0.1]] },
  { shape: 'torus', name: 'Saucer rim', color: '#d9a441', finish: 'metal', radius: 1.81, tube: 0.025, at: [0, 0.345, 0], turn: [90, 0, 0] },
  { shape: 'lathe', name: 'Cup', color: '#fffaf1', finish: 'gloss', profile: [[0, 0.12], [0.5, 0.12], [0.56, 0.2], [0.82, 0.5], [1.04, 1], [1.12, 1.55], [1.14, 1.62], [1.08, 1.62], [1.02, 1.5], [0.95, 1.05], [0.7, 0.5], [0, 0.35]] },
  { shape: 'torus', name: 'Cup rim', color: '#d9a441', finish: 'metal', radius: 1.11, tube: 0.028, at: [0, 1.63, 0], turn: [90, 0, 0] },
  { shape: 'cylinder', name: 'Coffee', color: '#6b3a1e', finish: 'gloss', radius: 1.0, height: 0.06, at: [0, 1.4, 0] },
  { shape: 'extrude', name: 'Milk heart', color: '#fbe9cf', outline: [[0, -0.48], [0.44, 0.02], [0.4, 0.36], [0.17, 0.4], [0, 0.22], [-0.17, 0.4], [-0.4, 0.36], [-0.44, 0.02]], depth: 0.03, smooth: true, at: [0, 1.44, 0.02], turn: [-90, 0, 0] },
  { shape: 'tube', name: 'Handle', color: '#fffaf1', finish: 'gloss', path: [[1.02, 1.3, 0], [1.45, 1.38, 0], [1.62, 1.05, 0], [1.36, 0.72, 0], [0.86, 0.62, 0]], radius: 0.095 },
  { shape: 'sphere', name: 'Spoon', color: '#d3d8dd', finish: 'metal', radius: 0.24, at: [-1.18, 0.37, 0.92], stretch: [0.8, 0.28, 1.2], turn: [0, 52, 0] },
  { shape: 'tube', name: 'Spoon handle', color: '#d3d8dd', finish: 'metal', path: [[-1.02, 0.38, 1.04], [-0.55, 0.46, 1.42], [-0.05, 0.42, 1.72], [0.3, 0.44, 1.92]], radius: 0.04 },
  { shape: 'box', name: 'Biscuit', color: '#d99a55', size: [0.62, 0.14, 0.42], round: 0.06, at: [1.12, 0.36, 1.0], turn: [0, 38, 8] },
  { shape: 'sphere', name: 'Biscuit dots', color: '#a86a30', radius: 0.03, at: [1.12, 0.44, 1.0], turn: [0, 38, 8], grid: { count: [3, 1, 2], gap: [0.15, 0, 0.13] } },
  { shape: 'tube', name: 'Steam', color: '#fff3ee', finish: 'glow', path: [[-0.35, 1.75, 0], [-0.52, 2.1, 0.05], [-0.25, 2.45, 0], [-0.42, 2.85, -0.05]], radius: 0.035 },
  { shape: 'tube', name: 'Steam', color: '#fff3ee', finish: 'glow', path: [[0.05, 1.8, 0.1], [-0.1, 2.25, 0.1], [0.2, 2.7, 0.05], [0.04, 3.25, 0]], radius: 0.04 },
  { shape: 'tube', name: 'Steam', color: '#fff3ee', finish: 'glow', path: [[0.42, 1.75, -0.05], [0.28, 2.05, 0], [0.54, 2.4, 0], [0.4, 2.75, 0]], radius: 0.035 },
];

/** The same computer in pink, as a change asked for in words. */
const PINK: Record<string, string> = {
  '#efe3cc': '#ffc2d4', '#d9c7a8': '#f29bb6', '#e2d2b4': '#f7adc4', '#cdb994': '#ee8dab', '#bda981': '#dd7596',
  '#fffaf0': '#fff2f6',
};
const PINK_COMPUTER: PartInput[] = [
  ...COMPUTER.filter(part => part.name !== 'Code' && part.name !== 'Cursor').map(part => ({ ...part, color: PINK[part.color] ?? part.color })),
  { shape: 'extrude', name: 'Heart', color: '#ff5c86', finish: 'glow', outline: [[0, -0.55], [0.56, 0.04], [0.5, 0.42], [0.22, 0.48], [0, 0.28], [-0.22, 0.48], [-0.5, 0.42], [-0.56, 0.04]], depth: 0.03, smooth: true, at: [0, 1.92, 1.375] },
];

const ready = (parts: PartInput[]): Part[] => parts.map(part => PartSchema.parse(part));

export type ExampleId = 'computer' | 'rocket' | 'robot' | 'coffee';

/** `title` and `prompt` are translation keys; `change` is a follow-up saved together with the model. */
export type Example = {
  id: ExampleId;
  title: string;
  prompt: string;
  parts: Part[];
  change?: { title: string; prompt: string; parts: Part[] };
};

export const EXAMPLES: Example[] = [
  {
    id: 'computer',
    title: 'ai_ex_computer',
    prompt: 'ai_ex_computer_prompt',
    parts: ready(COMPUTER),
    change: { title: 'ai_ex_computer_pink', prompt: 'ai_ex_computer_change', parts: ready(PINK_COMPUTER) },
  },
  { id: 'rocket', title: 'ai_ex_rocket', prompt: 'ai_ex_rocket_prompt', parts: ready(ROCKET) },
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
  { id: 'coffee', title: 'ai_ex_coffee', prompt: 'ai_ex_coffee_prompt', parts: ready(COFFEE) },
];

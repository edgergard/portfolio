import { parts as launch, rocket } from './launch';
import type { Vec3 } from './shapes';

/** How far the boosters stand from the middle of the rocket. */
const SIDE = 0.63;

/** The same on both sides. Half a turn around the rocket's middle, so only for shapes that look alike upside down. */
const both = (y: number, z = 0) =>
  ({ ...rocket([SIDE, y, z]), ring: { count: 2, axis: 'z', center: rocket([0, y, z]).at as Vec3 } });

const nose = (side: number) => ({
  shape: 'lathe', name: 'Booster nose', color: '#b8233f', finish: 'gloss',
  profile: [[0.172, 0], [0.145, 0.13], [0.075, 0.28], [0.01, 0.36]], ...rocket([side, 0.82, 0]),
});

const flame = (side: number) => ({
  shape: 'lathe', name: 'Booster flame', color: '#d0213f', finish: 'glow',
  profile: [[0.01, -0.68], [0.05, -0.5], [0.12, -0.3], [0.14, -0.15], [0.09, -0.03]],
  ...rocket([side, -0.2, 0]),
});

export const parts: unknown[] = [
  ...launch,
  { shape: 'capsule', name: 'Boosters', color: '#ffffff', finish: 'gloss', radius: 0.165, height: 0.8, ...both(0.42) },
  { shape: 'cylinder', name: 'Booster nozzles', color: '#e4e4e7', finish: 'metal', radius: 0.115, height: 0.16, ...both(-0.16) },
  nose(-SIDE),
  nose(SIDE),
  flame(-SIDE),
  flame(SIDE),
  { shape: 'sphere', name: 'Booster flame cores', color: '#ffffff', finish: 'glow', radius: 0.085, stretch: [1, 2, 1], ...both(-0.4, 0.08) },
];

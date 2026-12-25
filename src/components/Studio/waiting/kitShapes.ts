import {
  CapsuleGeometry, ExtrudeGeometry, LatheGeometry, Shape, SphereGeometry, TorusGeometry, Vector2,
  type BufferGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PALETTE } from '@/lib/model3d/palette';
import type { Theme } from '../../../theme';

const DETAIL = 40;

/** An arc of a lathe's profile, angles in degrees: from the bottom of the solid to its top. */
const arc = (x: number, y: number, radius: number, from: number, to: number, steps = 7) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const angle = ((from + ((to - from) * i) / steps) * Math.PI) / 180;

    return new Vector2(Math.max(0, x + radius * Math.cos(angle)), y + radius * Math.sin(angle));
  });

const turned = (...profile: Vector2[]) => new LatheGeometry(profile, DETAIL);

/** Five points, each rounded off like a cookie's. */
const star = () => {
  const corner = (i: number) => {
    const angle = Math.PI / 2 + (i * Math.PI) / 5;

    return new Vector2(Math.cos(angle), Math.sin(angle)).multiplyScalar(i % 2 ? 0.25 : 0.5);
  };

  const shape = new Shape();

  for (let i = 0; i < 10; i += 1) {
    const [before, here, after] = [corner(i + 9), corner(i), corner(i + 1)];
    const start = here.clone().lerp(before, 0.24);
    const end = here.clone().lerp(after, 0.24);

    if (i === 0) {
      shape.moveTo(start.x, start.y);
    } else {
      shape.lineTo(start.x, start.y);
    }

    shape.quadraticCurveTo(here.x, here.y, end.x, end.y);
  }

  shape.closePath();

  return new ExtrudeGeometry(shape, {
    depth: 0.12, bevelSize: 0.07, bevelThickness: 0.08, bevelSegments: 5, curveSegments: 5,
  }).translate(0, 0, -0.06);
};

/** The solids of the kit, each about 1 across, with the soft edges of a wooden toy. */
export const SHAPES = {
  ball: () => new SphereGeometry(0.5, DETAIL, DETAIL / 2),
  box: () => new RoundedBoxGeometry(0.86, 0.86, 0.86, 5, 0.12),
  cone: () => turned(
    new Vector2(0, -0.45), ...arc(0.37, -0.37, 0.08, -90, 26), ...arc(0, 0.4, 0.08, 26, 90),
  ),
  cylinder: () => turned(
    new Vector2(0, -0.42), ...arc(0.34, -0.34, 0.08, -90, 0), ...arc(0.34, 0.34, 0.08, 0, 90),
    new Vector2(0, 0.42),
  ),
  /** Stands on its flat side at 0. */
  dome: () => turned(
    new Vector2(0, 0), ...arc(0.44, 0.055, 0.055, -90, 0), ...arc(0, 0, 0.5, 7, 90, 16),
  ),
  pill: () => new CapsuleGeometry(0.27, 0.5, 10, 28),
  ring: () => new TorusGeometry(0.35, 0.14, 18, 48),
  star,
  /** A cut stone, point down; flat faces come from its material. */
  gem: () => new LatheGeometry([
    new Vector2(0, -0.5), new Vector2(0.5, 0.12), new Vector2(0.3, 0.36), new Vector2(0, 0.36),
  ], 8),
} satisfies Record<string, () => BufferGeometry>;

export type ShapeName = keyof typeof SHAPES;

const [, BLACK, , , , GREY, LIGHT, WHITE] = PALETTE.NEUTRALS;
const [DEEP, WINE, BURGUNDY, RED] = PALETTE.BURGUNDY;

/** The light theme's wine is as bright as the burgundy solids: they go a shade darker on it. */
const DARKER: Record<string, string> = { [RED]: BURGUNDY, [BURGUNDY]: WINE, [WINE]: DEEP };

export const colorOf = (name: SolidName, theme: Theme) => {
  const { color } = SOLIDS[name];

  return theme === 'light' ? DARKER[color] ?? color : color;
};

/**
 * Everything in the box, in the order it goes around the stage: light, dark and red solids take
 * turns there.
 */
export const SOLIDS = {
  whiteBall: { shape: 'ball', color: WHITE },
  redBox: { shape: 'box', color: BURGUNDY },
  greyRing: { shape: 'ring', color: GREY },
  blackPill: { shape: 'pill', color: BLACK },
  whiteCylinder: { shape: 'cylinder', color: WHITE },
  gem: { shape: 'gem', color: RED },
  star: { shape: 'star', color: WHITE },
  blackBall: { shape: 'ball', color: BLACK },
  greyCone: { shape: 'cone', color: LIGHT },
  redRing: { shape: 'ring', color: RED },
  whitePill: { shape: 'pill', color: WHITE },
  blackCylinder: { shape: 'cylinder', color: BLACK },
  lightBall: { shape: 'ball', color: LIGHT },
  redCone: { shape: 'cone', color: BURGUNDY },
  whiteBox: { shape: 'box', color: WHITE },
  redBall: { shape: 'ball', color: WINE },
  blackBox: { shape: 'box', color: BLACK },
  redDome: { shape: 'dome', color: BURGUNDY },
} satisfies Record<string, { shape: ShapeName; color: string }>;

export type SolidName = keyof typeof SOLIDS;

type Vec3 = [number, number, number];

export type Piece = {
  solid: SolidName;
  at: Vec3;
  size: number | Vec3;
  /** Degrees. */
  turn?: Vec3;
};

export type Idea = {
  /** From the ground up: that is the order they click together in. */
  pieces: Piece[];
  /** Leans to the side, degrees. */
  tilt?: number;
  /** Where the light goes off when it is whole. */
  spark?: Vec3;
};

/** Where the ideas stand: they are drawn from here up to about the same height above the middle. */
export const GROUND = -0.54;

/** What Claude tries out while it thinks, in the space of the stage (±1). */
export const IDEAS: Idea[] = [
  // A robot.
  {
    pieces: [
      { solid: 'redBox', at: [0, -0.35, 0], size: [0.46, 0.44, 0.36] },
      { solid: 'whiteBox', at: [0, 0.07, 0], size: [0.6, 0.5, 0.5] },
      { solid: 'blackPill', at: [0, 0.09, 0.19], size: [0.24, 0.38, 0.2], turn: [0, 0, 90] },
      { solid: 'redCone', at: [0, 0.35, 0], size: [0.14, 0.22, 0.14] },
      { solid: 'gem', at: [0, 0.51, 0], size: 0.17 },
    ],
  },
  // An ice cream.
  {
    tilt: -7,
    pieces: [
      { solid: 'greyCone', at: [0, -0.28, 0], size: [0.5, 0.66, 0.5], turn: [180, 0, 0] },
      { solid: 'whiteBall', at: [0, 0.13, 0], size: 0.48 },
      { solid: 'redBall', at: [0, 0.4, 0], size: 0.37 },
      { solid: 'star', at: [0.02, 0.63, 0], size: 0.2, turn: [0, 0, -10] },
    ],
  },
  // A rocket.
  {
    tilt: 14,
    pieces: [
      { solid: 'gem', at: [0, -0.45, 0], size: [0.24, 0.36, 0.24] },
      { solid: 'blackBox', at: [0, -0.25, 0], size: [0.44, 0.44, 0.09], turn: [0, 0, 45] },
      { solid: 'whitePill', at: [0, -0.02, 0], size: [0.72, 0.7, 0.72] },
      { solid: 'redCone', at: [0, 0.37, 0], size: [0.54, 0.52, 0.54] },
      { solid: 'greyRing', at: [0, 0, 0.18], size: 0.22 },
    ],
  },
  // A lamp.
  {
    spark: [0, 0.2, 0.2],
    pieces: [
      { solid: 'blackCylinder', at: [0, -0.49, 0], size: [0.5, 0.13, 0.5] },
      { solid: 'whitePill', at: [0, -0.12, 0], size: [0.12, 0.76, 0.12] },
      { solid: 'whiteBall', at: [0, 0.2, 0], size: 0.27 },
      { solid: 'redDome', at: [0, 0.2, 0], size: [0.7, 0.66, 0.7] },
    ],
  },
  // A snowman.
  {
    pieces: [
      { solid: 'whiteBall', at: [0, -0.27, 0], size: 0.56 },
      { solid: 'redRing', at: [0, 0.01, 0], size: 0.4, turn: [90, 0, 0] },
      { solid: 'lightBall', at: [0, 0.16, 0], size: 0.4 },
      { solid: 'redCone', at: [0, 0.15, 0.24], size: [0.1, 0.18, 0.1], turn: [90, 0, 0] },
      { solid: 'blackCylinder', at: [0.03, 0.44, 0], size: [0.34, 0.3, 0.34], turn: [0, 0, -10] },
    ],
  },
  // A castle.
  {
    pieces: [
      { solid: 'blackBox', at: [0, -0.46, 0], size: [0.6, 0.2, 0.6] },
      { solid: 'whiteCylinder', at: [0, -0.12, 0], size: [0.46, 0.64, 0.46] },
      { solid: 'greyRing', at: [0, 0.14, 0], size: [0.46, 0.46, 0.4], turn: [90, 0, 0] },
      { solid: 'redCone', at: [0, 0.36, 0], size: [0.54, 0.48, 0.54] },
      { solid: 'star', at: [0, 0.65, 0], size: 0.19 },
    ],
  },
  // A mushroom.
  {
    tilt: 6,
    pieces: [
      { solid: 'whitePill', at: [0, -0.22, 0], size: [0.68, 0.62, 0.68] },
      { solid: 'redDome', at: [0, -0.02, 0], size: [0.94, 0.9, 0.94] },
      { solid: 'whiteBall', at: [-0.17, 0.27, 0.31], size: 0.17 },
      { solid: 'lightBall', at: [0.21, 0.17, 0.35], size: 0.12 },
    ],
  },
  // Scales that can't decide.
  {
    pieces: [
      { solid: 'redCone', at: [0, -0.28, 0], size: [0.54, 0.56, 0.54] },
      { solid: 'blackPill', at: [0, 0.02, 0], size: [0.17, 0.94, 0.17], turn: [0, 0, 90] },
      { solid: 'whiteBall', at: [-0.35, 0.21, 0], size: 0.29 },
      { solid: 'redBox', at: [0.35, 0.19, 0], size: 0.27 },
      { solid: 'star', at: [0, 0.22, 0], size: 0.28 },
    ],
  },
];

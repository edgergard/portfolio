import { z } from 'zod';
import { toPalette } from './palette';

/**
 * A 3D model as data. Claude writes it as JSON Lines (a title line, then one line per part), the
 * server checks every line against this file and the browser turns the parts into three.js meshes.
 * Nothing the model writes is ever run as code: a line that doesn't fit is dropped.
 */

/** Where the prompt goes (src/app/api/model/route.ts). */
export const MODEL_ENDPOINT = '/api/model';

export const LIMITS = {
  prompt: 160,
  parts: 70,
  /** Copies one part may turn into (ring × grid × mirror). */
  copies: 80,
  /** Copies of all parts together: each one is drawn on its own, on phones too. */
  meshes: 300,
  points: 40,
  title: 60,
} as const;

const clamped = (min: number, max: number) =>
  z.number().finite().transform(v => Math.min(max, Math.max(min, v)));

const length = clamped(0.005, 12);
const coord = clamped(-12, 12);
const angle = clamped(-360, 360);
const vec2 = z.tuple([coord, coord]);
const vec3 = z.tuple([coord, coord, coord]);
const axis = z.enum(['x', 'y', 'z']);
const count = (max: number) => clamped(1, max).transform(Math.round);

export const FINISHES = ['matte', 'gloss', 'metal', 'glass', 'glow'] as const;

/** What every part has, whatever its shape. Angles are in degrees. */
const common = {
  name: z.string().trim().min(1).max(40),
  color: z.string().regex(/^#[0-9a-f]{6}$/i).transform(toPalette),
  finish: z.enum(FINISHES).default('matte'),
  at: vec3.default([0, 0, 0]),
  turn: z.tuple([angle, angle, angle]).default([0, 0, 0]),
  stretch: z.tuple([length, length, length]).default([1, 1, 1]),
  /** A mirrored twin on the other side of the x or z plane. */
  mirror: z.enum(['x', 'z']).optional(),
  /** Copies in a circle around `center`. */
  ring: z.object({ count: count(48), axis: axis.default('y'), center: vec3.default([0, 0, 0]) }).optional(),
  /** Copies in rows, centred on `at`. */
  grid: z.object({ count: z.tuple([count(16), count(16), count(16)]), gap: vec3 }).optional(),
  /** Keeps turning around its own axis (or the ring's centre). */
  spin: axis.optional(),
};

const points = z.array(vec2).min(3).max(LIMITS.points);

export const PartSchema = z.discriminatedUnion('shape', [
  z.object({ shape: z.literal('box'), size: z.tuple([length, length, length]), round: clamped(0, 3).default(0), ...common }),
  z.object({ shape: z.literal('sphere'), radius: length, ...common }),
  z.object({ shape: z.literal('dome'), radius: length, ...common }),
  z.object({
    shape: z.literal('cylinder'),
    radius: length,
    top: clamped(0, 12).optional(),
    height: length,
    sides: count(64).optional(),
    ...common,
  }),
  z.object({ shape: z.literal('capsule'), radius: length, height: length, ...common }),
  z.object({ shape: z.literal('torus'), radius: length, tube: length, arc: clamped(5, 360).default(360), ...common }),
  z.object({ shape: z.literal('lathe'), profile: points, smooth: z.boolean().default(true), ...common }),
  z.object({
    shape: z.literal('extrude'),
    outline: points,
    depth: length,
    bevel: clamped(0, 0.5).default(0),
    smooth: z.boolean().default(false),
    ...common,
  }),
  z.object({
    shape: z.literal('tube'),
    path: z.array(vec3).min(2).max(LIMITS.points),
    radius: length,
    closed: z.boolean().default(false),
    ...common,
  }),
]);

export type Part = z.infer<typeof PartSchema>;
/** A part as it is written: defaults may be left out. */
export type PartInput = z.input<typeof PartSchema>;

export type Model = { title: string; parts: Part[] };
export type ModelInput = { title: string; parts: PartInput[] };

const TitleSchema = z.object({
  title: z.string().trim().min(1).transform(t => t.slice(0, LIMITS.title)),
  /** In a conversation: another object, not a change to the one on screen. */
  new: z.boolean().default(false),
});
const DeclineSchema = z.object({ decline: z.literal(true) });

/** How many meshes a part turns into. */
export const copiesOf = ({ mirror, ring, grid }: Part) => {
  const [x, y, z] = grid?.count ?? [1, 1, 1];

  return (mirror ? 2 : 1) * (ring?.count ?? 1) * x * y * z;
};

export type Line = { kind: 'title'; title: string; isNew: boolean } | { kind: 'part'; part: Part } | { kind: 'decline' };

/** One line of Claude's answer, or null when it isn't one we can use. */
export const parseLine = (raw: string): Line | null => {
  const text = raw.trim();

  if (!text.startsWith('{')) {
    return null;
  }

  let json: unknown;

  try {
    json = JSON.parse(text);
  } catch {
    return null;
  }

  const part = PartSchema.safeParse(json);

  if (part.success) {
    return copiesOf(part.data) <= LIMITS.copies ? { kind: 'part', part: part.data } : null;
  }

  const title = TitleSchema.safeParse(json);

  if (title.success) {
    return { kind: 'title', title: title.data.title, isNew: title.data.new };
  }

  return DeclineSchema.safeParse(json).success ? { kind: 'decline' } : null;
};

/** What the page sends: the visitor's words and, for a change, the model on screen. */
export const RequestSchema = z.object({
  prompt: z.string().trim().min(2).max(LIMITS.prompt),
  base: z.object({
    title: z.string().trim().min(1).max(LIMITS.title),
    parts: z.array(PartSchema).min(1).max(LIMITS.parts)
      .refine(parts => parts.reduce((sum, part) => sum + copiesOf(part), 0) <= LIMITS.meshes),
  }).optional(),
});

export type BuildError = 'invalid' | 'not_configured' | 'rate_limited' | 'busy' | 'declined' | 'failed';

/** One line of our own answer to the page. */
export type BuildEvent =
  | { type: 'title'; title: string; isNew: boolean }
    | { type: 'part'; part: Part }
    | { type: 'done'; ms: number; tokens: number }
    | { type: 'error'; error: BuildError };

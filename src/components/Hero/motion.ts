/** Pointer over the hero in panel NDC (−1…1, y up); `hovering` is false once it leaves the hero. */
export type ScenePointer = { x: number; y: number; hovering: boolean };

/** Longest step the animation takes in one frame, so a stalled tab doesn't make it jump. */
export const MAX_DT = 0.05;

/** Frame-rate-independent exponential approach of `current` towards `target`. */
export const damp = (current: number, target: number, rate: number, dt: number): number =>
  current + (target - current) * (1 - Math.exp(-rate * dt));

/** Share of normal speed the hero keeps under prefers-reduced-motion: gentler, still clearly alive. */
export const REDUCED_SPEED = 0.6;

/** Animation speed multiplier for the hero scene. */
export const motionSpeed = (reducedMotion: boolean): number => (reducedMotion ? REDUCED_SPEED : 1);

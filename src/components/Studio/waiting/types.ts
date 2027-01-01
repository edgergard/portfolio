import type { RefObject } from 'react';
import type { Group, Vector3 } from 'three';

/** thinking: Claude has the prompt, nothing is back yet; building: parts arrive one by one. */
export type WaitPhase = 'thinking' | 'building' | 'off';

/**
 * What fills the stage while Claude works. Always mounted, so its shaders compile in the warm-up;
 * it hides itself (`visible = false`) once the phase is off and its farewell is over.
 * Its space: the middle of the stage is 0, ±1 reaches the nearer edges of the stage, +z looks at the visitor.
 */
export type WaitProps = {
  phase: WaitPhase;
  /** The part that arrived last: `n` goes up with each one, `at` follows the model as it turns. */
  landed: RefObject<{ n: number; at: Vector3; size: number }>;
  /** The model's parts as three.js meshes; when thinking starts it is still the old model, full size. */
  model: RefObject<Group | null>;
  /** The pointer in the same space, on the plane z = 0; `active` while it is over the panel. */
  pointer: RefObject<{ x: number; y: number; active: boolean }>;
  /** Time multiplier: 1 normally, lower under reduced motion. */
  speed: number;
  /** Reduced motion: no flights, no bursts; a calm fade and slow turning at most. */
  still: boolean;
};

import { Matrix4 } from 'three';
import { describe, expect, it } from 'vitest';
import { FORMS, formOf, seeded } from './stardustForms';
import { Dust, GRAINS, POINTS, SPARKS } from './stardustMotion';
import type { WaitPhase } from './types';

const PHASES: WaitPhase[] = ['thinking', 'building', 'off'];
const FRAME = 1 / 60;

const input = (phase: WaitPhase, still = false) => ({
  phase, still, frame: new Matrix4(), pointer: { x: 0, y: 0, active: false },
});

/** Runs the dust for so many seconds; says whether anything is left to see. */
const run = (dust: Dust, seconds: number, now: ReturnType<typeof input>) => {
  let alive = true;

  for (let t = 0; t < seconds; t += FRAME) {
    alive = dust.step(FRAME, now);
  }

  return alive;
};

/** The farthest any grain that can be seen is from the middle of the stage. */
const reach = ({ place, look }: Dust) => {
  let far = 0;

  for (let i = 0; i < GRAINS; i += 1) {
    if (look[i * 4] > 0) {
      far = Math.max(far, Math.hypot(place[i * 4], place[i * 4 + 1], place[i * 4 + 2]));
    }
  }

  return far;
};

/** One place in the model, many times over: what lands there lights up around it. */
const part = (x: number, y: number, z: number) => ({
  at: Float32Array.from({ length: SPARKS * 3 }, (_, i) => [x, y, z][i % 3]),
  face: Float32Array.from({ length: SPARKS * 3 }, (_, i) => [0, 0, 1][i % 3]),
});

describe('the dust', () => {
  it.each(FORMS.map((form, i) => [form.name, i] as const))('has a place on the stage for every grain: %s', (_, i) => {
    const { at, face } = formOf(i, GRAINS);

    expect(at).toHaveLength(GRAINS * 3);
    expect(face).toHaveLength(GRAINS * 3);
    expect(at.every(n => Math.abs(n) < 1.2)).toBe(true);
  });

  it.each([false, true])('takes the phases in any order, and leaves nothing behind (reduced motion: %s)', (still) => {
    const dust = new Dust();
    const random = seeded(7);

    for (let i = 0; i < 12; i += 1) {
      const phase = PHASES[Math.floor(random() * PHASES.length)];
      const now = input(phase, still);

      now.pointer = { x: random() * 2 - 1, y: random() * 2 - 1, active: random() > 0.5 };

      if (phase === 'thinking') {
        dust.crumble(null);
      }

      run(dust, random() * 1.5, now);

      if (phase === 'building') {
        dust.dive(part(0, 0, 0), random());
      }

      expect([...dust.place, ...dust.look].every(Number.isFinite)).toBe(true);
      expect(reach(dust)).toBeLessThan(3);
    }

    expect(run(dust, 4, input('off', still))).toBe(false);
    expect(reach(dust)).toBe(0);
  });

  it('survives two frames with the same time while the pointer moves', () => {
    const dust = new Dust();
    const now = input('thinking');

    dust.crumble(null);
    run(dust, 1, now);

    [0.1, 0.2, 0.3].forEach((x) => {
      now.pointer = { x, y: 0, active: true };
      dust.step(0, now);
    });
    run(dust, 0.5, now);

    expect(dust.place.every(Number.isFinite)).toBe(true);
  });

  it('dives into the part that has just landed, and glows there', () => {
    const dust = new Dust();
    const now = input('building');

    dust.crumble(null);
    run(dust, 2, input('thinking'));
    run(dust, 1.5, now);
    dust.dive(part(0.3, 0.4, 0.1), 0.5);

    let lit = 0;

    for (let t = 0; t < 1.5; t += FRAME) {
      dust.step(FRAME, now);
      let near = 0;

      for (let i = 0; i < GRAINS; i += 1) {
        const [x, y, z] = dust.place.subarray(i * 4, i * 4 + 3);

        near += dust.look[i * 4 + 1] > 0.3 && Math.hypot(x - 0.3, y - 0.4, z - 0.1) < 0.12 ? 1 : 0;
      }

      lit = Math.max(lit, near);
    }

    expect(lit).toBeGreaterThan(20);
    expect(dust.place).toHaveLength(POINTS * 4);
  });
});

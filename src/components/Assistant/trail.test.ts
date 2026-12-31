import { describe, expect, it } from 'vitest';
import { createTrail, HISTORY } from './trail';

const run = (fps: number, seconds: number, level: (at: number) => number) => {
  const trail = createTrail();
  let voice = trail(0, 0);

  for (let frame = 1; frame <= seconds * fps; frame += 1) {
    voice = trail(1 / fps, level(frame / fps));
  }

  return voice;
};

describe('the trail of the voice', () => {
  it('starts silent', () => {
    expect([...createTrail()(0, 1)]).toEqual(Array(HISTORY).fill(0));
  });

  it('keeps the newest moment first', () => {
    const voice = run(40, 1, at => at);

    expect(voice[0]).toBeGreaterThan(voice[10]);
    expect(voice[10]).toBeGreaterThan(voice[30]);
  });

  it('moves at the same pace on a slow and on a fast screen', () => {
    // A loud half a second, then half a second of silence.
    const burst = (at: number) => (at <= 0.5 ? 1 : 0);
    const loudest = (fps: number) => run(fps, 1, burst).indexOf(1);

    expect(Math.abs(loudest(30) - loudest(120))).toBeLessThanOrEqual(1);
  });
});

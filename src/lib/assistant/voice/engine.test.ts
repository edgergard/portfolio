// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { ENGINE_RATE, say, voiceInstalled } from './engine';

const level = (sound: Float32Array) =>
  Math.sqrt(sound.reduce((sum, sample) => sum + sample ** 2, 0) / sound.length);

/** The voice itself is 150 MB: it is there after `npm run voice` or a build. */
describe.skipIf(!voiceInstalled())('say', () => {
  it('reads both languages at the pace of speech, and the same words the same way', async () => {
    const { signal } = new AbortController();
    let worked = 0;
    const took = (seconds: number) => {
      worked += seconds;
    };

    const english = { text: 'He builds mobile apps with React Native.', lang: 'en', hurry: true, signal, took } as const;
    const first = await say(english);
    const ukrainian = await say({ ...english, text: 'Він ство́рює мобі́льні застосу́нки 🚀', lang: 'uk' });

    for (const sound of [first, ukrainian]) {
      expect(sound.length / ENGINE_RATE).toBeGreaterThan(1.5);
      expect(sound.length / ENGINE_RATE).toBeLessThan(6);
      expect(level(sound)).toBeGreaterThan(0.01);
    }

    expect(worked).toBeGreaterThan(0);
    expect(await say(english)).toEqual(first);
  }, 60_000);

  it('stops working when nobody listens any more', async () => {
    const visitor = new AbortController();
    let parts = 0;
    const saying = say({
      text: 'He builds mobile apps.', lang: 'en', signal: visitor.signal,
      took: () => {
        parts += 1;

        if (parts === 4) {
          visitor.abort();
        }
      },
    });

    await expect(saying).rejects.toThrow();
    expect(parts).toBe(4);
  }, 60_000);
});

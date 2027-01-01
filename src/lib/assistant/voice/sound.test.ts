import { describe, expect, it } from 'vitest';
import { halve, toPcm, trim } from './sound';

const tone = (hertz: number, rate: number, seconds: number, loudness = 0.3) =>
  Float32Array.from({ length: rate * seconds }, (_, i) =>
    loudness * Math.sin(2 * Math.PI * hertz * i / rate));

const level = (sound: Float32Array) =>
  Math.sqrt(sound.reduce((sum, sample) => sum + sample ** 2, 0) / sound.length);

const samples = (pcm: Uint8Array) => new Int16Array(pcm.buffer);

describe('halve', () => {
  it('keeps speech and drops what half the samples can not hold', () => {
    const speech = halve(tone(1000, 44_100, 1));

    expect(speech).toHaveLength(22_050);
    expect(level(speech)).toBeCloseTo(level(tone(1000, 44_100, 1)), 2);
    // Without a filter it would come back as a whistle at 7 kHz.
    expect(level(halve(tone(15_000, 44_100, 1)))).toBeLessThan(0.002);
  });
});

describe('trim', () => {
  it('takes the silence off both ends and leaves the words whole', () => {
    const sound = new Float32Array(22_050 * 2);

    sound.set(tone(200, 22_050, 1), 11_025);
    const words = trim(sound, 22_050);

    expect(words.length).toBeGreaterThan(22_050);
    expect(words.length).toBeLessThan(22_050 * 1.15);
  });

  it('leaves nothing of silence', () => {
    expect(trim(new Float32Array(5000), 22_050)).toHaveLength(0);
  });
});

describe('toPcm', () => {
  it('makes quiet and loud voices equally loud, never distorted, and adds the pause', () => {
    const quiet = samples(toPcm(tone(200, 22_050, 1, 0.05), 100));
    const loud = samples(toPcm(tone(200, 22_050, 1, 0.6)));
    const peak = (pcm: Int16Array) => Math.max(...pcm.map(Math.abs));

    expect(quiet).toHaveLength(22_150);
    expect(quiet.slice(-100).every(sample => sample === 0)).toBe(true);
    expect(Math.abs(peak(quiet) - peak(loud))).toBeLessThan(50);

    const click = new Float32Array(22_050).fill(0.001);

    click[5] = 1;
    expect(peak(samples(toPcm(click)))).toBeLessThan(32_767);
    expect(samples(toPcm(new Float32Array(0), 10))).toHaveLength(10);
  });
});

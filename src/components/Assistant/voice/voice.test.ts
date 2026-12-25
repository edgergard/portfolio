import { describe, expect, it, vi } from 'vitest';
import { createPlayer } from './player';
import { createEar, micError } from './recorder';
import { spokenAt } from './timing';

const base64 = (bytes: number[]) => btoa(String.fromCharCode(...bytes));

/** An audio context whose clock the test moves; one sample a second keeps the sums simple. */
const fakeContext = () => {
  const buffers: Float32Array[] = [];
  const starts: number[] = [];
  const stopped = vi.fn();
  const context = {
    currentTime: 10,
    outputLatency: 0,
    destination: {},
    createAnalyser: () => ({
      connect: vi.fn(),
      disconnect: vi.fn(),
      getFloatTimeDomainData: (to: Float32Array) => to.fill(0.5),
    }),
    createBuffer: (_: number, length: number) => {
      const data = new Float32Array(length);

      buffers.push(data);

      return { duration: length, getChannelData: () => data };
    },
    createBufferSource: () => ({
      connect: vi.fn(), start: (at: number) => starts.push(at), stop: stopped,
    }),
  };

  const player = createPlayer(context as unknown as AudioContext);

  return { context, buffers, starts, stopped, player };
};

describe('the player', () => {
  it('reads 16-bit sound, also when a sample is cut in two between pieces', () => {
    const { player, buffers } = fakeContext();

    // 0x4000 = half of full loudness, 0x8000 = the lowest value.
    player.add(base64([0x00, 0x40, 0x00]));
    player.add(base64([0x80]));

    expect(buffers.map(data => [...data])).toEqual([[0.5], [-1]]);
    expect(player.length()).toBe(2);
  });

  it('puts pieces one after another and does not count a gap as speech', () => {
    const { player, context, starts } = fakeContext();

    player.add(base64([0, 1, 0, 1]));
    player.add(base64([0, 1]));
    expect(starts[1]).toBeCloseTo(starts[0] + 2);

    context.currentTime = starts[0] + 2.5;
    expect(player.heard()).toBeCloseTo(2.5);

    // The next piece is five seconds late.
    context.currentTime = starts[0] + 8;
    expect(player.heard()).toBeCloseTo(3);
    player.add(base64([0, 1]));
    expect(starts[2]).toBeGreaterThan(context.currentTime);
    context.currentTime = starts[2] + 0.5;
    expect(player.heard()).toBeCloseTo(3.5);
  });

  it('waits for wireless headphones', () => {
    const { player, context, starts } = fakeContext();

    player.add(base64([0, 1, 0, 1]));
    context.outputLatency = 0.4;
    context.currentTime = starts[0] + 1;
    expect(player.heard()).toBeCloseTo(0.6);
  });

  it('silences everything at once', () => {
    const { player, stopped } = fakeContext();

    player.add(base64([0, 1]));
    player.add(base64([0, 1]));
    player.stop();
    expect(stopped).toHaveBeenCalledTimes(2);
  });
});

describe('spokenAt', () => {
  const words = 'He knows React. And Vue, too.'.split(' ');

  it('goes from the first word to the last', () => {
    expect(spokenAt({ words, at: 0 })).toBe(0);
    expect(spokenAt({ words, at: 0.01 })).toBe(1);
    expect(spokenAt({ words, at: 4, total: 4 })).toBe(words.length);
    expect(spokenAt({ words: [], at: 1 })).toBe(0);
  });

  it('takes a breath after a sentence', () => {
    const plain = 'He knows React And Vue too'.split(' ');

    expect(spokenAt({ words, at: 1.2 })).toBeLessThan(spokenAt({ words: plain, at: 1.2 }));
  });

  it('follows the pace of the whole recording', () => {
    expect(spokenAt({ words, at: 1, total: 8 })).toBeLessThan(spokenAt({ words, at: 1, total: 2 }));
  });
});

/** Plays volumes to the ear, `rate` a second, and says when and how it stopped listening. */
const listen = (volumeAt: (seconds: number) => number, { limit = 60, rate = 20 } = {}) => {
  const ear = createEar();

  for (let i = 1; i <= limit * rate; i += 1) {
    const state = ear(volumeAt(i / rate), i / rate);

    if (state !== 'on') {
      return { state, after: i / rate };
    }
  }

  return { state: 'on', after: limit };
};

/** Speech has gaps between syllables. */
const speech = (t: number) => (Math.floor(t * 20) % 5 === 0 ? 0.01 : 0.09);

describe('the ear', () => {
  it('ends the question after a pause, not between words', () => {
    const { state, after } = listen(t => (t < 1 || (t > 3 && t < 4) || t > 6 ? 0.004 : speech(t)));

    expect(state).toBe('done');
    expect(after).toBeGreaterThan(7.4);
    expect(after).toBeLessThan(7.9);
  });

  it('hears speech over a steady noise and its end', () => {
    const { state, after } = listen(t => (t > 1 && t < 5 ? 0.02 + speech(t) : 0.02));

    expect(state).toBe('done');
    expect(after).toBeLessThan(7);
  });

  it('goes on through a long story', () => {
    expect(listen(speech, { limit: 40 }).state).toBe('on');
  });

  it('gives up when nobody speaks, though the button clicked', () => {
    const { state, after } = listen(t => (t < 0.15 ? 0.3 : 0.003));

    expect(state).toBe('nothing');
    expect(after).toBeCloseTo(8, 0);
  });

  it('waits in a noisy room for a visitor who is still thinking', () => {
    // A microphone starts with nothing, or with a piece of a moment.
    for (const start of [0, 0.008]) {
      const noise = (t: number) => (t < 0.06 ? start : 0.025);

      expect(listen(noise).state).toBe('nothing');
      expect(listen(t => (t > 5 && t < 7 ? 0.025 + speech(t) : noise(t))).after).toBeGreaterThan(8);
    }

    expect(listen(() => 0)).toMatchObject({ state: 'nothing' });
  });

  it('keeps time on a busy page, where it gets to listen only now and then', () => {
    const { state, after } = listen(t => (t < 4 ? speech(t) : 0.004), { rate: 6 });

    expect(state).toBe('done');
    expect(after).toBeLessThan(6);
  });
});

describe('micError', () => {
  it('tells a blocked microphone from a missing one', () => {
    expect(micError(new DOMException('', 'NotAllowedError'))).toBe('mic_denied');
    expect(micError(new DOMException('', 'NotFoundError'))).toBe('mic_missing');
    // No mediaDevices at all: an old browser or an in-app one.
    expect(micError(new TypeError())).toBe('mic_missing');
  });
});

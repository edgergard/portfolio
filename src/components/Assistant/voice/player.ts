import { SAMPLE_RATE } from '@/lib/assistant/protocol';

/** A piece starts at least this long after it arrives, so that the next one can catch up. */
const LEAD = 0.12;

type Piece = {
  /** When it sounds, by the clock of the audio context. */
  at: number;
  /** Seconds of the voice before it. */
  from: number;
  length: number;
};

export type Player = {
  /** Queues a piece of 16-bit sound, base64. */
  add: (sound: string) => void;
  /** Seconds of the voice heard so far. */
  heard: () => number;
  /** Seconds of the voice queued so far. */
  length: () => number;
  /** Loudness now, 0 to 1. */
  level: () => number;
  stop: () => void;
};

/** Loudness of a moment of sound; speech fills most of 0 to 1. */
export const loudness = (analyser: AnalyserNode, samples: Float32Array, gain: number) => {
  analyser.getFloatTimeDomainData(samples);
  let sum = 0;

  for (const sample of samples) {
    sum += sample * sample;
  }

  return Math.min(1, Math.sqrt(sum / samples.length) * gain);
};

/** Plays a voice piece by piece while it is still being made. */
export const createPlayer = (context: AudioContext): Player => {
  const analyser = context.createAnalyser();
  const samples = new Float32Array(1024);
  const sources = new Set<AudioBufferSourceNode>();
  const pieces: Piece[] = [];
  /** Half of a sample, when a piece ends in the middle of one. */
  let half = '';
  let next = 0;
  let length = 0;

  analyser.fftSize = samples.length;
  analyser.connect(context.destination);

  return {
    add: sound => {
      const bytes = half + atob(sound);
      const count = bytes.length >> 1;

      half = bytes.slice(count * 2);

      if (!count) {
        return;
      }

      const buffer = context.createBuffer(1, count, SAMPLE_RATE);
      const channel = buffer.getChannelData(0);

      for (let i = 0; i < count; i++) {
        // Low byte first; the shifts bring back the sign.
        const value = (bytes.charCodeAt(i * 2 + 1) << 8 | bytes.charCodeAt(i * 2)) << 16 >> 16;

        channel[i] = value / 32768;
      }

      const source = context.createBufferSource();
      const now = context.currentTime;

      // On time it follows the last piece without a gap; late, it takes a breath first.
      next = next > now ? next : now + LEAD;
      source.buffer = buffer;
      source.connect(analyser);
      source.start(next);
      source.onended = () => sources.delete(source);
      sources.add(source);
      pieces.push({ at: next, from: length, length: buffer.duration });
      next += buffer.duration;
      length += buffer.duration;
    },
    heard: () => {
      // What the context plays now reaches the ear later, much later with wireless headphones.
      const now = context.currentTime - (context.outputLatency || 0);
      let heard = 0;

      for (const { at, from, length: size } of pieces) {
        if (at <= now) {
          heard = from + Math.min(now - at, size);
        }
      }

      return heard;
    },
    length: () => length,
    level: () => loudness(analyser, samples, 4.5),
    stop: () => {
      sources.forEach(source => source.stop());
      sources.clear();
      analyser.disconnect();
    },
  };
};

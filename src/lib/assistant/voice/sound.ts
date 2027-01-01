/** From what the voice makes to what the page plays. */

/** Half the length of the filter below, in samples. */
const REACH = 32;

/** Keeps what fits under half the rate: a sinc under a Blackman window. */
const FILTER = Float32Array.from({ length: REACH * 2 + 1 }, (_, i) => {
  const x = i - REACH;
  const wave = x === 0 ? 0.5 : Math.sin(Math.PI * x / 2) / (Math.PI * x);
  const phase = Math.PI * i / REACH;

  return wave * (0.42 - 0.5 * Math.cos(phase) + 0.08 * Math.cos(2 * phase));
});

/** Every second sample, without the hiss that dropping samples alone would add. */
export const halve = (sound: Float32Array) => {
  const half = new Float32Array(Math.floor(sound.length / 2));

  for (let i = 0; i < half.length; i += 1) {
    const from = i * 2 - REACH;
    let sum = 0;

    for (let k = 0; k < FILTER.length; k += 1) {
      sum += FILTER[k] * (sound[from + k] ?? 0);
    }

    half[i] = sum;
  }

  return half;
};

/** Below this a hundredth of a second is silence, for a voice that speaks at about 0.1. */
const SILENCE = 0.004;
/** Seconds left around the words: some sounds start and end very quietly. */
const EDGE = 0.05;

/** The words without the silence around them. */
export const trim = (sound: Float32Array, rate: number) => {
  const size = Math.round(rate / 100);
  const loud = (start: number) => {
    let sum = 0;

    for (let i = start; i < start + size; i += 1) {
      sum += (sound[i] ?? 0) ** 2;
    }

    return Math.sqrt(sum / size) > SILENCE;
  };

  let from = 0;
  let to = sound.length;

  while (from < to && !loud(from)) {
    from += size;
  }

  while (to > from && !loud(to - size)) {
    to -= size;
  }

  const edge = Math.round(EDGE * rate);

  return from < to ? sound.subarray(Math.max(0, from - edge), to + edge) : sound.subarray(0, 0);
};

/** How loud speech should be on average, and the highest it may reach. */
const LOUDNESS = 0.11;
const CEILING = 0.95;

/** What to multiply by: the voices are recorded quietly, each at its own level. */
const gainOf = (sound: Float32Array) => {
  let sum = 0;
  let peak = 0;

  for (const sample of sound) {
    sum += sample ** 2;
    peak = Math.max(peak, Math.abs(sample));
  }

  return peak ? Math.min(LOUDNESS / Math.sqrt(sum / sound.length), CEILING / peak) : 1;
};

/** 16-bit samples at an even loudness, followed by a pause of so many samples. */
export const toPcm = (sound: Float32Array, pause = 0) => {
  const pcm = new Int16Array(sound.length + pause);
  const gain = gainOf(sound);

  for (let i = 0; i < sound.length; i += 1) {
    pcm[i] = Math.round(sound[i] * gain * 32767);
  }

  return new Uint8Array(pcm.buffer);
};

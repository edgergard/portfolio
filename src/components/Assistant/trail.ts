/** How many moments of the voice the rings hold. */
export const HISTORY = 64;

/** A new moment of the voice joins the rings this often, seconds. */
const BEAT = 1 / 40;

/** The last second and a half of the voice, newest first. */
export const createTrail = () => {
  const voice = new Float32Array(HISTORY);
  let beat = 0;

  return (dt: number, level: number) => {
    beat += dt;

    while (beat > BEAT) {
      beat -= BEAT;
      voice.copyWithin(1, 0);
      voice[0] = level;
    }

    return voice;
  };
};

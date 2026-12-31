/** How many moments of the voice a picture holds. */
export const HISTORY = 64;

/** A new moment of the voice joins this often, seconds. */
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

/** The same in a shader: 0 is now, 1 the oldest moment. */
export const VOICE = `
  uniform float uVoice[${HISTORY}];

  float voice(float at) {
    float i = clamp(at, 0.0, 1.0) * float(${HISTORY - 1});
    int a = int(floor(i));
    return mix(uVoice[a], uVoice[min(a + 1, ${HISTORY - 1})], fract(i));
  }
`;

export const NOISE = `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.02; a *= 0.5; }
    return v;
  }
`;

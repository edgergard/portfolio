/** How many moments of the voice the rings hold. */
export const HISTORY = 64;

/**
 * Rings on wine: the voice of a moment ago is the ring further out. Draws only light and shade,
 * so the live wine underneath shows through. Premultiplied alpha.
 */
export const RINGS_SHADER = `#version 300 es
  precision highp float;

  uniform vec2 uSize, uCentre;
  uniform float uTime, uDpr, uStart, uReach, uStrength;
  /** The voice, newest first. */
  uniform float uVoice[${HISTORY}];
  out vec4 color;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }

  float voice(float at) {
    float i = clamp(at, 0.0, 1.0) * float(${HISTORY - 1});
    int a = int(floor(i));
    return mix(uVoice[a], uVoice[min(a + 1, ${HISTORY - 1})], fract(i));
  }

  float height(vec2 p) {
    vec2 bend = (vec2(noise(p * 0.006 + uTime * 0.10), noise(p * 0.006 + 9.0 - uTime * 0.12)) - 0.5) * 22.0;
    float r = length(p + bend) - uStart;
    float far = r / uReach;
    float fade = smoothstep(-0.02, 0.03, far) * pow(max(1.0 - far, 0.0), 1.5);
    float calm = 0.10 * sin(r * 0.085 - uTime * 2.2);
    float loud = voice(far) * (sin(r * 0.16 - uTime * 11.0) + 0.35 * sin(r * 0.31 - uTime * 17.0));
    return (calm + loud) * fade;
  }

  void main() {
    vec2 p = (gl_FragCoord.xy - uCentre) / uDpr;
    const float E = 1.5;
    float h = height(p);
    vec2 slope = vec2(height(p + vec2(E, 0.0)) - h, height(p + vec2(0.0, E)) - h) / E;
    vec3 n = normalize(vec3(-slope * 7.0, 1.0));
    float light = dot(n, normalize(vec3(-0.5, 0.75, 0.9)));
    float up = max(light - 0.706, 0.0);
    float down = max(0.706 - light, 0.0);
    float glint = pow(max(dot(n, normalize(vec3(-0.42, 0.62, 0.66))), 0.0), 42.0);
    float white = clamp(up * 1.7 + glint * 0.7, 0.0, 0.85) * uStrength;
    float dark = clamp(down * 1.5, 0.0, 0.7) * uStrength;
    vec4 c = vec4(vec3(0.10, 0.0, 0.02) * dark, dark);
    c = vec4(vec3(1.0, 0.88, 0.90) * white, white) + c * (1.0 - white);
    color = c;
  }
`;

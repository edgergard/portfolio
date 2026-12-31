import { HISTORY } from './trail';

/**
 * Thin rings around the button, like the grooves of a record: still while nobody speaks, and the
 * voice runs through them from the middle outwards (towards the middle while listening).
 * Premultiplied alpha.
 */
export const RINGS_SHADER = `#version 300 es
  precision highp float;

  /** The button's middle in canvas pixels; the rest in CSS pixels from the left and from the top. */
  uniform vec2 uSize, uCentre, uEdge;
  /** The button's radius, how far the rings go beyond it, and where the words under it start. */
  uniform float uStart, uReach, uWords;
  /** 0 to 1: rings on at all, the light page, listening, thinking. */
  uniform float uStrength, uLight, uInward, uStir;
  uniform float uTime, uDpr;
  uniform float uVoice[${HISTORY}];
  out vec4 color;

  const float GAP = 11.0;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  /** The loudness a moment ago: 0 is now, 1 the oldest moment. */
  float voice(float at) {
    float i = clamp(at, 0.0, 1.0) * float(${HISTORY - 1});
    int a = int(floor(i));
    return mix(uVoice[a], uVoice[min(a + 1, ${HISTORY - 1})], fract(i));
  }

  /** Whole waves around a ring, so that it always closes. */
  float shape(float a, float far) {
    float t = uTime;
    return 0.60 * sin(a * 3.0 + t * 1.5 - far * 3.0)
      + 0.40 * sin(a * 5.0 - t * 2.1 + far * 4.0)
      + 0.24 * sin(a * 8.0 + t * 3.3 - far * 5.0);
  }

  /** The voice without its jumps, or neighbouring rings would cross. */
  float smoothed(float at) {
    return (voice(at - 0.05) + 2.0 * voice(at - 0.025) + 3.0 * voice(at) + 2.0 * voice(at + 0.025)
      + voice(at + 0.05)) / 9.0;
  }

  void main() {
    vec2 p = (gl_FragCoord.xy - uCentre) / uDpr;
    float r = length(p);
    float a = atan(p.y, p.x);
    float out_ = max(r - uStart, 0.0);
    float far = out_ / uReach;
    float said = smoothed(mix(far, 1.0 - far, uInward) * 0.8);
    float bend = said * shape(a, far) * (3.0 + 19.0 * smoothstep(0.0, 0.30, far));
    bend += uStir * 5.0 * sin(a - uTime * 3.2 - far * 7.0) * smoothstep(0.0, 0.1, far);

    // The rings stand further apart the further out they are.
    float at = max(out_ - bend, 0.0) / GAP;
    float u = pow(at, 0.86);
    float width = max(fwidth(u), 1e-4);
    float off = abs(fract(u - 0.5) - 0.5) / width;
    float thick = 0.45 + 0.35 * said * uDpr;
    float ring = smoothstep(thick + 0.75, thick - 0.25, off);
    // Where they are closer than the screen can show they melt into a tone.
    ring = mix(ring, 0.25, smoothstep(0.35, 0.8, width));

    float fade = pow(max(1.0 - far, 0.0), 1.7) * smoothstep(0.35, 0.7, u);
    // A slow light passes over them even in silence.
    float pulse = 0.5 + 0.5 * sin(far * 9.0 - uTime * mix(1.15, -1.15, uInward));
    pulse *= pulse;
    float bright = fade * (0.50 + 0.50 * pulse + 1.15 * said);

    vec3 calm = mix(vec3(0.62, 0.09, 0.18), vec3(0.545, 0.078, 0.149), uLight);
    vec3 loud = mix(vec3(1.0, 0.62, 0.69), vec3(0.78, 0.10, 0.22), uLight);
    vec3 tone = mix(calm, loud, clamp(said * 1.25 * (1.0 - 0.5 * far), 0.0, 1.0));

    float down = (uSize.y - gl_FragCoord.y) / uDpr;
    // Behind the words they are only a hint.
    float behind = mix(1.0, 0.3, smoothstep(-36.0, 28.0, down - uWords));
    float alpha = clamp(ring * bright, 0.0, 1.0) * behind;
    // A breath of wine light behind the button.
    float halo = exp(-out_ / (uStart * 0.95)) * (0.20 + 0.34 * voice(0.02)) * smoothstep(-2.0, 2.0, r - uStart * 0.9);
    vec4 c = vec4(calm * halo, halo * mix(0.6, 0.35, uLight));
    c = vec4(tone * alpha, alpha) + c * (1.0 - alpha);
    c.rgb += (hash(gl_FragCoord.xy) - 0.5) / 255.0 * step(0.004, c.a);
    // No cut where the panel meets the text beside it (or above it on a phone).
    float soft = smoothstep(0.0, max(uEdge.x, 0.01), gl_FragCoord.x / uDpr)
      * smoothstep(0.0, max(uEdge.y, 0.01), down);
    color = clamp(c * uStrength * soft, 0.0, 1.0);
  }
`;

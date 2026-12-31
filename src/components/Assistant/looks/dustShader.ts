import { VOICE } from './trail';

/**
 * Dust around the button: a slow ring in silence, a sound wave across the panel while someone
 * speaks, a tight whirl while the assistant thinks. Every grain is worked out here from its
 * number, so there is nothing to send to the graphics card.
 */
export const DUST_VERTEX = `#version 300 es
  precision highp float;

  uniform vec2 uSize, uCentre, uEdge;
  uniform float uTime, uDpr, uStart, uReach, uStrength, uLight, uInward, uStir, uGather, uSpin;
  out vec4 vColor;
  out float vSpark;
  ${VOICE}

  /** Even random numbers for a grain, however many there are (PCG). */
  float luck(uint salt) {
    uint n = (uint(gl_VertexID) * 8u + salt) * 747796405u + 2891336453u;
    n = ((n >> ((n >> 28u) + 4u)) ^ n) * 277803737u;
    return float((n >> 22u) ^ n) / 4294967295.0;
  }

  void main() {
    float a = luck(0u), b = luck(1u), c = luck(2u), d = luck(3u), e = luck(4u), f = luck(5u);
    vec2 area = uSize / uDpr;
    vec2 middle = uCentre / uDpr;
    bool drifter = d > 0.955;

    // In silence: a tilted ring, most of it in a thin bright band.
    float angle = a * 6.28318 + uSpin * (0.7 + 0.5 * b);
    float band = b < 0.52 ? 1.92 + 0.13 * c : b < 0.86 ? 2.14 + 0.52 * c * c : 1.62 + 0.26 * c;
    float radius = uStart * mix(band, 1.30 + 0.34 * c, uStir);
    vec3 ring = vec3(cos(angle) * radius, sin(angle) * radius, (e + f - 1.0) * uStart * 0.10);
    ring.z += sin(angle * 3.0 + uTime * 0.6 + b * 2.0) * uStart * 0.05;
    float LEAN = mix(1.02, 0.35, uStir);
    const float ROLL = 0.30;
    vec3 leant = vec3(ring.x, ring.y * cos(LEAN) - ring.z * sin(LEAN), ring.y * sin(LEAN) + ring.z * cos(LEAN));
    vec2 calm = vec2(
      leant.x * cos(ROLL) - leant.y * sin(ROLL), leant.x * sin(ROLL) + leant.y * cos(ROLL)
    );
    float depth = leant.z / (uStart * 2.0);

    // While someone speaks: strands of one wave, newest in the middle.
    float half_ = max(middle.x, area.x - middle.x) + 24.0;
    float x = (a * 2.0 - 1.0) * half_;
    float far = abs(x) / half_;
    float said = voice(mix(far, 1.0 - far, uInward) * 0.9);
    float strand = floor(b * 6.0);
    float swing = sin(x * (0.018 + 0.003 * strand) - sign(x) * uTime * 6.0 * mix(1.0, -1.0, uInward) + strand * 0.75);
    float tall = said * (118.0 - 15.0 * strand) * clamp(half_ / 340.0, 0.62, 1.0) * (1.0 - 0.45 * far) * smoothstep(-0.05, 0.2, far);
    // The strand is a thread with fluff around it: most grains are close to it.
    float fluff = (e - 0.5) * 2.0;
    float loose = fluff * fluff * fluff * (5.0 + 34.0 * said) + (f - 0.5) * 1.6;
    vec2 wave = vec2(x, swing * tall + loose + sin(x * 0.011 + uTime * 0.7 + strand * 0.8) * 7.0);

    // Each grain sets off at its own moment and takes a bend on the way.
    float go = smoothstep(0.0, 1.0, clamp(uGather * 1.6 - c * 0.6, 0.0, 1.0));
    vec2 at = mix(calm, wave, go);
    float turn = go * (1.0 - go) * 4.0;
    at += vec2(-(wave.y - calm.y), wave.x - calm.x) * turn * 0.10 * (b - 0.35);

    float light;

    if (drifter) {
      // A few float all over the panel.
      vec2 place = vec2(a, b) * area - middle;
      at = place + 16.0 * vec2(sin(uTime * 0.21 + c * 9.0), cos(uTime * 0.17 + b * 9.0));
      light = 0.20 + 0.22 * c;
    } else {
      light = mix(0.36 + 0.64 * smoothstep(-0.7, 0.8, depth), 0.55 + 0.45 * (1.0 - far) + 0.4 * said, go);
      light *= mix(1.0, 1.0 - 0.75 * far * far, go);
    }

    float facet = sin(uTime * (0.7 + c * 1.6) + b * 40.0 + at.x * 0.02);
    float glint = pow(max(facet, 0.0), 24.0) * (drifter ? 0.5 : 1.0);
    vec3 pale = mix(vec3(0.96, 0.93, 0.94), vec3(0.24, 0.05, 0.09), uLight);
    vec3 grey = mix(vec3(0.72, 0.68, 0.70), vec3(0.42, 0.24, 0.28), uLight);
    vec3 ruby = mix(vec3(0.86, 0.15, 0.27), vec3(0.72, 0.10, 0.20), uLight);
    vec3 wine = mix(vec3(0.62, 0.09, 0.18), vec3(0.545, 0.078, 0.149), uLight);
    vec3 tone = c < 0.30 ? pale : c < 0.46 ? grey : c < 0.80 ? ruby : wine;

    tone = mix(tone, mix(vec3(1.0, 0.72, 0.78), vec3(0.86, 0.15, 0.27), uLight), glint * 0.8);

    float grain = 0.75 + 1.5 * pow(luck(6u), 7.0) + 1.5 * glint;
    float alpha = clamp(light * (0.62 + 0.6 * glint), 0.0, 1.0) * uStrength;

    // No cut where the panel meets the text beside it (or above it on a phone).
    vec2 edge = vec2(middle.x + at.x, area.y - middle.y - at.y);
    alpha *= smoothstep(0.0, max(uEdge.x, 0.01), edge.x) * smoothstep(0.0, max(uEdge.y, 0.01), edge.y);

    vSpark = glint;
    vColor = vec4(tone, alpha);
    gl_PointSize = max(grain * uDpr * 1.9, 1.6);
    gl_Position = vec4((middle + at) / area * 2.0 - 1.0, 0.0, 1.0);
  }
`;

export const DUST_FRAGMENT = `#version 300 es
  precision mediump float;

  in vec4 vColor;
  in float vSpark;
  out vec4 color;

  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float dot_ = 1.0 - smoothstep(0.35, 1.0, d);
    float star = pow(max(1.0 - d, 0.0), 2.0) + 1.0 - smoothstep(0.08, 0.4, d);
    float alpha = vColor.a * min(mix(dot_, star, vSpark), 1.0);

    color = vec4(vColor.rgb * alpha, alpha * (1.0 - 0.5 * vSpark));
  }
`;

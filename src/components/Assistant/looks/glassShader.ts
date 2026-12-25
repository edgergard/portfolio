/**
 * A glass ball half full of wine, seen slightly from above. The voice makes waves on the wine,
 * thinking swirls it, and a flight across the page tilts it. Premultiplied alpha.
 */
export const GLASS_SHADER = `#version 300 es
  precision highp float;

  uniform vec2 uSize;
  uniform float uTime, uLevel, uFill;
  /** 1 on the first screen; 0 in the corner, where small waves would read as noise. */
  uniform float uDetail;
  /** Slope of the wine: across the ball, and towards the viewer. */
  uniform vec2 uTilt;
  uniform vec3 uDeep, uWine, uBright;
  out vec4 color;

  const float R = 0.985;
  const vec3 LIGHT = normalize(vec3(-0.55, 0.75, 0.55));

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  float fbm(vec2 p) { return 0.55 * noise(p) + 0.3 * noise(p * 2.1 + 3.1) + 0.15 * noise(p * 4.3 + 7.7); }

  /** Height of the wine over its still surface at a point of it. */
  float wave(vec2 at) {
    float r = length(at);
    float rings = sin(r * 13.0 - uTime * 9.0) * (0.25 + 0.75 * smoothstep(1.0, 0.1, r));
    float chop = sin(at.x * 7.0 + uTime * 5.2) * 0.6 + sin(at.x * 12.0 - at.y * 5.0 - uTime * 7.4) * 0.4;
    float calm = sin(at.x * 3.0 + uTime * 1.3) * 0.010 + sin(at.y * 4.0 - uTime * 1.1) * 0.006;
    float swell = sin(at.x * 3.4 + uTime * 7.0) * 0.13;
    return calm + uLevel * mix(swell, rings * 0.055 + chop * 0.075, uDetail) + dot(at, uTilt);
  }

  void over(inout vec4 base, vec3 rgb, float a) {
    base = vec4(rgb * a, a) + base * (1.0 - a);
  }

  void main() {
    vec2 uv = (gl_FragCoord.xy * 2.0 - uSize) / min(uSize.x, uSize.y);
    float px = 2.0 / min(uSize.x, uSize.y);
    float d = length(uv);
    vec2 s = uv / R;
    float q = min(dot(s, s), 1.0);
    vec3 n = vec3(s, sqrt(1.0 - q));
    float edge = 1.0 - n.z;
    float inside = smoothstep(R + px, R - px, d);

    vec4 c = vec4(0.0);

    // Empty glass: a breath of light that thickens to the edge.
    over(c, vec3(1.0, 0.93, 0.94), 0.05 + 0.16 * pow(edge, 1.6));
    over(c, vec3(0.05, 0.0, 0.01), 0.30 * smoothstep(0.55, 1.0, q) * smoothstep(1.0, 0.86, q));

    // The still surface is a disc at height uFill, squashed by the view from above.
    float inner = R * 0.93;
    float disc = sqrt(max(inner * inner - uFill * uFill, 0.0001));
    float x = clamp(uv.x / disc, -1.0, 1.0);
    float half_ = sqrt(max(1.0 - x * x, 0.0));
    float squash = mix(0.17, 0.27, uDetail);
    float front = uFill - half_ * disc * squash + wave(vec2(x, -half_)) * disc;
    float back = uFill + half_ * disc * squash + wave(vec2(x, half_)) * disc;
    float bowl = smoothstep(inner + px * 1.5, inner - px * 1.5, d);
    float soft = px * 1.6;

    // The wine through the glass: bright where it is thin, by the walls, and dark in the middle.
    float body = bowl * smoothstep(front + soft, front - soft, uv.y);
    float depth = clamp((front - uv.y) / 1.3, 0.0, 1.0);
    vec2 flow = uv * 1.7 + vec2(uTime * 0.10, -uTime * 0.07);
    flow += 0.9 * vec2(fbm(flow + uTime * 0.12), fbm(flow + 5.2 - uTime * 0.1));
    float swirl = fbm(flow);
    vec3 wine = mix(uWine, uDeep, smoothstep(0.0, 0.85, depth) * 0.9);
    wine = mix(wine, uBright, smoothstep(0.5, 0.86, swirl) * 0.62);
    wine = mix(wine, uBright, smoothstep(0.62, 1.0, q) * 0.55);
    wine += uBright * 0.35 * smoothstep(0.35, 0.0, length(uv - vec2(0.26, -0.62)));
    over(c, wine, body * 0.97);

    // The surface: lighter wine with the light broken by the waves.
    float top = bowl * smoothstep(front - soft, front + soft, uv.y) * smoothstep(back + soft, back - soft, uv.y);
    vec2 at = vec2(uv.x / disc, (uv.y - uFill) / (disc * squash));
    float e = 0.03;
    vec2 slope = vec2(wave(at + vec2(e, 0)) - wave(at - vec2(e, 0)), wave(at + vec2(0, e)) - wave(at - vec2(0, e))) / (2.0 * e);
    vec3 up = normalize(vec3(-slope.x * 1.6, 1.0, -slope.y * 1.6));
    float shine = pow(max(dot(up, normalize(LIGHT + vec3(0.0, 0.2, 0.9))), 0.0), 26.0);
    vec3 sheet = mix(uWine, uBright, 0.55 + 0.45 * at.y * 0.6 + slope.x * 0.6);
    over(c, sheet, top * 0.94);
    over(c, vec3(1.0, 0.86, 0.88), top * clamp(shine * 0.55 + max(slope.x, 0.0) * 0.5, 0.0, 0.8));

    // Meniscus: a thin bright line where the wine meets the front wall.
    float line = smoothstep(px * 2.4, 0.0, abs(uv.y - front)) * bowl;
    over(c, vec3(1.0, 0.72, 0.77), line * 0.75);

    // The glass itself: the lit rim, its answer below, and the reflections of a window.
    float rim = smoothstep(0.80, 1.0, q);
    float lit = max(dot(normalize(vec3(n.xy, 0.001)), normalize(vec3(LIGHT.xy, 0.0))), 0.0);
    float back_ = max(dot(normalize(vec3(n.xy, 0.001)), -normalize(vec3(LIGHT.xy, 0.0))), 0.0);
    over(c, vec3(1.0), rim * (0.10 + 0.72 * pow(lit, 2.2) + 0.42 * pow(back_, 4.0)));
    float hair = smoothstep(R - px * 3.4, R - px * 1.2, d);
    over(c, vec3(1.0), hair * (0.30 + 0.5 * lit));

    // The window follows the wall of the ball: an arc, brightest at its middle.
    float bend = atan(uv.y, -uv.x) - 0.86;
    float window = smoothstep(0.052, 0.020, abs(d - 0.735)) * smoothstep(0.46, 0.10, abs(bend));
    over(c, vec3(1.0), window * 0.60);
    float answer = smoothstep(0.030, 0.008, abs(d - 0.80)) * smoothstep(0.34, 0.05, abs(atan(-uv.y, uv.x) - 0.80));
    over(c, vec3(1.0, 0.85, 0.88), answer * 0.34);

    color = c * inside;
  }
`;

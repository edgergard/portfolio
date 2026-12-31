import { NOISE, VOICE } from './trail';

/**
 * A glass ball with wine in it, seen a little from above. The ray goes through the glass, finds
 * the surface of the wine or its side, and the wine itself is the site's Wine shader in the round.
 * Premultiplied alpha: the empty part of the ball lets the page through.
 */
export const ORB_SHADER = `#version 300 es
  precision highp float;

  uniform vec2 uSize, uTilt;
  /** Canvas width in balls; how much the wine is swirled, 0 to 1; 1 on the light page. */
  uniform float uRoom, uTime, uSpin, uStir, uLight, uGlow;
  out vec4 color;
  ${NOISE}
  ${VOICE}

  const vec3 DEEP = vec3(0.098, 0.006, 0.022);
  const vec3 WINE = vec3(0.420, 0.040, 0.095);
  const vec3 RUBY = vec3(0.745, 0.098, 0.200);
  const vec3 BLUSH = vec3(1.000, 0.560, 0.640);
  const vec3 LAMP = normalize(vec3(-0.55, 0.78, 0.42));
  const float INNER = 0.955;
  const float LEVEL = 0.36;
  const float PITCH = 0.21;

  vec3 world(vec3 v) {
    float c = cos(PITCH), s = sin(PITCH);
    return vec3(v.x, v.y * c + v.z * s, -v.y * s + v.z * c);
  }

  /** The surface of the wine: it sways, the voice makes rings on it, a swirl digs a hollow. */
  float surface(vec2 q) {
    float r = length(q);
    float calm = 0.010 * sin(q.x * 5.0 + uTime * 1.3) + 0.008 * sin(q.y * 6.0 - uTime * 1.1);
    float rings = voice(r * 0.7) * 0.10 * cos(r * 15.0 - uTime * 14.0) * (1.0 - 0.45 * r);
    float chop = voice(r * 0.4) * 0.05 * sin(q.x * 8.0 + uTime * 6.0) * sin(q.y * 7.0 - uTime * 5.0);
    float hollow = uStir * (0.16 * r * r - 0.30 * exp(-r * r * 4.5));
    return LEVEL + dot(uTilt, q) + calm + rings + chop + hollow;
  }

  vec3 surfaceNormal(vec2 q) {
    const float E = 0.012;
    float h = surface(q);
    return normalize(vec3(h - surface(q + vec2(E, 0.0)), E, h - surface(q + vec2(0.0, E))));
  }

  /** What the glass and the wine mirror: a soft window over the left shoulder, a dim room. */
  vec3 studio(vec3 d) {
    float window = smoothstep(0.80, 0.97, dot(d, normalize(vec3(-0.45, 0.80, -0.38))));
    float back = smoothstep(0.1, 1.0, d.y) * 0.16;
    return mix(vec3(0.10, 0.045, 0.055), vec3(0.80, 0.62, 0.64), uLight) * (0.4 + back * 3.0)
      + vec3(1.0, 0.93, 0.94) * window * 0.9;
  }

  /** The marbling of the site's wine at a place inside the ball. */
  vec3 marbled(vec3 m, float deep) {
    float a = uSpin * (1.6 - length(m.xz)) + 0.10 * uTime;
    mat2 turn = mat2(cos(a), -sin(a), sin(a), cos(a));
    vec2 p = vec2((turn * m.xz).x * 0.9 + m.x * 0.7, m.y * 1.15 + (turn * m.xz).y * 0.5) * 1.35 + 4.0;
    float t = uTime * 0.26;
    vec2 q = vec2(fbm(p + t * 0.6), fbm(p + vec2(5.2, 1.3) - t * 0.5));
    vec2 r = vec2(fbm(p + 3.0 * q + vec2(1.7, 9.2) + t * 0.4), fbm(p + 3.0 * q + vec2(8.3, 2.8) - t * 0.35));
    vec3 c = mix(DEEP, WINE, smoothstep(0.28, 0.72, r.x));
    c = mix(c, RUBY, smoothstep(0.46, 0.86, r.y + 0.25 * q.y) * 0.85);
    return c * (1.0 - 0.30 * deep);
  }

  void main() {
    float unit = 0.5 * uSize.x / uRoom;
    vec2 p = (gl_FragCoord.xy - 0.5 * uSize) / unit;
    float px = 1.0 / unit;
    float d = length(p);
    float loud = voice(0.02);
    vec4 c = vec4(0.0);

    // Light that went through the wine lies under the ball.
    vec2 under = (p - vec2(0.10, -1.13)) / vec2(0.62, 0.105);
    float pool = exp(-dot(under, under));
    vec2 wide = (p - vec2(0.06, -1.12)) / vec2(0.86, 0.26);
    pool = pool * 0.62 + exp(-dot(wide, wide)) * 0.24;
    pool *= smoothstep(uRoom, uRoom * 0.72, max(abs(p.x), abs(p.y)));
    pool *= (0.72 + 0.42 * loud) * uGlow;
    c.rgb = mix(RUBY, vec3(0.72, 0.09, 0.20), uLight) * pool;
    c.a = pool * mix(0.5, 1.0, uLight);

    float cover = smoothstep(1.0 + px, 1.0 - px, d);

    if (cover > 0.0) {
      vec2 inside = p * min(1.0, 0.9995 / max(d, 1e-4));
      float z = sqrt(max(1.0 - dot(inside, inside), 0.0));
      vec3 n = vec3(inside, z);
      vec3 from = world(n);
      vec3 ray = world(refract(vec3(0.0, 0.0, -1.0), n, 0.90));
      vec4 ball = vec4(0.0);

      float b = dot(from, ray);
      float hit = b * b - (1.0 - INNER * INNER);

      if (hit > 0.0) {
        float near = -b - sqrt(hit), far = -b + sqrt(hit);
        vec3 at = from + ray * near;
        bool top = false, wine = at.y < surface(at.xz);

        // How much of the pixel the wine covers: its far edge against the glass is a soft line.
        float whole = 1.0;

        if (!wine) {
          vec3 back = from + ray * far;
          float over = surface(back.xz) - back.y;

          whole = smoothstep(0.0, 0.022, over);
          wine = top = over > 0.0;

          if (top) {
            const int STEPS = 20;
            float step = (far - near) / float(STEPS), lo = near, hi = far;

            for (int i = 1; i < STEPS; i++) {
              at = from + ray * (near + step * float(i));
              if (at.y < surface(at.xz)) { hi = near + step * float(i); break; }
              lo = near + step * float(i);
            }

            for (int i = 0; i < 5; i++) {
              float mid = 0.5 * (lo + hi);
              at = from + ray * mid;
              if (at.y < surface(at.xz)) hi = mid; else lo = mid;
            }
            near = hi;
            at = from + ray * near;
          }
        }

        if (wine) {
          float path = max(far - near, 0.0);
          vec3 mid = at + ray * min(path, 1.1) * 0.42;
          vec3 body = marbled(mid, smoothstep(0.2, 1.6, path));
          // Thin wine is clear and red, deep wine nearly black.
          body = mix(RUBY * 0.92, body, smoothstep(0.0, 0.62, path));
          // The ball is a lens: the lamp's light gathers on the far side.
          vec3 exit = normalize(from + ray * far);
          float lobe = pow(max(dot(exit, -LAMP), 0.0), 5.0);
          float core = pow(max(dot(exit, -LAMP), 0.0), 26.0);
          body += (RUBY * 0.85 * lobe + BLUSH * 0.42 * core) * (0.80 + 0.35 * loud);
          body *= 0.62 + 0.5 * smoothstep(0.0, 0.75, z);

          if (top) {
            vec3 up = surfaceNormal(at.xz);
            float facing = max(dot(up, -ray), 0.0);
            float mirror = 0.05 + 0.95 * pow(1.0 - facing, 4.0);
            vec3 glance = reflect(ray, up);
            float slope = clamp(dot(up.xz, normalize(vec2(-0.7, -0.6))) * 2.2, -0.6, 1.0);
            // The surface is darker towards the viewer and mirrors the room at the far edge.
            float across = clamp(0.5 - 0.55 * at.z, 0.0, 1.0);
            vec3 skin = mix(WINE * 0.62, RUBY * 0.98, clamp(0.25 + 0.45 * across + 0.6 * slope, 0.0, 1.0));
            body = mix(skin, studio(glance), mirror * 0.55);
            float shine = pow(max(dot(glance, LAMP), 0.0), 40.0);
            body += vec3(1.0, 0.86, 0.88) * shine * 0.8;
            // Wine climbs the glass a little: a thin bright line around the surface.
            float wall = sqrt(max(INNER * INNER - at.y * at.y, 0.0)) - length(at.xz);
            body = mix(body, BLUSH, smoothstep(0.045, 0.0, wall) * 0.55);
          } else {
            float line = surface(at.xz) - at.y;
            body = mix(body, BLUSH, smoothstep(0.035, 0.0, line) * 0.42);
          }

          ball = vec4(body, 1.0) * whole;
        }

        // Empty glass: a breath of the room.
        float veil = (0.045 + 0.06 * smoothstep(0.4, 1.0, p.y)) * (1.0 - ball.a);
        ball += vec4(mix(vec3(1.0, 0.92, 0.94), vec3(1.0), uLight) * veil, veil);
      }

      // The glass itself: its edge, brighter where the lamp is and across from it.
      float edge = pow(1.0 - z, 2.6);
      float side = dot(p / max(d, 1e-4), normalize(vec2(-0.58, 0.81)));
      float lit = 0.22 + 0.78 * side * side * (side > 0.0 ? 1.0 : 0.62);
      float rim = edge * 0.52 * lit;
      float line = smoothstep(1.0 - 3.2 * px, 1.0 - 1.2 * px, d) * (0.25 + 0.6 * lit);
      float gleam = clamp(rim + line * 0.75, 0.0, 1.0);
      vec3 tint = mix(vec3(1.0, 0.90, 0.92), vec3(0.62, 0.30, 0.36), uLight * (1.0 - lit));
      ball = vec4(tint * gleam, gleam) + ball * (1.0 - gleam);

      // The window mirrored in the front of the glass, and once more, small, in its back.
      float angle = atan(p.y, p.x);
      float big = smoothstep(0.66, 0.74, d) * smoothstep(0.90, 0.85, d)
        * smoothstep(1.82, 1.98, angle) * smoothstep(2.78, 2.58, angle);
      float small = smoothstep(0.80, 0.84, d) * smoothstep(0.92, 0.89, d)
        * smoothstep(-1.20, -1.02, angle) * smoothstep(-0.40, -0.60, angle);
      float glass = big * 0.58 + small * 0.26;
      ball = vec4(vec3(1.0, 0.96, 0.97) * glass, glass) + ball * (1.0 - glass);

      c = ball * cover + c * (1.0 - cover * ball.a);
    }

    // A grain finer than a colour step keeps the dark gradients from banding.
    c.rgb += (hash(gl_FragCoord.xy) - 0.5) / 255.0 * step(0.004, c.a);
    color = clamp(c, 0.0, 1.0);
  }
`;

import { Color, Matrix3, Vector3, Vector4, type IUniform, type Texture } from 'three';

/** The big drop comes first, the droplets after it. */
export const BALLS = 7;
export const RINGS = 3;
export const RIPPLES = 3;
export const CORES = 2;
/** Shapes the big drop tries on: a cube, a cone, a cylinder. */
export const FORMS = 3;
/** Radius of a drop that is not there: far enough below zero not to pull at the others. */
export const GONE = -0.34;

const list = <T>(length: number, make: () => T) => Array.from({ length }, make);

export const createDropUniforms = () => ({
  /** What is drawn on screen so far: the glass bends it. */
  uScene: { value: null as Texture | null },
  /** The window behind the clear canvas, as the glass sees it. */
  uWine: { value: new Color() },
  uTime: { value: 0 },
  uFade: { value: 1 },
  /** How far apart two drops already pull towards each other. */
  uMelt: { value: 0.17 },
  uWobble: { value: 0 },
  uGlow: { value: 0 },
  /** Middle and radius; a drop with a radius below zero is not there. */
  uBall: { value: list(BALLS, () => new Vector4(0, 0, 0, GONE)) },
  /** Where a drop's tail ends, from its middle; and the light the drop carries. */
  uTail: { value: list(BALLS, () => new Vector4()) },
  /** Stretch of the big drop along x, y and z. */
  uJelly: { value: new Vector3(1, 1, 1) },
  /** Which shape the big drop tries on, how much of it shows, and how it is turned. */
  uForm: { value: 0 },
  uFormed: { value: 0 },
  uTurn: { value: new Matrix3() },
  /** Which way the big drop bulges, and how much. */
  uPull: { value: new Vector4(0, 0, 1, 0) },
  /** Where on the big drop a ripple began, and its age. */
  uRipple: { value: list(RIPPLES, () => new Vector4(0, 0, 1, 9)) },
  uForce: { value: list(RIPPLES, () => 0) },
  /** Splashes: middle and radius; axis and strength. */
  uRing: { value: list(RINGS, () => new Vector4()) },
  uAxis: { value: list(RINGS, () => new Vector4(0, 0, 1, 0)) },
  /** Lights inside the big drop: place and strength. */
  uCore: { value: list(CORES, () => new Vector4()) },
  /** The last highlight: place and strength. */
  uWink: { value: new Vector4() },
} satisfies Record<string, IUniform>);

export type DropUniforms = ReturnType<typeof createDropUniforms>;

export const dropVertex = /* glsl */ `
  varying vec3 vAt;
  varying vec3 vEye;

  void main() {
    vAt = position;
    vEye = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * One liquid made of many drops: a ray march through smoothly joined distances. Light enters the
 * glass at the front and leaves it at the back, and what it would see there is read from the
 * picture on screen, so the drops bend the real model. The result is already
 * what the screen shows, so no tone mapping. Depth is the glass's own: droplets pass behind parts.
 */
export const dropFragment = /* glsl */ `
  #define BALLS ${BALLS}
  #define RIPPLES ${RIPPLES}
  #define CORES ${CORES}
  #define STEPS 36
  #define INNER 14
  #define FAR 9.0
  #define SEEN ${(GONE + 0.02).toFixed(2)}

  uniform mat4 modelViewMatrix, projectionMatrix;
  uniform sampler2D uScene;
  uniform vec3 uWine;
  uniform float uTime, uFade, uMelt, uWobble, uGlow, uFormed;
  uniform int uForm;
  uniform mat3 uTurn;
  uniform vec4 uBall[BALLS];
  uniform vec4 uTail[BALLS];
  uniform vec3 uJelly;
  uniform vec4 uPull;
  uniform vec4 uRipple[RIPPLES];
  uniform float uForce[RIPPLES];
  uniform vec4 uCore[CORES];
  uniform vec4 uWink;
  varying vec3 vAt;
  varying vec3 vEye;

  const vec3 BURGUNDY = vec3(0.258, 0.007, 0.019);
  const vec3 CRIMSON = vec3(0.631, 0.015, 0.05);
  const vec3 LIGHT = vec3(1.0, 0.275, 0.361);

  float melt(float a, float b) {
    float h = max(uMelt - abs(a - b), 0.0) / uMelt;

    return min(a, b) - h * h * uMelt * 0.25;
  }

  /** The solids models are made of, as round as water would make them; r: size. */
  float solid(vec3 p, float r) {
    if (uForm == 0) {
      vec3 b = abs(p) - r * 0.5;

      return length(max(b, 0.0)) + min(max(b.x, max(b.y, b.z)), 0.0) - r * 0.3;
    }

    vec2 q = vec2(length(p.xz), p.y);

    if (uForm == 1) {
      // Two balls and the straight side between them.
      q.y += r * 0.39;
      float along = dot(q, vec2(-0.5088, 0.8609));

      return along < 0.0 ? length(q) - r * 0.8
        : along > r * 0.9814 ? length(q - vec2(0.0, r * 1.14)) - r * 0.22
        : dot(q, vec2(0.8609, 0.5088)) - r * 0.8;
    }

    q = vec2(q.x - r * 0.54, abs(q.y) - r * 0.6);

    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r * 0.28;
  }

  /** The big drop: stretched, never quite round, and bulging towards the pointer. */
  float body(vec3 p, bool fine) {
    vec3 q = (p - uBall[0].xyz) / uJelly;
    float len = max(length(q), 1e-4);
    vec3 n = q / len;
    vec3 a = n * 2.1 + vec3(0.0, uTime * 0.55, uTime * 0.41);
    float wave = dot(sin(a + 1.6 * sin(a.yzx * 1.2 + uTime * 0.37)), vec3(0.3333));
    float toward = max(dot(n, uPull.xyz), 0.0);
    float r = uBall[0].w * (1.0 + uWobble * wave) + uPull.w * toward * toward * toward;

    if (fine) {
      for (int i = 0; i < RIPPLES; i++) {
        if (uForce[i] > 0.0) {
          float behind = length(n - uRipple[i].xyz) - uRipple[i].w * 1.15;

          r += uForce[i] * sin(behind * 21.0) * exp(-behind * behind * 14.0);
        }
      }
    }

    float d = len - r;

    if (uFormed > 0.0) {
      // Waves and bulges run over a shape as they do over the drop.
      d = mix(d, solid(uTurn * q, uBall[0].w) - (r - uBall[0].w) * 0.7, uFormed);
    }

    return d * min(uJelly.x, min(uJelly.y, uJelly.z)) * 0.86;
  }

  float field(vec3 p, bool fine) {
    float d = uBall[0].w > SEEN ? body(p, fine) : FAR;

    for (int i = 1; i < BALLS; i++) {
      if (uBall[i].w > SEEN) {
        vec3 q = p - uBall[i].xyz;
        float len = length(uTail[i].xyz) + 1e-4;
        float behind = max(dot(q, uTail[i].xyz) / len, 0.0);

        // Round in front and drawn out behind, like any drop on the move.
        q -= uTail[i].xyz * behind / (max(uBall[i].w, 0.02) + len);
        d = melt(d, length(q) - uBall[i].w);
      }
    }

    return d;
  }

  /** Which way the surface looks. A loop with a start unknown to the compiler: one copy of the
      field to compile, not four. */
  vec3 slope(vec3 p, bool fine) {
    vec3 sum = vec3(0.0);

    for (int i = min(0, int(uFade)); i < 4; i++) {
      vec3 e = vec3((i + 3) / 2 % 2, i / 2 % 2, i % 2) * 2.0 - 1.0;

      sum += e * field(p + e * 0.0035, fine);
    }

    return normalize(sum);
  }

  /** The stretch of the ray where there can be any glass. */
  vec2 bounds(vec3 from, vec3 ray) {
    vec2 span = vec2(FAR * 9.0, -1.0);
    float spare = uMelt * 0.5 + 0.02;

    for (int i = 0; i < BALLS; i++) {
      vec4 ball = uBall[i];
      float r = ball.w;

      if (i == 0) {
        r *= max(uJelly.x, max(uJelly.y, uJelly.z)) * (1.0 + uWobble + 0.28 * uFormed);
        r += abs(uPull.w);
      } else {
        r += length(uTail[i].xyz);
      }

      if (r > -0.01) {
        vec3 to = ball.xyz - from;
        float b = dot(to, ray);
        float h = (r + spare) * (r + spare) - dot(to, to) + b * b;

        if (h > 0.0) {
          h = sqrt(h);
          span = vec2(min(span.x, b - h), max(span.y, b + h));
        }
      }
    }

    return span;
  }

  /** The picture where a ray would meet it; soft: how many pixels to blend, against shimmer. */
  vec3 onScreen(vec3 p, vec3 ray, float soft) {
    float t = (-1.5 - p.z) / min(ray.z, -0.22);
    vec4 clip = projectionMatrix * modelViewMatrix * vec4(p + ray * t, 1.0);
    vec2 at = clip.xy / clip.w * 0.5 + 0.5;
    vec2 off = soft / vec2(textureSize(uScene, 0));
    vec3 sum = vec3(0.0);

    for (int i = 0; i < 4; i++) {
      vec2 way = i < 2 ? vec2(1.0, 0.4) : vec2(-0.4, 1.0);
      vec4 seen = textureLod(uScene, at + off * way * (i % 2 == 0 ? 1.0 : -1.0), 0.0);

      sum += pow(seen.rgb, vec3(2.2)) + uWine * (1.0 - seen.a);
    }

    return sum * 0.25;
  }

  float panel(vec3 ray, vec3 to, vec3 side, vec2 size, float corner, float soft) {
    float front = dot(ray, to);
    vec2 q = abs(vec2(dot(ray, side), dot(ray, cross(to, side))) / max(front, 1e-3))
      - size + corner;
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - corner;

    return front > 0.0 ? 1.0 - smoothstep(-soft, soft, d) : 0.0;
  }

  /** The photo studio around the glass: a window, a thin strip of light and a dim ceiling. */
  vec3 studio(vec3 ray, float soft) {
    float up = clamp(ray.y * 0.5 + 0.5, 0.0, 1.0);
    vec3 color = mix(BURGUNDY * 0.3, vec3(0.5, 0.4, 0.42), up * up * up);

    color += (13.0 + 9.0 * ray.x) * 1.6 * panel(
      ray, normalize(vec3(-0.66, 0.78, 0.2)), normalize(vec3(0.76, 0.64, 0.0)),
      vec2(0.62, 0.2), 0.16, soft
    );
    color += LIGHT * 6.0 * panel(
      ray, normalize(vec3(0.92, -0.1, 0.18)), vec3(0.0, 0.0, 1.0),
      vec2(0.13, 0.75), 0.12, soft * 2.0
    );

    return color;
  }

  /** Threads of light that slowly fold inside the liquid; x: threads, y: the haze around them. */
  vec2 silk(vec3 p) {
    vec3 q = p * 2.6 + vec3(0.0, uTime * 0.09, 0.0);

    q += 0.75 * sin(q.yzx * 1.3 + vec3(0.0, 1.7, 3.1) + uTime * 0.21);
    q += 0.45 * sin(q.zxy * 2.1 + vec3(2.3, 0.0, 1.1) - uTime * 0.17);
    float f = sin(q.x * 1.9) + sin(q.y * 1.7 + q.z * 0.8);

    return exp(-f * f * vec2(46.0, 1.8));
  }

  /** Bends light on its way out; past the critical angle it slides along the surface. */
  vec3 leave(vec3 ray, vec3 n, float eta) {
    float c = dot(n, ray);
    float k = max(1.0 - eta * eta * (1.0 - c * c), 0.0);

    return normalize(eta * ray - (eta * c + sqrt(k)) * n);
  }

  vec3 glass(vec3 p, vec3 ray, float pixel) {
    vec3 n = slope(p, true);
    float facing = clamp(-dot(n, ray), 0.0, 1.0);
    vec3 in1 = refract(ray, n, 1.0 / 1.3);
    float path = 0.02;

    for (int i = 0; i < INNER; i++) {
      float d = -field(p + in1 * path, false);

      if (d < 0.002) {
        break;
      }

      path += d;
    }

    vec3 back = p + in1 * path;
    vec3 m = -slope(back, false);
    float edge = 1.0 - facing;
    // A thread of glass a few pixels thick would squeeze the whole room into them, and flicker:
    // it is drawn as plain lines of light.
    float thick = smoothstep(2.0, 26.0, path / pixel);
    float soft = 0.6 + 7.0 * edge * edge * thick;
    vec3 color = onScreen(back, mix(ray, leave(in1, m, 1.3), thick), soft);

    vec3 plain = color;

    // Red leaves at an angle of its own, as in real glass; it only adds, so no fringe turns cyan.
    color.r = max(color.r, onScreen(back, mix(ray, leave(in1, m, 1.26), thick), soft).r);
    // Clear in the middle, darker where the glass turns away: this line gives it its body.
    color *= exp(-path * vec3(0.2, 0.9, 0.8))
      * (1.0 - vec3(0.45, 0.7, 0.66) * thick
        * smoothstep(0.25, 0.8, edge) * (1.0 - smoothstep(0.8, 1.05, edge)));

    // The thoughts: light in the middle of the big drop, seen through its bent surface.
    for (int i = 0; i < CORES; i++) {
      vec3 to = uCore[i].xyz - p;
      float along = clamp(dot(to, in1), 0.0, path);
      vec3 near = p + in1 * along;
      vec3 off = near - uCore[i].xyz;
      float close = uCore[i].w * exp(-dot(off, off) * 16.0);
      vec2 thread = silk(near - uBall[0].xyz + float(i) * 0.7);

      color += close * (CRIMSON * (0.22 + 0.4 * thread.y)
        + mix(CRIMSON * 1.3, LIGHT, 0.32) * thread.x);
    }

    // Each droplet carries a spark of the same light.
    for (int i = 1; i < BALLS; i++) {
      if (uTail[i].w * uBall[i].w > 0.0) {
        vec3 to = uBall[i].xyz - p;
        vec3 off = to - in1 * clamp(dot(to, in1), 0.0, path);
        float close = uTail[i].w * exp(-dot(off, off) / (uBall[i].w * uBall[i].w * 0.2));

        color += close * mix(CRIMSON, LIGHT, 0.55 * close);
      }
    }

    float fresnel = 0.04 + 0.8 * pow(edge, 5.0);
    float side = dot(normalize(n.xy + 1e-4), vec2(-0.6, 0.8));

    color += 0.05 * studio(reflect(in1, m), 0.3) * exp(-path * vec3(0.3, 1.4, 1.2));
    color = mix(color, studio(reflect(ray, n), mix(0.4, 0.03, thick)), fresnel);
    // Light gathers on the side away from the window.
    color += LIGHT * 0.45 * pow(max(dot(n, normalize(vec3(0.5, -0.76, 0.22))), 0.0), 7.0);
    color += vec3(1.0, 0.93, 0.94) * pow(edge, 6.0) * (0.2 + 1.1 * pow(abs(side), 3.0));
    plain = plain * vec3(0.9, 0.8, 0.82)
      + vec3(0.6, 0.5, 0.52) * (0.06 + edge * edge) * (0.3 + 0.7 * side * side);

    return mix(plain, color, smoothstep(0.0, 0.35, thick));
  }

  /** How much of a ball's light a ray that passes it by still catches; far: how far it carries. */
  float spill(vec3 ray, vec4 ball, float far) {
    vec3 to = ball.xyz - vEye;
    float away = length(to - ray * dot(to, ray)) - max(ball.w, 0.0);

    return pow(clamp(1.0 - away / max(far, 1e-3), 0.0, 1.0), 2.5);
  }

  void main() {
    vec3 ray = normalize(vAt - vEye);
    float pixel = fwidth(vAt.x);
    vec2 span = bounds(vEye, ray);
    float cover = 0.0;
    vec3 p = vAt;

    if (span.y > span.x) {
      float t = span.x;
      float nearest = FAR;
      float at = t;

      for (int i = 0; i < STEPS; i++) {
        float d = field(vEye + ray * t, false);

        if (d < nearest) {
          nearest = d;
          at = t;
        }

        if (d < 0.0012 || t > span.y) {
          break;
        }

        t += d;
      }

      p = vEye + ray * at;
      cover = 1.0 - smoothstep(0.0, pixel * 1.4, nearest - 0.0012);
    }

    // Light from inside the drops spills on what is around them: on the wine and, from those in
    // front of it, on the model.
    float halo = uGlow * spill(ray, uBall[0], 0.5);

    for (int i = 1; i < BALLS; i++) {
      halo += 0.32 * uTail[i].w * step(0.0, uBall[i].w) * smoothstep(-0.15, 0.4, uBall[i].z)
        * spill(ray, uBall[i], uBall[i].w * 2.4);
    }

    // And the big one keeps some light from what is behind it.
    float shade = 0.42 * smoothstep(0.1, 0.5, uBall[0].w)
      * spill(ray, uBall[0] + vec4(0.05, -0.2, 0.0, -0.12), 0.62) * (1.0 - cover);

    // The wink: a small star that stands in front of everything.
    vec2 star = abs((vEye + ray * (uWink.z - vEye.z) / ray.z - uWink.xyz).xy)
      / (0.06 + 0.24 * uWink.w);
    float shine = smoothstep(0.0, 0.3, uWink.w) * clamp(
      0.012 / (star.x * star.y * 6.0 + 0.012) * pow(clamp(1.0 - length(star), 0.0, 1.0), 2.0)
      + exp(-dot(star, star) * 40.0), 0.0, 1.0);

    if (cover + halo + shine + shade < 0.004) {
      discard;
    }

    gl_FragColor = vec4(cover > 0.0 ? glass(p, ray, pixel) : vec3(0.0), 1.0);
    #include <colorspace_fragment>

    gl_FragColor = (gl_FragColor * cover
      + vec4(vec3(0.43, 0.07, 0.14) * halo * (1.0 - cover), shade)
      + vec4(shine)) * uFade;

    vec4 clip = projectionMatrix * modelViewMatrix * vec4(p, 1.0);

    // Only the glass has a place in depth; light lies over everything.
    gl_FragDepth = shine > 0.01 || cover == 0.0 ? 0.0 : clip.z / clip.w * 0.5 + 0.5;
  }
`;

/**
 * A droplet that lands: no glass of its own, only the picture under it, bent by a ring of waves
 * that runs outwards. So it lies on any model, whatever its shape, like a ripple on its surface.
 */
export const splashFragment = /* glsl */ `
  #define RINGS ${RINGS}

  uniform mat4 modelViewMatrix, projectionMatrix;
  uniform sampler2D uScene;
  uniform float uFade;
  uniform vec4 uRing[RINGS];
  uniform vec4 uAxis[RINGS];
  varying vec3 vAt;
  varying vec3 vEye;

  vec2 onScreen(vec3 p) {
    vec4 clip = projectionMatrix * modelViewMatrix * vec4(p, 1.0);

    return clip.xy / clip.w * 0.5 + 0.5;
  }

  void main() {
    vec3 ray = normalize(vAt - vEye);
    vec2 bend = vec2(0.0);
    float tilt = 0.0;
    float flash = 0.0;
    float cover = 0.0;

    for (int i = 0; i < RINGS; i++) {
      float force = uAxis[i].w;

      if (force > 0.0) {
        vec3 p = vEye + ray * dot(uRing[i].xyz - vEye, uAxis[i].xyz) / dot(ray, uAxis[i].xyz);
        vec3 way = p - uRing[i].xyz;
        float far = length(way);
        // Waves get longer and lower on their way out.
        float x = (far - uRing[i].w) / (0.05 + 0.1 * uRing[i].w);

        if (x < 2.5) {
          float y = x + 2.3;
          float slope = -2.33 * force * smoothstep(0.0, 0.04, far)
            * (x * exp(-x * x) + 0.55 * y * exp(-y * y));

          way /= max(far, 1e-4);
          bend += onScreen(p + way * slope * 0.018) - onScreen(p);
          tilt += slope * dot(way, vec3(-0.55, 0.83, 0.1));
          flash += pow(force, 5.0) * exp(-far * far * 240.0);
          cover = 1.0;
        }
      }
    }

    if (cover == 0.0) {
      discard;
    }

    vec2 at = gl_FragCoord.xy / vec2(textureSize(uScene, 0)) + bend;
    vec4 seen = texture2D(uScene, at);
    vec3 color = seen.rgb;

    color.r = max(color.r, texture2D(uScene, at + bend * 0.3).r * seen.a);
    // Light on the slopes that face the window, wine in the others: white parts show it too.
    color *= 1.0 - vec3(0.3, 0.68, 0.6) * smoothstep(0.0, 1.0, -tilt);
    color += vec3(1.0, 0.94, 0.95) * pow(max(tilt, 0.0), 3.0) * 0.75;
    color += vec3(1.0, 0.56, 0.64) * min(flash, 1.0) * 0.28;

    // The picture is already what the screen shows; next to the model there is only light.
    gl_FragColor = vec4(color, seen.a) * uFade;
  }
`;

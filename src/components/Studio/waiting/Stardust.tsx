import { useEffect, useMemo, useRef } from 'react';
import {
  AddEquation, BufferAttribute, Color, CustomBlending, DynamicDrawUsage, InstancedBufferAttribute,
  InstancedBufferGeometry, Matrix4, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, type Group,
  type Object3D,
} from 'three';
import { useFrame } from '@react-three/fiber';
import { damp, MAX_DT } from '../../Hero/motion';
import { dustOf, seeded } from './stardustForms';
import { Dust, GRAINS, POINTS, SPARKS } from './stardustMotion';
import type { WaitPhase, WaitProps } from './types';

const vertexShader = /* glsl */ `
  // 0 the grain itself, 1… the finer dust that travels with it
  attribute float speck;
  // x, y, z, light it catches; opacity, sparkle, looseness, own colour
  attribute vec4 place, look;
  attribute float rim;
  attribute vec3 tint, own;
  // size, two random numbers
  attribute vec3 grain;
  uniform float uTime, uTall, uVeil, uSheen, uComet;
  uniform vec3 uShade, uSpark;
  varying vec4 vColor;
  varying float vShine, vHaze;

  // Swirls without sources or sinks: what drifts along never bunches up.
  vec3 flow(vec3 p, float t) {
    return vec3(
      sin(p.y * 1.3 + t) + cos(p.z * 1.1 - t * 0.8),
      sin(p.z * 1.2 + t * 0.7) + cos(p.x * 1.4 - t),
      sin(p.x * 1.1 + t * 0.9) + cos(p.y * 1.5 - t * 0.6)
    );
  }

  vec3 scatter(float seed) {
    return fract(sin(vec3(12.9, 78.2, 37.7) * seed) * 437.5) * 2.0 - 1.0;
  }

  void main() {
    float haze = step(9.0, grain.x);
    float fine = min(speck, 1.0) * (1.0 - haze);
    vec3 p = place.xyz;
    float light = mix(place.w, 1.0, haze);

    p += flow(p * 3.1 + grain.y * 0.8, uTime * 0.9)
      * (0.007 + 0.08 * look.z) * look.w * (1.0 - haze);
    // Close to its grain on a surface, a trail of smoke in flight.
    p += scatter(speck + grain.z * 7.0 + grain.y)
      * (0.05 - 0.018 * look.w + 0.09 * look.z) * fine;
    // The haze is a few slow lights that drift around each other.
    p.xy += 0.3 * haze * vec2(cos(uTime * 0.31 + speck * 1.9), sin(uTime * 0.23 + speck * 2.6));
    vec4 seen = modelViewMatrix * vec4(p, 1.0);

    gl_Position = projectionMatrix * seen;

    // Each grain is a tiny facet that now and then turns the light to the visitor.
    float facet = sin(uTime * (0.7 + grain.y) + grain.z * 40.0 + p.x * 5.0 + p.y * 3.0);
    float glint = pow(max(facet, 0.0), 26.0) * (0.35 + 0.65 * light) * look.w * (1.0 - fine);
    // Once a form is complete, a sheen runs over it.
    float off = (p.x * 0.8 + p.y * 0.6 - uSheen) * 6.0;
    float sheen = exp(-off * off) * look.w;

    glint = clamp(glint + sheen * 0.55 * (0.4 + grain.z), 0.0, 1.0);

    // Around the growing model a light runs through the ring with a long tail.
    float behind = mod(atan(p.z, p.x) + uTime * 1.25, 6.2832);
    float comet = max(exp(-behind * 1.5), exp((behind - 6.2832) * 9.0));

    glint = max(glint, uComet * comet * (0.25 + 0.75 * grain.z) * (1.0 - look.z));

    vec3 dust = mix(uShade, own, smoothstep(0.02, 0.5, light)) * (0.55 + 0.6 * light);
    vec3 color = mix(tint * (0.5 + 0.6 * light), dust, look.w);
    vec3 spark = mix(vec3(1.0), uSpark, step(0.55, grain.y));

    color = mix(color, uSpark, (0.3 + 0.55 * look.w) * rim);
    color = mix(color, vec3(1.0), glint * 0.85);
    color = mix(color, spark, clamp(look.y * 1.4, 0.0, 1.0));
    color = mix(color, uSpark, haze);

    // The far side sinks back; what flies between the visitor and the growing model steps aside.
    float depth = smoothstep(-0.9, 0.5, p.z);
    float veil = uVeil * smoothstep(0.0, 0.45, p.z) * (1.0 - smoothstep(0.55, 1.0, abs(p.x)));
    float lively = max(max(glint, look.y), 1.0 - look.w);
    float alpha = look.x * mix(0.35 + 0.65 * depth, 1.0, glint);

    alpha *= mix(0.45 + 0.55 * smoothstep(0.0, 0.35, light), 1.0, max(lively, rim));
    alpha *= 1.0 - 0.97 * veil * (1.0 - min(1.0, look.y * 2.0) * (1.0 - look.z));
    alpha *= 1.0 - fine * (0.2 + 0.8 * look.y);
    vShine = clamp(max(look.y, glint), 0.0, 1.0);

    float size = grain.x * (1.0 + 1.5 * glint + 1.7 * look.y) * mix(1.8, 1.0, look.w);

    size *= 1.0 - fine * (0.42 + 0.3 * fract(grain.z * 9.0 + speck * 0.37));

    // Of the sparks on a part, a few light up their surroundings.
    float glow = step(0.94, grain.y) * smoothstep(0.5, 0.9, look.y) * (1.0 - fine);

    size = mix(mix(size, 0.16, glow), place.w * (0.62 + 0.13 * mod(speck, 4.0)), haze);
    alpha *= 1.0 - 0.55 * glow;
    vHaze = max(haze, glow);
    // Screen pixels per unit at this depth.
    float px = size * length(modelViewMatrix[0].xyz) * projectionMatrix[1][1]
      * uTall * 0.5 / gl_Position.w;

    // Finer than a pixel can show: fainter instead of smaller.
    alpha *= min(1.0, px / 2.0);
    gl_PointSize = alpha > 0.003 ? max(px, 2.0) : 0.0;
    vColor = vec4(color, alpha * mix(1.0, 0.3, haze));

    // Sparks show in front of the part they lie on, also while it pops in.
    gl_Position.z -= look.y * 0.0004 * gl_Position.w;
  }
`;

const fragmentShader = /* glsl */ `
  varying vec4 vColor;
  varying float vShine, vHaze;

  void main() {
    vec2 p = abs(gl_PointCoord - 0.5) * 2.0;
    float d = length(p);
    float grain = 1.0 - smoothstep(0.3, 1.0, d);
    float halo = pow(max(0.0, 1.0 - d), 2.5);
    // A sparkling grain: a small bright core, a glow and four thin rays.
    float rays = (0.03 / (p.x * p.y * 14.0 + 0.03)) * (1.0 - smoothstep(0.2, 1.0, d));
    float spark = min(1.0, 1.0 - smoothstep(0.05, 0.4, d) + halo * 0.6 + rays * 0.7);
    float alpha = vColor.a * mix(mix(grain, spark, vShine), halo, vHaze);

    if (alpha < 0.004) {
      discard;
    }

    gl_FragColor = vec4(vColor.rgb, 1.0);
    #include <colorspace_fragment>
    // Dust covers what is behind it, light adds to it.
    gl_FragColor = vec4(gl_FragColor.rgb * alpha, alpha * mix(1.0 - 0.75 * vShine, 0.0, vHaze));
  }
`;

/** Mostly white and light grey, with some burgundy; the numbers are shares. */
const COLORS: [string, number][] = [
  ['#ffffff', 0.44], ['#e4e4e7', 0.2], ['#c4c4ca', 0.12], ['#d0213f', 0.15], ['#b8233f', 0.09],
];
/** How far the sheen starts and ends from the middle, and when it runs, seconds after the call. */
const SHEEN = { reach: 1.5, from: 1.15, long: 1.1 };
const OFF_STAGE = -9;
/** Points drawn for each grain: itself and the finer dust around it, which costs no simulation. */
const SPECKS = 7;

const createDust = () => {
  const dust = new Dust();
  const random = seeded(5);
  const own = new Float32Array(POINTS * 3);
  const grain = new Float32Array(POINTS * 3);
  const colors = COLORS.map(([hex, share]) => ({ color: new Color(hex), share }));

  for (let i = 0; i < POINTS; i += 1) {
    let left = random();
    const { color } = colors.find(({ share }) => (left -= share) < 0) ?? colors[0];

    color.toArray(own, i * 3);
    // Mostly fine, a few big ones; the haze is known by its size.
    grain.set([i < GRAINS ? 0.0085 + 0.019 * random() ** 5 : 10, random(), random()], i * 3);
  }

  const geometry = new InstancedBufferGeometry();
  const live = {
    place: new InstancedBufferAttribute(dust.place, 4).setUsage(DynamicDrawUsage),
    look: new InstancedBufferAttribute(dust.look, 4).setUsage(DynamicDrawUsage),
    rim: new InstancedBufferAttribute(dust.rim, 1).setUsage(DynamicDrawUsage),
    tint: new InstancedBufferAttribute(dust.tint, 3),
  };

  Object.entries(live).forEach(([name, attribute]) => geometry.setAttribute(name, attribute));
  geometry.setAttribute('own', new InstancedBufferAttribute(own, 3));
  geometry.setAttribute('grain', new InstancedBufferAttribute(grain, 3));
  geometry.setAttribute(
    'speck', new BufferAttribute(Float32Array.from({ length: SPECKS }, (_, i) => i), 1),
  );
  geometry.setDrawRange(0, SPECKS);
  geometry.instanceCount = POINTS;

  const material = new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTall: { value: 1 },
      uVeil: { value: 0 },
      uSheen: { value: OFF_STAGE },
      uComet: { value: 0 },
      uShade: { value: new Color('#5e0d1d') },
      uSpark: { value: new Color('#ff8fa3') },
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: CustomBlending,
    blendEquation: AddEquation,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  });

  return { dust, geometry, material, live, random };
};

/** The model's part that isn't in `known` yet; a model played again only has a last one. */
const newestOf = (model: Group, known: WeakSet<object>) => {
  let newest: Object3D | undefined;
  let last: Object3D | undefined;

  model.children.forEach((child) => {
    const { part } = child.userData as { part?: object };

    if (part) {
      last = child;

      if (!known.has(part)) {
        newest = child;
        known.add(part);
      }
    }
  });

  return newest ?? last;
};

/**
 * The old model crumbles into glittering dust. While Claude thinks, the dust thinks in shapes and
 * lets the pointer play with it; then it circles the new model and lights up each part that lands.
 */
const Stardust = ({ phase, landed, model, pointer, speed, still }: WaitProps) => {
  const root = useRef<Group>(null);
  const last = useRef<WaitPhase>('off');
  const count = useRef(0);
  /** Parts that were on stage before. */
  const known = useRef(new WeakSet<object>());
  const { dust, geometry, material, live, random } = useMemo(createDust, []);
  const input = useRef({ phase, still, frame: new Matrix4(), pointer: pointer.current });

  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);

  useFrame(({ size, viewport }, delta) => {
    const group = root.current;
    const parts = model.current;

    if (!group || !parts) {
      return;
    }

    const { uTime, uTall, uVeil, uSheen, uComet } = material.uniforms;

    if (last.current !== phase) {
      last.current = phase;
      // Left over from the last wait, it would dim the front of the model that crumbles now.
      uVeil.value = group.visible ? uVeil.value : 0;
      group.visible ||= phase !== 'off';

      if (phase === 'thinking') {
        // The parts leave from this frame on, but all of them still are where they were.
        dust.crumble(still ? null : dustOf(parts, group, GRAINS, random));
        live.tint.needsUpdate = true;
        known.current = new WeakSet();
        newestOf(parts, known.current);
      }
    }

    if (!group.visible) {
      count.current = landed.current.n;
      dust.prepare();

      return;
    }

    const now = input.current;
    const dt = Math.min(delta, MAX_DT) * speed;

    now.phase = phase;
    now.still = still;
    now.pointer = pointer.current;
    now.frame.copy(group.matrixWorld).invert().multiply(parts.matrixWorld);
    group.visible = dust.step(dt, now);
    live.place.needsUpdate = true;
    live.look.needsUpdate = true;
    live.rim.needsUpdate = true;

    if (landed.current.n !== count.current) {
      count.current = landed.current.n;
      const part = phase === 'building' && newestOf(parts, known.current);
      const spots = part && dustOf(part, parts, SPARKS, random);

      if (spots) {
        dust.dive(spots, landed.current.size);
      }
    }

    uTime.value += dt;
    uTall.value = size.height * viewport.dpr;
    uVeil.value = damp(uVeil.value, phase === 'thinking' ? 0 : 1, 3, dt);
    uComet.value = damp(uComet.value, phase === 'building' && !still ? 0.8 : 0, 1.5, dt);
    uSheen.value = phase === 'thinking' && !still
      ? SHEEN.reach * (1 - (2 * (dust.clock - SHEEN.from)) / SHEEN.long)
      : OFF_STAGE;
  });

  return (
    <group ref={root} visible={false}>
      {/* Before the shadow under the model, which would hide what floats below its floor. */}
      <points geometry={geometry} material={material} frustumCulled={false} renderOrder={-1} />
    </group>
  );
};

export default Stardust;

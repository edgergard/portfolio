import { useEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending, Color, InstancedBufferAttribute, InstancedMesh, Matrix4, PlaneGeometry,
  Quaternion, ShaderMaterial, Vector3, type Group, type MeshStandardMaterial,
} from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useCurrentTheme, type Theme } from '../../../theme';
import { MAX_DT } from '../../Hero/motion';
import { materialOf } from '../ModelParts';
import { colorOf, SHAPES, SOLIDS, type ShapeName } from './kitShapes';
import { createSwarm, type Stage } from './kitSwarm';
import type { WaitProps } from './types';

/** How long a ring of light spreads, seconds. */
const FLASH = 0.55;
/** The lamp behind the stage at its brightest. */
const GLOW = 0.34;
/** A size of nothing would leave the matrix without an inverse. */
const NOTHING = 0.0001;

const flashVertex = /* glsl */ `
  attribute vec2 aLife;
  varying vec2 vUv;
  varying vec2 vLife;

  void main() {
    vUv = uv * 2.0 - 1.0;
    vLife = aLife;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;

const flashFragment = /* glsl */ `
  uniform vec3 uColor;
  varying vec2 vUv;
  varying vec2 vLife;

  void main() {
    float r = length(vUv);
    float hairline = fwidth(r) * 0.9;
    float t = max(vLife.x, 0.0);
    float alpha;

    if (vLife.x < 0.0) {
      // The lamp: soft all the way out.
      float fall = max(0.0, 1.0 - r);

      alpha = fall * fall * (0.35 + 0.65 * exp(-r * r * 5.0));
    } else {
      float spread = 1.0 - pow(1.0 - t, 3.0);
      float thin = max(mix(0.12, 0.014, spread), hairline);
      float ring = (r - mix(0.12, 0.86, spread)) / thin;
      float glow = exp(-r * r * 9.0) * pow(1.0 - t, 3.0) * 0.3;

      alpha = exp(-ring * ring) * pow(1.0 - t, 1.6) + glow;
      // Swells up instead of flashing.
      alpha *= smoothstep(0.0, 0.25, t) * (1.0 - smoothstep(0.92, 1.0, r));
    }

    gl_FragColor = vec4(uColor, alpha * vLife.y);
    #include <colorspace_fragment>

    // Less than one step of brightness of noise keeps the wide soft light free of bands.
    float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));

    gl_FragColor.a = max(0.0, gl_FragColor.a + (noise - 0.5) / 255.0);
  }
`;

/** The solids as one instanced mesh per shape, the lamp and the rings of light as one more. */
const createKit = (still: boolean) => {
  const swarm = createSwarm();
  const smooth = materialOf({ finish: 'gloss', color: '#ffffff' });
  const faceted = materialOf({ finish: 'gloss', color: '#ffffff' }, true);

  // Only a calm kit fades; otherwise the solids stay opaque, so that glass parts show them.
  smooth.transparent = still;
  faceted.transparent = still;

  const meshes = (Object.keys(SHAPES) as ShapeName[]).map((shape) => {
    const members = swarm.solids.filter(({ name }) => SOLIDS[name].shape === shape);
    const mesh = new InstancedMesh(
      SHAPES[shape](), shape === 'gem' ? faceted : smooth, members.length,
    );

    mesh.castShadow = !still;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    // Before the ground, too: it is a pane of glass to them, and would cut off what is below it.
    mesh.renderOrder = -1;

    return { mesh, members };
  });

  const paint = (theme: Theme) => meshes.forEach(({ mesh, members }) => {
    members.forEach(({ name }, i) => mesh.setColorAt(i, new Color(colorOf(name, theme))));

    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
  });

  // Coloured from the start: the shaders are compiled for that.
  paint('dark');

  // The last one is the lamp behind the stage.
  const lights = swarm.flashes.length + 1;
  const life = new InstancedBufferAttribute(new Float32Array(lights * 2), 2);
  const rings = new InstancedMesh(
    new PlaneGeometry(2, 2).setAttribute('aLife', life),
    new ShaderMaterial({
      uniforms: { uColor: { value: new Color('#ff8fa3') } },
      vertexShader: flashVertex,
      fragmentShader: flashFragment,
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
    lights,
  );

  rings.frustumCulled = false;
  // Behind the solids and, like them, before the ground: they reach below it.
  rings.renderOrder = -2;

  return {
    swarm,
    meshes,
    rings,
    life,
    paint,
    materials: [smooth, faceted] as MeshStandardMaterial[],
    dispose: () => {
      for (const mesh of [...meshes.map(one => one.mesh), rings]) {
        mesh.geometry.dispose();
        mesh.dispose();
      }

      [smooth, faceted, rings.material].forEach(material => material.dispose());
    },
  };
};

type ToyBox = ReturnType<typeof createKit>;

const matrix = new Matrix4();
const size = new Vector3();
const upright = new Quaternion();

const draw = ({ swarm, meshes, rings, life }: ToyBox) => {
  for (const { mesh, members } of meshes) {
    for (let i = 0; i < members.length; i += 1) {
      const { at, turn, size: full } = members[i];

      size.copy(full).clampScalar(NOTHING, 10);
      mesh.setMatrixAt(i, matrix.compose(at, turn, size));
    }

    mesh.instanceMatrix.needsUpdate = true;
  }

  rings.visible = false;

  for (let i = 0; i < swarm.flashes.length; i += 1) {
    const { at, size: reach, age, strength } = swarm.flashes[i];
    const on = age >= 0 && age < FLASH;

    rings.visible ||= on;
    size.setScalar(on ? reach : NOTHING);
    rings.setMatrixAt(i, matrix.compose(at, upright, size));
    life.setXY(i, on ? age / FLASH : 1, on ? strength : 0);
  }

  const { at, size: reach, strength } = swarm.lamp;
  const last = swarm.flashes.length;

  rings.visible ||= strength > NOTHING;
  size.setScalar(strength > NOTHING ? reach : NOTHING);
  rings.setMatrixAt(last, matrix.compose(at, upright, size));
  life.setXY(last, -1, strength * GLOW);
  rings.instanceMatrix.needsUpdate = true;
  life.needsUpdate = true;
};

/**
 * The wait as a construction kit. Claude builds its models out of simple solids, so while it thinks
 * the solids play that out: they circle the stage, click together into an idea, fly apart again,
 * and at last dive one by one into the parts of the real model.
 */
const Kit = ({ phase, landed, model, pointer, speed, still }: WaitProps) => {
  const root = useRef<Group>(null);
  const kit = useMemo(() => createKit(still), [still]);
  /** Drawn once with nothing in it, so that the shaders of the shadows are ready as well. */
  const primed = useRef(false);
  const stage = useRef<Stage>(null);
  const panel = useThree(state => state.viewport.width);
  const camera = useThree(state => state.camera);
  const theme = useCurrentTheme();

  useEffect(() => kit.paint(theme), [kit, theme]);
  useEffect(() => () => kit.dispose(), [kit]);

  useFrame((_, delta) => {
    const group = root.current;
    const place = group?.parent;

    if (!group || !place) {
      return;
    }

    const now = stage.current ??= {
      phase,
      landed: landed.current,
      pointer: pointer.current,
      ground: -1,
      room: 1,
      eye: new Vector3(),
    };
    const unit = Math.max(place.scale.x, 0.001);
    const dt = Math.min(delta, MAX_DT) * speed;

    now.phase = phase;
    now.landed = landed.current;
    now.pointer = pointer.current;
    now.room = (panel / 2 - Math.abs(place.position.x)) / unit;
    now.eye.copy(camera.position).sub(place.position).divideScalar(unit);

    if (model.current) {
      now.ground = (model.current.matrixWorld.elements[13] - place.position.y) / unit;
    }

    if (dt <= 0) {
      return;
    }

    if (still) {
      const opacity = kit.swarm.calm(now, dt);

      kit.materials[0].opacity = opacity;
      kit.materials[1].opacity = opacity;
      group.visible = opacity > 0;
    } else {
      group.visible = kit.swarm.step(now, dt) || !primed.current;
    }

    if (group.visible) {
      draw(kit);
    }
  });

  return (
    <group ref={root}>
      {kit.meshes.map(({ mesh }) => (
        <primitive
          key={mesh.uuid}
          object={mesh}
          onAfterRender={() => {
            primed.current = true;
          }}
        />
      ))}
      <primitive object={kit.rings} />
    </group>
  );
};

export default Kit;

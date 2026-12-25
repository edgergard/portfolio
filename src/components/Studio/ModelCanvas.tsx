'use client';

import { memo, useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  Box3, HalfFloatType, Mesh, NeutralToneMapping, Vector3, WebGLRenderTarget,
  type Camera, type Group, type Matrix4, type Object3D, type Scene, type Texture,
  type WebGLRenderer,
} from 'three';
import { FINISHES, type Part } from '@/lib/model3d/spec';
import { useCurrentTheme } from '../../theme';
import { damp, MAX_DT, motionSpeed, type ScenePointer } from '../Hero/motion';
import { useOnScreen } from '../Hero/sceneSupport';
import { buildStudioEnvironment, whenProgramsReady } from '../Hero/warmup';
import WineBackdrop from '../Hero/WineBackdrop';
import { WINE_THEMES } from '../Hero/wineShader';
import ModelParts, { materialOf } from './ModelParts';
import type { WaitVariant } from './waiting/demo';
import Drop from './waiting/Drop';
import Kit from './waiting/Kit';
import Stardust from './waiting/Stardust';
import type { WaitPhase } from './waiting/types';

const WAITS = { 1: Stardust, 2: Drop, 3: Kit };

/** The part of the panel the model stands in, as fractions of the panel (y down, like CSS). */
export type Stage = { left: number; top: number; right: number; bottom: number };

const RESTING_POINTER = { current: { x: 0, y: 0, hovering: false } satisfies ScenePointer };
/** Looking slightly down on the model, so its top and the shadow under it show. */
const PITCH = 0.27;
const SWAY = { angle: 0.55, pace: 0.32 };
const FIT_RATE = 5;
/** Fastest turn a flick can give the model, radians per second. */
const MAX_FLING = 9;
/** Smallest size to fit to: a part squashed to a point has none. */
const MIN_SIZE = 0.05;
/** A model that is still growing gets at least this much room, or the first small part would fill the stage. */
const GROWING = { radius: 1.7, height: 3.2 };
/** The wine flows faster while Claude works. */
const RUSH = 2.4;
/** Room left around the model inside its stage. */
const AIR = 0.9;
/** Soft studio light from all sides; the key light on top of it draws the shadows. */
const ENVIRONMENT = 0.5;

/**
 * Everything seen through glass is drawn once more into a buffer, with shaders of its own. Compiled
 * here as well, or the first glass part would stop the page while they link.
 */
const compileBehindGlass = (gl: WebGLRenderer, scene: Scene, camera: Camera) => {
  const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType });

  gl.setRenderTarget(target);

  try {
    return gl.compile(scene, camera);
  } finally {
    gl.setRenderTarget(null);
    target.dispose();
  }
};

type WarmupProps = { onReady: () => void; onLost: () => void; onRestored: () => void };

const Warmup = ({ onReady, onLost, onRestored }: WarmupProps) => {
  const gl = useThree(state => state.gl);
  const scene = useThree(state => state.scene);
  const camera = useThree(state => state.camera);

  useEffect(() => {
    let alive = true;
    let studio: Texture | null = null;
    const isAlive = () => alive;

    const run = async () => {
      studio = await buildStudioEnvironment(gl, isAlive);

      if (!studio || !alive) {
        studio?.dispose();

        return;
      }

      scene.environment = studio;
      scene.environmentIntensity = ENVIRONMENT;

      if (
        await whenProgramsReady(gl, compileBehindGlass(gl, scene, camera), isAlive)
        && await whenProgramsReady(gl, gl.compile(scene, camera), isAlive)
      ) {
        onReady();
      }
    };

    run().catch((error: unknown) => {
      // eslint-disable-next-line no-console
      console.warn('3D model scene warm-up failed; keeping the gradient.', error);
    });

    return () => {
      alive = false;
      scene.environment = null;
      studio?.dispose();
    };
  }, [gl, scene, camera, onReady]);

  // Phones take the graphics context away from pages in the background.
  useEffect(() => {
    const canvas = gl.domElement;

    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);

    return () => {
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
    };
  }, [gl, onLost, onRestored]);

  return null;
};

/** One hidden mesh per kind of surface: the shaders compile in the warm-up, not when a part arrives. */
const Swatches = () => {
  const materials = useMemo(() => [
    ...FINISHES.map(finish => materialOf({ finish, color: '#ffffff' })),
    // Prisms and gems have flat faces.
    materialOf({ finish: 'matte', color: '#ffffff' }, true),
    materialOf({ finish: 'gloss', color: '#ffffff' }, true),
  ], []);

  useEffect(() => () => materials.forEach(material => material.dispose()), [materials]);

  return (
    <group visible={false}>
      {materials.map((material, i) => (
        <mesh key={i} material={material} castShadow receiveShadow>
          <boxGeometry args={[0.1, 0.1, 0.1]} />
        </mesh>
      ))}
    </group>
  );
};

/** Drag sideways to turn the model; it keeps swaying gently around wherever it was left. */
const useDrag = (host: RefObject<HTMLElement | null>) => {
  const drag = useRef({ angle: 0, velocity: 0, held: false });

  useEffect(() => {
    const el = host.current;

    if (!el) {
      return;
    }

    let last = 0;
    /** The finger or button that holds the model; others are ignored. */
    let holder: number | null = null;

    const down = (e: PointerEvent) => {
      if (e.button === 0 && holder === null) {
        holder = e.pointerId;
        last = e.clientX;
        drag.current.held = true;
        drag.current.velocity = 0;
        el.setPointerCapture(e.pointerId);
      }
    };

    const move = (e: PointerEvent) => {
      if (e.pointerId === holder) {
        const step = (e.clientX - last) * 0.009;

        last = e.clientX;
        drag.current.angle += step;
        drag.current.velocity = Math.max(-MAX_FLING, Math.min(MAX_FLING, step * 60));
      }
    };

    const up = (e: PointerEvent) => {
      if (e.pointerId === holder) {
        holder = null;
        drag.current.held = false;
      }
    };

    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);

    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
  }, [host]);

  return drag;
};

/** The box around what's in the object at full size: parts are still growing in when they arrive. */
const measure = (group: Object3D, toLocal: Matrix4) => {
  const box = new Box3();
  const one = new Box3();

  group.traverse((object) => {
    const { full } = object.userData as { full?: [number, number, number] };

    // The shadow under the model has no full size and doesn't count.
    if (object instanceof Mesh && full) {
      const { x, y, z } = object.scale;

      object.scale.set(...full);
      object.updateWorldMatrix(true, false);
      object.geometry.computeBoundingBox();
      one.copy(object.geometry.boundingBox as Box3)
        .applyMatrix4(object.matrixWorld.clone().premultiply(toLocal));
      box.union(one);
      object.scale.set(x, y, z);
    }
  });

  return box;
};

/** The pointer over the panel, −1…1 both ways, y up. */
const usePointer = (host: RefObject<HTMLElement | null>) => {
  const pointer = useRef({ x: 0, y: 0, active: false });

  useEffect(() => {
    const el = host.current;

    if (!el) {
      return;
    }

    const move = (e: PointerEvent) => {
      const { left, top, width, height } = el.getBoundingClientRect();

      pointer.current = {
        x: ((e.clientX - left) / width) * 2 - 1,
        y: 1 - ((e.clientY - top) / height) * 2,
        active: true,
      };
    };

    const leave = () => {
      pointer.current.active = false;
    };

    el.addEventListener('pointermove', move);
    el.addEventListener('pointerdown', move);
    el.addEventListener('pointerleave', leave);
    el.addEventListener('pointercancel', leave);

    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerdown', move);
      el.removeEventListener('pointerleave', leave);
      el.removeEventListener('pointercancel', leave);
    };
  }, [host]);

  return pointer;
};

type TurntableProps = Props & { host: RefObject<HTMLElement | null>; speed: number };

/** Stands the model on a shadow, fits it to the stage as it grows and turns it. */
const Turntable = ({
  parts, fresh, away, growing, wait, variant, stage, reducedMotion, host, speed,
}: TurntableProps) => {
  const drag = useDrag(host);
  const pointer = usePointer(host);
  const holder = useRef<Group>(null);
  const model = useRef<Group>(null);
  /** The middle of the stage, where the wait for Claude plays. */
  const place = useRef<Group>(null);
  const near = useRef({ x: 0, y: 0, active: false });
  /** The newest part, measured in the model's space and carried over to the stage's in every frame. */
  const landed = useRef({ n: 0, at: new Vector3(), size: 0 });
  const newest = useRef({ center: new Vector3(), size: 0 });
  const Wait = WAITS[variant];
  const viewport = useThree(state => state.viewport);
  const time = useRef(0);
  /** Where the model's middle is and how big it is, from its parts as they will end up. */
  const fit = useRef({ center: new Vector3(0, 2, 0), radius: 2.2, height: 4 });
  const eased = useRef<{ x: number; y: number; z: number; scale: number } | null>(null);

  useEffect(() => {
    const group = model.current;

    if (!group || parts.length === 0) {
      return;
    }

    group.updateWorldMatrix(true, true);
    const toLocal = group.matrixWorld.clone().invert();
    const box = measure(group, toLocal);

    if (box.isEmpty()) {
      return;
    }

    const size = box.getSize(new Vector3());

    box.getCenter(fit.current.center);
    fit.current.height = Math.max(MIN_SIZE, size.y);
    // Turning sweeps a circle: its radius decides how wide a place the model needs.
    fit.current.radius = Math.max(MIN_SIZE, Math.hypot(size.x, size.z) / 2);

    const last = group.children.find(child => child.userData.part === parts[fresh - 1]);

    if (last) {
      const one = measure(last, toLocal);

      one.getCenter(newest.current.center);
      newest.current.size = one.getSize(new Vector3()).length() / 2;
      landed.current.n += 1;
    }
  }, [parts, fresh]);

  useFrame((_, delta) => {
    const group = holder.current;

    if (!group || !model.current) {
      return;
    }

    const dt = Math.min(delta, MAX_DT);
    const { center } = fit.current;
    const radius = Math.max(fit.current.radius, growing ? GROWING.radius : 0);
    const height = Math.max(fit.current.height, growing ? GROWING.height : 0);
    const middle = Math.max(center.y, growing ? GROWING.height / 2 : -Infinity);
    const width = (stage.right - stage.left) * viewport.width;
    const tall = (stage.bottom - stage.top) * viewport.height;
    // The pitch shows some of the model's depth as height.
    const seen = height * Math.cos(PITCH) + radius * 1.6 * Math.sin(PITCH);
    const scale = AIR * Math.min(width / (radius * 1.8), tall / seen);
    const target = { x: -center.x, y: -middle, z: -center.z, scale };
    const now = eased.current ?? target;
    const rate = eased.current ? FIT_RATE : 1000;

    eased.current = {
      x: damp(now.x, target.x, rate, dt),
      y: damp(now.y, target.y, rate, dt),
      z: damp(now.z, target.z, rate, dt),
      scale: damp(now.scale, target.scale, rate, dt),
    };

    group.position.set(
      ((stage.left + stage.right) / 2 - 0.5) * viewport.width,
      (0.5 - (stage.top + stage.bottom) / 2) * viewport.height,
      0,
    );
    group.scale.setScalar(eased.current.scale);
    model.current.position.set(eased.current.x, eased.current.y, eased.current.z);

    const spin = drag.current;

    if (spin.held) {
      // Held still for a moment, it stays where it is let go.
      spin.velocity = damp(spin.velocity, 0, 12, dt);
    } else {
      time.current += dt * speed;
      spin.angle += spin.velocity * dt;
      spin.velocity = damp(spin.velocity, 0, 3, dt);
    }

    const sway = -SWAY.angle * Math.sin(time.current * SWAY.pace + 0.9);

    group.rotation.set(PITCH, spin.angle + sway, 0);

    const spot = place.current;

    if (spot) {
      const unit = Math.min(width, tall) / 2;

      spot.position.copy(group.position);
      spot.scale.setScalar(unit);
      near.current.x = ((pointer.current.x * viewport.width) / 2 - spot.position.x) / unit;
      near.current.y = ((pointer.current.y * viewport.height) / 2 - spot.position.y) / unit;
      near.current.active = pointer.current.active;
      spot.updateWorldMatrix(true, false);
      model.current.updateWorldMatrix(true, false);
      landed.current.at.copy(newest.current.center).applyMatrix4(model.current.matrixWorld);
      spot.worldToLocal(landed.current.at);
      landed.current.size = (newest.current.size * eased.current.scale) / unit;
    }
  });

  return (
    <>
      <group ref={holder}>
        <group ref={model}>
          <ModelParts parts={parts} still={reducedMotion} away={away} />
          {parts.length > 0 && (
            <mesh rotation-x={-Math.PI / 2} position-y={-0.01} receiveShadow>
              <circleGeometry args={[9, 48]} />
              <shadowMaterial transparent opacity={0.42} />
            </mesh>
          )}
        </group>
      </group>
      <group ref={place}>
        <Wait
          phase={wait}
          landed={landed}
          model={model}
          pointer={near}
          speed={speed}
          still={reducedMotion}
        />
      </group>
    </>
  );
};

type Props = {
  parts: Part[];
  /** How many of them are in the current answer. */
  fresh: number;
  /** The model leaves the stage, or waits off it. */
  away: boolean;
  /** More parts are coming. */
  growing: boolean;
  /** How far Claude is with the visitor's model. */
  wait: WaitPhase;
  variant: WaitVariant;
  stage: Stage;
  reducedMotion: boolean;
  /** The scene is compiled and visible. */
  onReady?: () => void;
};

/**
 * The hero's live panel: the wine shader and, in front of it, the model Claude described, lit like
 * a product shot. One canvas for both, so glass parts bend the wine behind them.
 * Pauses off-screen and in hidden tabs. Lazy-loaded so three.js stays out of the main bundle.
 */
const ModelCanvas = (props: Props) => {
  const host = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(host);
  const speed = motionSpeed(props.reducedMotion);
  const theme = useCurrentTheme();
  const [ready, setReady] = useState(false);
  /** Goes up to start the scene anew: what lived in a lost context doesn't come back with it. */
  const [life, setLife] = useState(0);
  const { onReady } = props;
  const latest = useRef(onReady);
  const warm = useCallback(() => {
    setReady(true);
    latest.current?.();
  }, []);

  // The CSS wine shows meanwhile.
  const lost = useCallback(() => setReady(false), []);
  const restored = useCallback(() => setLife(now => now + 1), []);

  useEffect(() => {
    latest.current = onReady;
  }, [onReady]);

  return (
    <div ref={host} data-testid="model-canvas-host" data-ready={ready} className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing">
      <Canvas
        key={life}
        shadows="percentage"
        dpr={[1, 2]}
        camera={{ fov: 32, position: [0, 0, 8], near: 0.1, far: 100 }}
        gl={{ toneMapping: NeutralToneMapping }}
        onCreated={({ gl }) => {
          // Glass parts sample the scene behind them from a second buffer; a smaller one looks the same.
          gl.transmissionResolutionScale = 0.6;
        }}
        frameloop={onScreen ? 'always' : 'demand'}
        style={{ opacity: ready ? 1 : 0, transition: 'opacity 400ms ease' }}
      >
        <color attach="background" args={[WINE_THEMES[theme].bg]} />
        <Warmup onReady={warm} onLost={lost} onRestored={restored} />
        <Swatches />
        <directionalLight
          position={[3.5, 6, 5]}
          intensity={1.7}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-radius={5}
          shadow-bias={-0.0006}
          shadow-normalBias={0.03}
          shadow-camera-left={-3.4}
          shadow-camera-right={3.4}
          shadow-camera-top={3.4}
          shadow-camera-bottom={-3.4}
        />
        <directionalLight position={[-5, 2, -3]} intensity={1.2} color="#ff8fa3" />
        <group visible={ready}>
          <WineBackdrop pointer={RESTING_POINTER} speed={props.wait === 'off' ? speed : speed * RUSH} />
          <Turntable {...props} host={host} speed={speed} />
        </group>
      </Canvas>
    </div>
  );
};

export default memo(ModelCanvas);

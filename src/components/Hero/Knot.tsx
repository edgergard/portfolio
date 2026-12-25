import { useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { DoubleSide, type Mesh } from 'three';
import { useCurrentTheme, type Theme } from '../../theme';
import { useGlassVariant } from '../glass/variant';
import { damp, MAX_DT, stageScale, tiltTarget, type ScenePointer } from './motion';

/** TorusKnotGeometry(1, 0.34) spans ~1.84 units; this brings its radius to ~1.35. */
const KNOT_SCALE = 1.35 / 1.84;
const TILT_RATE = 3;
const REST = { x: 0, y: 0 };

/** Glossy obsidian in the dark theme, glossy porcelain white in the light theme. */
export const KNOT_MATERIAL = {
  dark: { color: '#050506', envMapIntensity: 2.2 },
  light: { color: '#F4F2F0', envMapIntensity: 1.1 },
} as const;

/** Clear glass that bends the wine behind it, with a slight prism split on the edges. */
const GlassMaterial = ({ theme }: { theme: Theme }) => (
  <meshPhysicalMaterial
    key="glass"
    color="#ffffff"
    transmission={1}
    thickness={1.5}
    ior={1.32}
    dispersion={5}
    roughness={0.03}
    metalness={0}
    clearcoat={1}
    clearcoatRoughness={0.02}
    attenuationColor={theme === 'dark' ? '#ff9fb2' : '#ffd9e0'}
    attenuationDistance={3}
    envMapIntensity={theme === 'dark' ? 1.15 : 1.3}
    side={DoubleSide}
  />
);

type Props = {
  pointer: MutableRefObject<ScenePointer>;
  /** Time multiplier: 1 normally, lower under reduced motion. */
  speed: number;
};

/** Glossy (2,3) torus knot, black or white with the theme: slow spin, gentle float, leans towards the pointer. */
const Knot = ({ pointer, speed }: Props) => {
  const mesh = useRef<Mesh>(null!);
  const tilt = useRef({ ...REST });
  const time = useRef(0);
  const aspect = useThree((state) => state.size.width / state.size.height);
  const theme = useCurrentTheme();
  const variant = useGlassVariant();
  const material = KNOT_MATERIAL[theme];
  const view = useThree((state) => state.viewport);
  // Variant B: the canvas fills the whole hero, so the knot moves to the free part of it.
  const wide = aspect > 1.1;
  const place: [number, number, number] = variant !== 'b' ? [0, 0, 0]
    : wide ? [view.width * 0.19, -0.1, 0] : [0, -view.height * 0.31, 0];

  useFrame((_, delta) => {
    const dt = Math.min(delta, MAX_DT);
    const t = (time.current += dt * speed);
    const { x, y, hovering } = pointer.current;
    const target = hovering ? tiltTarget(x, y) : REST;

    tilt.current.x = damp(tilt.current.x, target.x, TILT_RATE, dt);
    tilt.current.y = damp(tilt.current.y, target.y, TILT_RATE, dt);

    mesh.current.rotation.set(tilt.current.x + t * 0.12, tilt.current.y + t * 0.18, 0);
    mesh.current.position.y = Math.sin(t * 0.8) * 0.06;
  });

  return (
    <group scale={stageScale(variant === 'b' && !wide ? 0.62 : aspect) * (variant === 'b' && wide ? 1.42 : 1)} position={place}>
      <mesh ref={mesh} scale={KNOT_SCALE}>
        <torusKnotGeometry args={[1, 0.34, 420, 72, 2, 3]} />
        {variant === 'c' ? <GlassMaterial theme={theme} /> : <meshPhysicalMaterial
          color={material.color}
          metalness={0.2}
          roughness={0.08}
          clearcoat={1}
          clearcoatRoughness={0.02}
          envMapIntensity={material.envMapIntensity}
          specularIntensity={1}
        />}
      </mesh>
    </group>
  );
};

export default Knot;

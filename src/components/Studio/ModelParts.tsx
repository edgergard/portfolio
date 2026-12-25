import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { DoubleSide, type Group, type Material, MeshPhysicalMaterial, MeshStandardMaterial } from 'three';
import type { Part } from '@/lib/model3d/spec';
import { MAX_DT } from '../Hero/motion';
import { geometryOf, isFaceted, placesOf } from './geometry';

/** Radians per second for parts that keep turning. */
const SPIN = 2.4;
/** How long a new part takes to pop into place, seconds. */
const POP = 0.5;
/** Parts leave faster, the last ones first: how long each takes, and all of them to set off, seconds. */
const LEAVE = 0.22;
const SET_OFF = 0.2;

/** The five finishes as three.js materials. */
export const materialOf = ({ finish, color }: Pick<Part, 'finish' | 'color'>, flatShading = false): Material => {
  // Both sides: cups, domes and lathes are open.
  const base = { color, flatShading, side: DoubleSide };

  switch (finish) {
    case 'gloss':
      return new MeshPhysicalMaterial({
        ...base, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12,
      });
    case 'metal':
      return new MeshStandardMaterial({ ...base, metalness: 1, roughness: 0.24 });
    case 'glass':
      return new MeshPhysicalMaterial({
        color,
        flatShading,
        roughness: 0.05,
        transmission: 1,
        thickness: 0.5,
        ior: 1.32,
        dispersion: 3,
        clearcoat: 1,
      });
    case 'glow':
      // Its own light only, so the colour stays the one asked for.
      return new MeshStandardMaterial({ ...base, color: '#000000', emissive: color, roughness: 1 });
    default:
      return new MeshStandardMaterial({ ...base, roughness: 0.72 });
  }
};

/** Overshoots a little and settles: 0 → 1. */
const pop = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;

const rad = (degrees: number) => (degrees * Math.PI) / 180;

type Vec3 = [number, number, number];

const from = ([x, y, z]: Vec3, to: Vec3): Vec3 => [to[0] - x, to[1] - y, to[2] - z];

type PartProps = {
  part: Part;
  still: boolean;
  away: boolean;
  /** Its place in the model, 0…1: first parts first. */
  order: number;
};

const PartMesh = ({ part, still, away, order }: PartProps) => {
  const geometry = useMemo(() => geometryOf(part), [part]);
  const material = useMemo(() => materialOf(part, isFaceted(part)), [part]);
  const places = useMemo(() => placesOf(part), [part]);
  const root = useRef<Group>(null);
  const age = useRef(still ? POP : 0);
  const turned = useRef(0);
  /** Seconds until this part follows when the whole model leaves or comes back. */
  const delay = useRef(0);
  const wasAway = useRef(away);

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame((_, delta) => {
    const group = root.current;

    if (!group) {
      return;
    }

    const dt = Math.min(delta, MAX_DT);

    if (wasAway.current !== away) {
      wasAway.current = away;
      delay.current = SET_OFF * (away ? 1 - order : order);
    }

    if (still) {
      age.current = away ? 0 : POP;
    } else if (delay.current > 0) {
      delay.current -= dt;
    } else {
      age.current = away
        ? Math.max(0, age.current - dt * (POP / LEAVE))
        : Math.min(POP, age.current + dt);
    }

    group.visible = !away || age.current > 0;

    const scale = Math.max(0.001, pop(age.current / POP));

    if (part.spin && !still) {
      turned.current += dt * SPIN;
    }

    // Every mesh grows from its own centre and spins around its own axis (a ring spins as one).
    group.traverse((object) => {
      const { full, spins } = object.userData as { full?: [number, number, number]; spins?: true };

      if (full) {
        object.scale.set(full[0] * scale, full[1] * scale, full[2] * scale);
      }

      // All axes: a changed part may spin around another one, or no longer.
      if ('spins' in object.userData) {
        object.rotation.set(0, 0, 0);

        if (spins && part.spin) {
          object.rotation[part.spin] = turned.current;
        }
      }
    });
  });

  const { ring, mirror } = part;
  const center: Vec3 = ring?.center ?? [0, 0, 0];
  const turn: Vec3 = [rad(part.turn[0]), rad(part.turn[1]), rad(part.turn[2])];

  const copies = (mirrored: boolean) => (
    <group position={center}>
      <group userData={{ spins: Boolean(ring) || undefined }}>
        {places.filter(place => place.mirrored === mirrored).map((place, i) => (
          <group
            // A part never reorders its copies.
            key={i}
            rotation={ring ? [ring.axis === 'x' ? place.ring : 0, ring.axis === 'y' ? place.ring : 0, ring.axis === 'z' ? place.ring : 0] : undefined}
          >
            <group
              position={from(center, place.position)}
              userData={{ spins: !ring || undefined }}
            >
              <mesh
                geometry={geometry}
                material={material}
                rotation={turn}
                userData={{ full: part.stretch }}
                castShadow={part.finish !== 'glass' && part.finish !== 'glow'}
                receiveShadow={part.finish !== 'glow'}
              />
            </group>
          </group>
        ))}
      </group>
    </group>
  );

  return (
    <group ref={root} userData={{ part }}>
      {copies(false)}
      {mirror && <group scale={[mirror === 'x' ? -1 : 1, 1, mirror === 'z' ? -1 : 1]}>{copies(true)}</group>}
    </group>
  );
};

type Props = {
  parts: Part[];
  /** No pops and no spinning (reduced motion). */
  still: boolean;
  /** The model leaves the stage, or waits off it. */
  away: boolean;
};

/** The model itself: one component per part, so a part that arrives doesn't rebuild the others. */
const ModelParts = ({ parts, still, away }: Props) => (
  <>
    {parts.map((part, i) => (
      <PartMesh
        key={`${i}:${part.name}`}
        part={part}
        still={still}
        away={away}
        order={i / parts.length}
      />
    ))}
  </>
);

export default ModelParts;

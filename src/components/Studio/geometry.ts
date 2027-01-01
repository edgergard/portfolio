import {
  BoxGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Shape,
  SphereGeometry,
  SplineCurve,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { copiesOf, type Part } from '@/lib/model3d/spec';

const rad = (degrees: number) => (degrees * Math.PI) / 180;

/** Parts repeated many times are small: fewer segments each, the same look. */
const detailOf = (part: Part) => (copiesOf(part) > 12 ? 0.5 : 1);

/** A curve through the points; it may swing past the axis, which a lathe can't. */
const smoothProfile = (points: Vector2[]) =>
  new SplineCurve(points).getPoints(points.length * 6).map(p => p.setX(Math.max(0, p.x)));

/** The solid a part describes, centred as lib/model3d/prompt.ts promises. */
export const geometryOf = (part: Part): BufferGeometry => {
  const detail = detailOf(part);
  const round = Math.round(40 * detail);

  switch (part.shape) {
    case 'box': {
      const [w, h, d] = part.size;
      const radius = Math.min(part.round, Math.min(w, h, d) / 2 - 0.001);

      return radius > 0.004
        ? new RoundedBoxGeometry(w, h, d, Math.round(5 * detail), radius)
        : new BoxGeometry(w, h, d);
    }

    case 'sphere':
      return new SphereGeometry(part.radius, round, round / 2);

    case 'dome':
      return new SphereGeometry(part.radius, round, round / 2, 0, Math.PI * 2, 0, Math.PI / 2);

    case 'cylinder':
      return new CylinderGeometry(
        part.top ?? part.radius, part.radius, part.height, Math.max(3, part.sides ?? round),
      );

    case 'capsule':
      return new CapsuleGeometry(part.radius, part.height, Math.round(10 * detail), round / 2);

    case 'torus':
      return new TorusGeometry(
        part.radius, part.tube, Math.round(16 * detail), round + 16, rad(part.arc),
      );

    case 'lathe': {
      // A profile can't cross the axis it is spun around.
      const profile = part.profile.map(([x, y]) => new Vector2(Math.max(0, x), y));
      const curve = part.smooth ? smoothProfile(profile) : profile;

      return new LatheGeometry(curve, Math.round(56 * detail));
    }

    case 'extrude': {
      const outline = part.outline.map(([x, y]) => new Vector2(x, y));
      const shape = new Shape();

      if (part.smooth) {
        const [first, ...rest] = outline;

        shape.moveTo(first.x, first.y);
        shape.splineThru([...rest, first]);
      } else {
        shape.setFromPoints(outline);
      }

      const geometry = new ExtrudeGeometry(shape, {
        depth: part.depth,
        bevelEnabled: part.bevel > 0,
        bevelSize: part.bevel,
        bevelThickness: part.bevel,
        bevelSegments: Math.round(3 * detail),
        curveSegments: Math.round(10 * detail),
      });

      return geometry.translate(0, 0, -part.depth / 2);
    }

    case 'tube': {
      const path = part.path.map(([x, y, z]) => new Vector3(x, y, z));
      const curve = new CatmullRomCurve3(path, part.closed);

      return new TubeGeometry(
        curve,
        Math.round(path.length * 10 * detail),
        part.radius,
        Math.round(14 * detail),
        part.closed,
      );
    }
  }
};

export type Copy = { position: [number, number, number]; ring: number; mirrored: boolean };

/** Where each copy of a part goes: its place in the grid, its angle in the ring, its side of the mirror. */
export const placesOf = (part: Part): Copy[] => {
  const [nx, ny, nz] = part.grid?.count ?? [1, 1, 1];
  const [gx, gy, gz] = part.grid?.gap ?? [0, 0, 0];
  const rings = part.ring?.count ?? 1;
  const copies: Copy[] = [];

  for (const mirrored of part.mirror ? [false, true] : [false]) {
    for (let ring = 0; ring < rings; ring += 1) {
      for (let x = 0; x < nx; x += 1) {
        for (let y = 0; y < ny; y += 1) {
          for (let z = 0; z < nz; z += 1) {
            copies.push({
              position: [
                part.at[0] + (x - (nx - 1) / 2) * gx,
                part.at[1] + (y - (ny - 1) / 2) * gy,
                part.at[2] + (z - (nz - 1) / 2) * gz,
              ],
              ring: (ring / rings) * Math.PI * 2,
              mirrored,
            });
          }
        }
      }
    }
  }

  return copies;
};

/** Flat faces show on prisms and gems; everything rounder is shaded smooth. */
export const isFaceted = (part: Part) => part.shape === 'cylinder' && part.sides !== undefined && part.sides <= 12;

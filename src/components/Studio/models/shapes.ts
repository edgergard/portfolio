/** Shared outlines of the saved models. */

export type Point = [number, number];
export type Vec3 = [number, number, number];

/** Points of a round corner, from one angle to another (degrees). */
export const arc = (
  [x, y]: Point, radius: number, from: number, to: number, steps: number,
): Point[] =>
  Array.from({ length: steps + 1 }, (_, i): Point => {
    const angle = ((from + ((to - from) * i) / steps) * Math.PI) / 180;

    return [x + radius * Math.cos(angle), y + radius * Math.sin(angle)];
  });

/** A flat rounded rectangle; phones, screens, cards. The bottom corners may have a radius of their own. */
export const slab = (width: number, height: number, top: number, bottom = top): Point[] => {
  const [x, y] = [width / 2, height / 2];

  return [
    ...arc([x - top, y - top], top, 0, 90, 6),
    ...arc([top - x, y - top], top, 90, 180, 6),
    ...arc([bottom - x, bottom - y], bottom, 180, 270, 6),
    ...arc([x - bottom, bottom - y], bottom, 270, 360, 6),
  ];
};

/** A bar with round ends. */
export const pill = (width: number, height: number) => slab(width, height, height / 2 - 0.001);

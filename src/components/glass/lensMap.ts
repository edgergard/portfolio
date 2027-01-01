/**
 * The displacement map of a rounded-rectangle glass lens, for SVG feDisplacementMap: red moves
 * the sampled point along x, green along y, and 128 means "stay". The middle of the glass is flat;
 * only the bezel (a band along the edge) bends, following the slope of a rounded rim, so what lies
 * behind the glass is pulled towards its centre more and more strongly up to the very edge.
 */
export type LensShape = { width: number; height: number; radius: number; bezel: number };

/** How strongly the rim bends at `depth` px inside the edge: 1 on the edge, 0 past the bezel. */
export const rimBend = (depth: number, bezel: number) => {
  const t = Math.min(1, Math.max(0, 1 - depth / bezel));

  // The slope of a circular rim: nearly flat inside, steep at the edge.
  return 1 - Math.sqrt(1 - t * t);
};

/** RGBA pixels of the map, row by row. */
export const lensPixels = ({ width, height, radius, bezel }: LensShape) => {
  const data = new Uint8ClampedArray(width * height * 4);
  const r = Math.min(radius, width / 2, height / 2);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const px = x + 0.5 - width / 2;
      const py = y + 0.5 - height / 2;
      // Signed distance to a rounded rectangle, and the direction pointing out of it.
      const qx = Math.abs(px) - (width / 2 - r);
      const qy = Math.abs(py) - (height / 2 - r);
      const corner = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
      const depth = r - corner - Math.min(Math.max(qx, qy), 0);
      const inCorner = qx > 0 && qy > 0;
      const nx = inCorner ? qx / corner : Number(qx >= qy);
      const ny = inCorner ? qy / corner : Number(qx < qy);
      const bend = rimBend(depth, bezel);
      const i = (y * width + x) * 4;

      data[i] = 128 - Math.sign(px) * nx * bend * 127;
      data[i + 1] = 128 - Math.sign(py) * ny * bend * 127;
      data[i + 2] = 128;
      data[i + 3] = 255;
    }
  }

  return data;
};

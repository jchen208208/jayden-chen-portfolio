/**
 * The giant tennis ball: its picture, and the part of it between its seams,
 * where the story's written. In the light's letters (`WALL_FILL`).
 */

import type { Span } from "../shape";

/** across, art pixels */
export const SIZE = 184;
const R = SIZE / 2;

/** how far from the middle a seam is, `y` down from it (both of the radius) */
const seam = (y: number) => 1.47 - Math.sqrt(Math.max(0, 0.9 ** 2 - y ** 2));
const SEAM = 0.024;

export function ballRows(): readonly string[] {
  return Array.from({ length: SIZE }, (_, j) => {
    let row = "";
    for (let i = 0; i < SIZE; i++) {
      const [x, y] = [(i + 0.5 - R) / R, (j + 0.5 - R) / R];
      const far = Math.hypot(x, y);
      if (far > 1) {
        row += ".";
        continue;
      }
      const off = Math.abs(x) - seam(y);
      // rounder toward its edge, away from the light
      const lit = -0.55 * x - 0.62 * y + 0.56 * Math.sqrt(1 - far * far);
      const felt = lit > 0.93 ? "w" : lit > -0.02 ? "x" : lit > -0.3 ? "u" : "y";
      if (Math.abs(y) < 0.9 && Math.abs(off) < SEAM) row += lit > -0.1 ? "n" : "v";
      // the seam's a groove: the felt's darker along its lower side
      else if (Math.abs(y) < 0.9 && off > 0 && off < SEAM + 0.022) row += felt === "y" ? "j" : "y";
      else row += felt;
    }
    return row;
  });
}

/** between the seams, a little clear of them, row by row */
export function ballSpans(): Span[] {
  const clear = 0.075;
  return Array.from({ length: SIZE }, (_, j) => {
    const y = (j + 0.5 - R) / R;
    const edge = Math.sqrt(Math.max(0, 1 - y * y)) - 0.1;
    const half = Math.min(edge, seam(y) - clear) * R;
    return half > 34 ? [R - half, R + half] : null;
  });
}

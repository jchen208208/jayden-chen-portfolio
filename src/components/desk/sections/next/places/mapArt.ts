import type { Drawing, Pt } from "../../hand/pen";
import { COASTS } from "./coast";

/** The map (`HandMap.tsx`): how the world's laid flat on it, and its pen lines. */

/** its own units, five px to one on a big window's */
export const MAP = { w: 288, h: 180 };
const [WEST, EAST] = [88, 302];
const TOP = 33;

const up = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const EACH = MAP.w / (((EAST - WEST) * Math.PI) / 180);
/** where somewhere is on it */
export const placed = ([lon, lat]: readonly number[]): Pt => [(((lon + 360) % 360) - WEST) * (Math.PI / 180) * EACH, TOP + (up(66) - up(lat)) * EACH];

const COAST = "rgb(255 255 255 / 0.62)";
const FAINT = "rgb(255 255 255 / 0.22)";

export const coasts: Drawing = (pen) => {
  for (const coast of COASTS) pen.curve(coast.map(placed), { ink: COAST, width: 0.5, shake: 0.7 });
  // the sea, here and there
  for (const [x, y] of [[96, 84], [122, 118], [150, 74], [168, 140], [84, 138], [132, 158], [262, 74], [271, 128]])
    pen.curve(
      Array.from({ length: 9 }, (_, i): Pt => [x + i * 1.5, y + Math.sin(i * 1.55) * 0.9]),
      { ink: FAINT, width: 0.45, shake: 0.3 },
    );
  // which way's north
  const [cx, cy] = [272, 34];
  pen.line([cx, cy + 9], [cx, cy - 8], { ink: COAST, width: 0.5 }).line([cx - 6, cy + 1], [cx + 6, cy + 1], { ink: FAINT, width: 0.5 });
  pen.zigzag([[cx - 2.4, cy - 4.4], [cx, cy - 8.4], [cx + 2.4, cy - 4.4]], { ink: COAST, width: 0.5 });
  pen.zigzag([[cx - 1.7, cy - 10.6], [cx - 1.7, cy - 15], [cx + 1.7, cy - 10.8], [cx + 1.7, cy - 15.2]], { ink: COAST, width: 0.5 });
};

/** round where somewhere is, twice */
export const ring =
  (at: Pt): Drawing =>
  (pen) => {
    pen.oval(at[0], at[1], 2.6, 2.4, { turns: 2.1, width: 0.7 });
  };

/** from one to the next: over in an arc, the way they're drawn in the back of a
 *  magazine */
export function hop([ax, ay]: Pt, [bx, by]: Pt) {
  const long = Math.hypot(bx - ax, by - ay);
  const high = Math.min(34, long * 0.3) + 3;
  return `M${ax.toFixed(1)},${ay.toFixed(1)}Q${((ax + bx) / 2).toFixed(1)},${((ay + by) / 2 - high).toFixed(1)} ${bx.toFixed(1)},${by.toFixed(1)}`;
}

/** a strip of tape: scribbled, its ends torn */
export const tape: Drawing = (pen) => {
  pen.scribble({ x: 1, y: 1, w: 26, h: 8 }, { gap: 1.7, slope: 0.4, ink: "color-mix(in srgb, var(--glow) 60%, transparent)", width: 1.5 });
};

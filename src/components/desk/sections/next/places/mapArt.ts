import type { Drawing, Pen, Pt } from "../../hand/pen";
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

/** a wave or two, `long` times over */
const wave = (pen: Pen, x: number, y: number, long = 9, ink = FAINT) =>
  pen.curve(
    Array.from({ length: long }, (_, i): Pt => [x + i * 1.5, y + Math.sin(i * 1.55) * 0.9]),
    { ink, width: 0.45, shake: 0.3 },
  );

export const coasts: Drawing = (pen) => {
  for (const coast of COASTS) pen.curve(coast.map(placed), { ink: COAST, width: 0.5, shake: 0.7 });
  // the sea, here and there
  for (const [x, y] of [[92, 88], [118, 104], [150, 158], [178, 142], [271, 104], [170, 172], [-22, 150], [304, 120], [96, 205], [170, 235], [30, 262], [122, 292]]) wave(pen, x, y);
  // which way's north
  const [cx, cy] = [270, 20];
  pen.line([cx, cy + 9], [cx, cy - 8], { ink: COAST, width: 0.5 }).line([cx - 6, cy + 1], [cx + 6, cy + 1], { ink: FAINT, width: 0.5 });
  pen.zigzag([[cx - 2.4, cy - 4.4], [cx, cy - 8.4], [cx + 2.4, cy - 4.4]], { ink: COAST, width: 0.5 });
  pen.zigzag([[cx - 1.7, cy - 10.6], [cx - 1.7, cy - 15], [cx + 1.7, cy - 10.8], [cx + 1.7, cy - 15.2]], { ink: COAST, width: 0.5 });
  // a boat, on its way over
  const [bx, by] = [170, 124];
  pen.curve([[bx - 7, by], [bx - 5, by + 3.4], [bx, by + 4.2], [bx + 5, by + 3.4], [bx + 7.4, by - 0.4], [bx, by + 0.4], [bx - 7, by]], { ink: COAST, width: 0.5, shake: 0.4 });
  pen.line([bx, by], [bx, by - 13], { ink: COAST, width: 0.5, shake: 0.4 });
  pen.zigzag([[bx + 1, by - 12.4], [bx + 6.4, by - 2.4], [bx + 1, by - 2.2]], { ink: COAST, width: 0.5 });
  pen.zigzag([[bx - 1, by - 10], [bx - 5, by - 2.4], [bx - 1, by - 2.2]], { ink: COAST, width: 0.5 });
  wave(pen, bx - 11, by + 7, 15);
};

/** round where somewhere is, twice */
export const ring =
  (at: Pt): Drawing =>
  (pen) => {
    pen.oval(at[0], at[1], 2.6, 2.4, { turns: 2.1, width: 0.7 });
  };

/** a smooth curve through some points, as a great many close together */
const curved = (points: readonly Pt[]): Pt[] =>
  points.flatMap((b, i) => {
    const c = points[i + 1];
    if (!c) return [b];
    const [a, d] = [points[i - 1] ?? b, points[i + 2] ?? c];
    return Array.from({ length: 24 }, (_, k): Pt => {
      const t = k / 24;
      const on = (j: 0 | 1) =>
        0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
      return [on(0), on(1)];
    });
  });

/** `far` along them */
function pointAt(all: readonly Pt[], far: number): Pt {
  let left = far;
  for (let i = 1; i < all.length; i++) {
    const [[ax, ay], [bx, by]] = [all[i - 1], all[i]];
    const long = Math.hypot(bx - ax, by - ay);
    if (left <= long) return [ax + ((bx - ax) * left) / (long || 1), ay + ((by - ay) * left) / (long || 1)];
    left -= long;
  }
  return all[all.length - 1];
}

/** from there to its photo: a dashed line, not to be taken for a coast */
export const tie =
  (...points: readonly Pt[]): Drawing =>
  (pen) => {
    const [dash, gap] = [2.6, 1.9];
    const all = curved(points);
    let [at, from] = [0, 0];
    for (let i = 1; i < all.length; i++) {
      at += Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]);
      if (at - from < dash && i < all.length - 1) continue;
      pen.curve([pointAt(all, from), pointAt(all, at)], { ink: "rgb(255 255 255 / 0.85)", width: 0.6, shake: 0.3 });
      from = at + gap;
    }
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

/** what's printed on the back of it, a column's worth (72 by 180): the sea */
export const reverse: Drawing = (pen) => {
  for (let row = 0; row < 13; row++) for (let x = row % 2 ? -9 : 3; x < 72; x += 24) wave(pen, x, 8 + row * 14, 9, "rgb(255 255 255 / 0.17)");
};

/** what's on the front of it folded up: a compass rose, in 200 by 250 */
export const cover: Drawing = (pen) => {
  const [cx, cy] = [100, 104];
  const at = (turn: number, r: number): Pt => [cx + Math.sin((turn * Math.PI) / 4) * r, cy - Math.cos((turn * Math.PI) / 4) * r];
  pen.oval(cx, cy, 57, 57, { turns: 1.1, width: 2 });
  pen.oval(cx, cy, 50, 50, { turns: 1.05, width: 1.2, ink: FAINT });
  // the points between, behind the four
  for (const n of [1, 3, 5, 7]) pen.zigzag([at(n - 0.42, 19), at(n, 42), at(n + 0.42, 19)], { width: 1.6, ink: COAST });
  for (const n of [0, 2, 4, 6]) {
    const [tip, one, other] = [at(n, 74), at(n - 1, 17), at(n + 1, 17)];
    // (the half of each that's turned from the light is shaded in)
    const side = (px: number, py: number, [ax, ay]: Pt, [bx, by]: Pt) => (bx - ax) * (py - ay) - (by - ay) * (px - ax);
    const inside = (x: number, y: number) => side(x, y, [cx, cy], tip) > 0 && side(x, y, tip, other) > 0 && side(x, y, other, [cx, cy]) > 0;
    pen.scribble({ x: cx - 76, y: cy - 76, w: 152, h: 152, inside }, { gap: 3.2, slope: 0.9, ink: "var(--glow)", width: 1.8 });
    pen.zigzag([[cx, cy], one, tip, other, [cx, cy], tip], { width: 2.2 });
  }
  pen.zigzag([[94, 22], [94, 6], [106, 21], [106, 5]], { width: 2.2 });
};

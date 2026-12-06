/**
 * "Lotus pond": the résumé standing at the edge of a pond at night, reeds
 * and cattails up both sides, its reflection broken up in the water below,
 * pads and buds along the water's edge. The links are three lily pads out on
 * the water, each with the hero's own lotus on it — a bud that opens, frame
 * by frame, when it's hovered.
 */

import { LOTUS_FRAMES } from "../../desk/lotusFrames";
import { Canvas, noise, wander, type Pad } from "./canvas";

/** rows of water drawn under the résumé */
export const WATER = 76;
/** the water's edge, rows under the résumé's foot */
export const SHORE = 3;

export const POND_PAD: Pad = { t: 4, r: 20, b: SHORE + WATER, l: 20 };

/* ── the lotus, from the hero's frames ─────────────────────────────────── */

/** the part of each hero frame with the flower and its stem: bud → bloom */
const CROP = { x: 72, y: 6, w: 38, h: 39 };
export const LOTUS = LOTUS_FRAMES.map((rows) =>
  rows.slice(CROP.y, CROP.y + CROP.h).map((row) => row.slice(CROP.x, CROP.x + CROP.w)),
);
export const LOTUS_W = CROP.w;
export const LOTUS_H = CROP.h;
/** the stem's middle column in the crop, where it meets its pad */
export const LOTUS_STEM = 21;

/** a lily pad seen low across the water: a flat oval with its notch */
export function lilyPad(w: number, h: number, seed: number): string[] {
  const c = new Canvas(w, h, { t: 0, r: 0, b: 0, l: 0 });
  const mx = (w - 1) / 2;
  const my = (h - 1) / 2;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const d = ((x - mx) / (w / 2)) ** 2 + ((y - my) / (h / 2)) ** 2;
      if (d > 1) continue;
      // the notch, a wedge cut toward us
      if (y > my && Math.abs(x - mx - w * 0.12) < (y - my) * 0.9) continue;
      const rim = d > 0.72;
      const top = y < my;
      let l = rim ? (top ? "a" : "b") : top ? "m" : "d";
      if (!rim && noise(seed, x, y) < 0.06) l = "c";
      c.put(x, y, l);
    }
  }
  return c.toRows();
}

/* ── the frame: reeds, the shore, the water ────────────────────────────── */

/** a reed with a long leaf, rooted at (x, base), `h` tall, leaning `lean`
 *  pixels over its height; a cattail at its top if `tail`. Its leaf curves
 *  out toward `away` (−1 left, 1 right), never in over the résumé. */
function reed(
  c: Canvas,
  x: number,
  base: number,
  h: number,
  lean: number,
  tail: boolean,
  away: -1 | 1,
  seed: number,
) {
  let top = { x, y: base };
  for (let j = 0; j < h; j++) {
    const px = x + Math.round((lean * j) / h);
    const y = base - j;
    c.put(px, y, noise(seed, j) < 0.2 ? "m" : "b");
    top = { x: px, y };
  }
  if (tail) {
    // the head: a fat bronze sausage with a spike, lit down its left side
    for (let j = 0; j < 9; j++) {
      const y = top.y + 2 + j;
      c.put(top.x - 1, y, j === 0 || j === 8 ? "b" : "y");
      c.put(top.x, y, "z");
      c.put(top.x + 1, y, j === 0 || j === 8 ? "b" : "z");
    }
    c.put(top.x, top.y - 1, "b");
    c.put(top.x, top.y - 2, "b");
  }
  // a long leaf peeling off low down, curving out
  const dir = away;
  const len = Math.round(h * 0.55);
  for (let j = 0; j < len; j++) {
    const t = j / len;
    const lx = x + dir * Math.round(t * t * len * 0.45);
    const ly = base - Math.round(len * 0.25) - j;
    c.put(lx, ly, t > 0.85 ? "d" : "m");
  }
}

export function paintPond({ cols: C, rows: R }: { cols: number; rows: number }) {
  const c = new Canvas(C, R, POND_PAD);
  const shore = R + SHORE;

  // the reflection: the white page, broken into wavering bars that thin out
  // and darken as they go down
  const depth = Math.round(WATER * 0.5);
  for (let j = 0; j < depth; j++) {
    const y = shore + 2 + j;
    if (j % 2 === 1) continue;
    const t = j / depth;
    const letter = t < 0.25 ? "m" : t < 0.6 ? "b" : "d";
    const sway = Math.round(wander(j, 4) * 2);
    let x = sway;
    while (x < C + sway) {
      const run = 6 + Math.floor(noise(9, j, x) * (30 - t * 22));
      const gap = 1 + Math.floor(noise(10, j, x) * (2 + t * 10));
      for (let i = 0; i < run && x + i < C + sway; i++) c.put(x + i, y, letter);
      x += run + gap;
    }
  }
  // ripples across the open water
  for (let y = shore + 2; y < shore + WATER; y++) {
    for (let x = -18; x < C + 18; x += 3) {
      if (noise(13, x, y) > 0.012) continue;
      const len = 3 + Math.floor(noise(14, x, y) * 6);
      for (let i = 0; i < len; i++) if (c.get(x + i, y) === ".") c.put(x + i, y, "c");
    }
  }

  // reeds up both sides, rooted at the shore
  const left = [-17, -14, -12, -9, -7, -4, -2];
  const right = [C + 1, C + 3, C + 6, C + 8, C + 11, C + 13, C + 16];
  left.forEach((x, i) => {
    const h = Math.round(R * (0.32 + noise(21, i) * 0.45));
    reed(c, x, shore, h, Math.min(0, Math.round((noise(22, i) - 0.6) * 6)), i % 3 === 1, -1, 30 + i);
  });
  right.forEach((x, i) => {
    const h = Math.round(R * (0.3 + noise(23, i) * 0.45));
    reed(c, x, shore, h, Math.max(0, Math.round((noise(24, i) - 0.4) * 6)), i % 3 === 0, 1, 40 + i);
  });

  // the water's edge across the front of the résumé's foot
  for (let x = -20; x < C + 20; x++) c.put(x, shore, noise(15, x) < 0.3 ? "c" : "d");

  // pads and a couple of buds along it
  c.stand(lilyPad(22, 5, 1), 4, shore + 3);
  c.stand(lilyPad(14, 4, 2), 24, shore + 4);
  c.stand(lilyPad(18, 5, 3), C - 26, shore + 3);
  // a bud either side, out in the reeds (the crop's flower is at its middle)
  c.stamp(LOTUS[1], -10 - LOTUS_STEM, shore - LOTUS_H + 2);
  c.stamp(LOTUS[0], C + 9 - LOTUS_STEM, shore - LOTUS_H + 2);
  return c.toRows();
}

/** the water the page across, behind the résumé's own patch of pond */
export function paintWater({ cols, rows }: { cols: number; rows: number }) {
  const c = new Canvas(cols, rows, { t: 0, r: 0, b: 0, l: 0 });
  c.rect(0, 0, cols, 1, "d");
  c.rect(0, 1, cols, rows - 1, "k");
  for (let y = 2; y < rows; y++) {
    for (let x = 0; x < cols; x += 3) {
      if (noise(17, x, y) > 0.01) continue;
      const len = 3 + Math.floor(noise(18, x, y) * 6);
      c.rect(x, y, len, 1, "e");
    }
  }
  return c.toRows();
}

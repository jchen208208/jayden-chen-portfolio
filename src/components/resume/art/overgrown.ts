/**
 * "Overgrown monitor": the forest has taken one of the desk's monitors. The
 * résumé is on its glass, in the desk screens' bezel — lit rim top and left,
 * shadow rim bottom and right, a recess round the glass — with moss creeping
 * over it from the top-left, a vine hanging off the top-right, and mushrooms
 * on its top edge and its foot.
 */

import { Canvas, wander, type Pad } from "./canvas";
import { clump, lit, mossAlong } from "./sprites";

/** the bezel's depth round the sides and top */
const BEZEL = 5;
/** the bezel's depth under the glass, the chin */
const CHIN = 9;
const NECK = { w: 14, h: 8 };
const FOOT = { w: 52, h: 3 };

export const OVERGROWN_PAD: Pad = { t: 18, r: 14, b: CHIN + NECK.h + FOOT.h, l: 10 };

/** a leaf on the vine, pointing out to the right or the left */
const LEAF_R = ["am", "mb"];
const LEAF_L = ["ma", "bm"];

export function paintOvergrown({ cols: C, rows: R }: { cols: number; rows: number }) {
  const c = new Canvas(C, R, OVERGROWN_PAD);
  const x0 = -BEZEL;
  const y0 = -BEZEL;
  const x1 = C - 1 + BEZEL;
  const y1 = R - 1 + CHIN;

  // the bezel
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (x >= 0 && x < C && y >= 0 && y < R) continue;
      if ((x === x0 || x === x1) && (y === y0 || y === y1)) continue;
      const recess =
        ((x === -1 || x === C) && y >= -1 && y <= R) || ((y === -1 || y === R) && x >= -1 && x <= C);
      c.put(x, y, y === y0 || x === x0 ? "a" : y === y1 || x === x1 ? "b" : recess ? "k" : "e");
    }
  }
  // the power light, on the chin's right
  c.rect(C - 9, R + 4, 3, 1, "x");

  // the stand: a neck in the chin's shadow, and a foot
  const mid = Math.floor(C / 2);
  const nx = mid - NECK.w / 2;
  for (let y = 0; y < NECK.h; y++) {
    for (let x = 0; x < NECK.w; x++) {
      c.put(nx + x, y1 + 1 + y, y === 0 ? "k" : x === 0 ? "a" : x === NECK.w - 1 ? "b" : "e");
    }
  }
  const fx = mid - FOOT.w / 2;
  const fy = y1 + 1 + NECK.h;
  for (let y = 0; y < FOOT.h; y++) {
    for (let x = 0; x < FOOT.w; x++) {
      if ((x === 0 || x === FOOT.w - 1) && y !== 1) continue;
      c.put(fx + x, fy + y, y === 0 ? "a" : y === FOOT.h - 1 ? "b" : "e");
    }
  }

  // moss from the top-left corner, along the top and down the left side
  mossAlong(c, Math.round(C * 0.55), (t, j) => [x0 + 1 + t, y0 + 1 + j], 11);
  mossAlong(c, Math.round(R * 0.5), (t, j) => [x0 + 1 + j, y0 + 1 + t], 23);
  // a little round the bottom-right corner, and on the foot's left end
  mossAlong(c, Math.round(C * 0.18), (t, j) => [x1 - 1 - t, y1 - 1 + j], 37);
  mossAlong(c, Math.round(R * 0.08), (t, j) => [x1 - 1 + j, y1 - 1 - t], 41);
  mossAlong(c, Math.round(FOOT.w * 0.4), (t, j) => [fx + 1 + t, fy + Math.max(0, j)], 53);

  // the vine: resting along the top from the right corner, over the corner,
  // then hanging down the side
  const drape = Math.round(C * 0.22);
  const rest = y0 - 1;
  let py = rest;
  for (let i = 0; i <= drape; i++) {
    const x = x1 + 1 - i;
    const y = rest - (wander(i, 5) > 0.35 ? 1 : 0);
    c.put(x, y, "b");
    if (y !== py) c.put(x + 1, y, "b");
    py = y;
    if (i % 6 === 3) c.stamp(i % 12 === 3 ? LEAF_R : LEAF_L, x - 1, y - 2);
  }
  c.put(x1 + 2, rest + 1, "b");
  const hang = Math.round(R * 0.48);
  let px = x1 + 3;
  for (let i = 0; i < hang; i++) {
    const x = x1 + 3 + Math.round((wander(i, 9) - wander(0, 9)) * 1.6);
    const y = rest + 2 + i;
    c.put(x, y, "b");
    if (x !== px) c.put(px, y, "b");
    px = x;
    if (i % 7 === 4) c.stamp(i % 14 === 4 ? LEAF_R : LEAF_L, i % 14 === 4 ? x + 1 : x - 2, y);
  }
  // its tip
  c.stamp(LEAF_L, px - 1, rest + 2 + hang);

  // mushrooms on the top edge, in the moss
  c.stand(
    lit(clump([{ size: "l", x: 0, stem: 4 }, { size: "s", x: 6, stem: 2 }, { size: "m", x: 9, stem: 1 }])),
    x0 + 6,
    y0,
  );
  // and on the foot
  c.stand(lit(clump([{ size: "m", x: 0, stem: 3 }, { size: "s", x: 5, stem: 1 }])), fx + 3, fy);

  return c.toRows();
}

/* ── the keys ──────────────────────────────────────────────────────────── */

export const KEY = { w: 38, h: 13 };
/** where a key's face is, for its label */
export const KEY_FACE = { x: 2, y: 1, w: KEY.w - 4, h: KEY.h - 4 };

/** a blank key, seen from the front and a little above: the base, and the
 *  face set back on it, lit like everything on the desk */
export function keycap(): string[] {
  const { w, h } = KEY;
  const c = new Canvas(w, h, { t: 0, r: 0, b: 0, l: 0 });
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if ((x === 0 || x === w - 1) && (y === 0 || y === h - 1)) continue;
      c.put(x, y, x === 0 || y === 0 ? "m" : x === w - 1 || y === h - 1 ? "b" : "e");
    }
  }
  const f = KEY_FACE;
  for (let y = 0; y < f.h; y++) {
    for (let x = 0; x < f.w; x++) {
      if ((x === 0 || x === f.w - 1) && (y === 0 || y === f.h - 1)) continue;
      c.put(f.x + x, f.y + y, x === 0 || y === 0 ? "a" : x === f.w - 1 || y === f.h - 1 ? "d" : "c");
    }
  }
  return c.toRows();
}

/** what sprouts from the back of each key */
export const KEY_SPROUTS = [
  clump([{ size: "m", x: 0, stem: 7 }, { size: "s", x: 5, stem: 4 }]),
  clump([{ size: "s", x: 0, stem: 4 }, { size: "l", x: 3, stem: 6 }, { size: "s", x: 10, stem: 3 }]),
  clump([{ size: "l", x: 0, stem: 5 }, { size: "m", x: 7, stem: 7 }]),
];

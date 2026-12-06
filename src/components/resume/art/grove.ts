/**
 * "Mushroom grove": a forest floor at night. The résumé in a frame of four
 * logs — bark with its grain and knots, the long ones crossing past the
 * corners and showing their end grain — moss along the top, mushrooms on it,
 * standing in the grass. The links are mossy boulders on the ground below,
 * each with a clump of mushrooms that come up when it's hovered.
 */

import { Canvas, noise, type Pad } from "./canvas";
import { clump, grass, lit, mossAlong } from "./sprites";

/** a log's thickness */
const LOG = 7;
/** how far the long logs run past the corners */
const PAST = 6;
/** how far the side logs run past the long ones, top and bottom */
const SIDE_PAST = 3;

export const GROVE_PAD: Pad = { t: LOG + SIDE_PAST + 12, r: LOG + PAST + 3, b: LOG + SIDE_PAST + 2, l: LOG + PAST + 3 };

/** a log's shading across its thickness, lit side first */
const ACROSS = ["a", "m", "d", "e", "e", "e", "b"];

/** a log's end, sawn: bark round light wood, a ring, the heart */
const END = [".bbbbb.", "bmmmmmb", "bmcccmb", "bmcdcmb", "bmcccmb", "bmmmmmb", ".bbbbb."];

/** a log lying along x from x0 to x1, its top on row y */
function logAcross(c: Canvas, x0: number, x1: number, y: number, seed: number) {
  for (let x = x0; x <= x1; x++) {
    for (let j = 0; j < LOG; j++) {
      // its ends rounded off
      if ((x === x0 || x === x1) && (j === 0 || j === LOG - 1)) continue;
      let l = ACROSS[j];
      // the bark's grain: short dark runs along it
      if (j >= 2 && j <= 5 && noise(seed, Math.floor(x / 5), j) < 0.3 && noise(seed, x, j) < 0.8) l = j === 2 ? "c" : "k";
      c.put(x, y + j, l);
    }
  }
  // knots
  for (let x = x0 + 8; x < x1 - 8; x += 9) {
    if (noise(seed, x, 7) > 0.28) continue;
    c.rect(x - 1, y + 3, 4, 2, "b");
    c.rect(x, y + 3, 2, 2, "k");
  }
}

/** a log standing along y from y0 to y1, its left side on column x */
function logDown(c: Canvas, x: number, y0: number, y1: number, seed: number) {
  for (let y = y0; y <= y1; y++) {
    for (let i = 0; i < LOG; i++) {
      if ((y === y0 || y === y1) && (i === 0 || i === LOG - 1)) continue;
      let l = ACROSS[i];
      if (i >= 2 && i <= 5 && noise(seed, i, Math.floor(y / 5)) < 0.3 && noise(seed, i, y) < 0.8) l = i === 2 ? "c" : "k";
      c.put(x + i, y, l);
    }
  }
  for (let y = y0 + 10; y < y1 - 10; y += 11) {
    if (noise(seed, 7, y) > 0.3) continue;
    c.rect(x + 2, y - 1, 2, 4, "b");
    c.rect(x + 2, y, 2, 2, "k");
  }
}

export function paintGrove({ cols: C, rows: R }: { cols: number; rows: number }) {
  const c = new Canvas(C, R, GROVE_PAD);
  // the sides first: the long logs lie over them
  logDown(c, -LOG, -LOG - SIDE_PAST, R + LOG - 1 + SIDE_PAST, 3);
  logDown(c, C, -LOG - SIDE_PAST, R + LOG - 1 + SIDE_PAST, 7);
  logAcross(c, -LOG - PAST, C + LOG - 1 + PAST, -LOG, 11);
  logAcross(c, -LOG - PAST, C + LOG - 1 + PAST, R, 13);
  // their sawn ends
  for (const y of [-LOG, R]) {
    c.stamp(END, -LOG - PAST, y);
    c.stamp(END, C + PAST, y);
  }

  // moss along the top log, thick from the left, and a patch at the right
  mossAlong(c, Math.round(C * 0.6), (t, j) => [-LOG - PAST + 4 + t, -LOG + j], 19);
  mossAlong(c, Math.round(C * 0.2), (t, j) => [C + PAST - t, -LOG + j], 29);

  // mushrooms on the top log, in the moss
  c.stand(
    lit(clump([{ size: "m", x: 0, stem: 2 }, { size: "l", x: 4, stem: 5 }, { size: "s", x: 11, stem: 1 }])),
    -LOG + 6,
    -LOG - 1,
  );
  c.stand(lit(clump([{ size: "s", x: 0, stem: 3 }, { size: "m", x: 3, stem: 1 }])), C - 22, -LOG - 1);

  // the ground it stands on, and the grass in front of the bottom log
  const ground = R + LOG + SIDE_PAST;
  for (let x = -LOG - PAST - 3; x <= C + LOG + PAST + 2; x++) c.put(x, ground, "d");
  c.stand(grass(C + 2 * (LOG + PAST) + 6, 5, 41, 0.5), -LOG - PAST - 3, ground - 1);

  return c.toRows();
}

/* ── the boulders ──────────────────────────────────────────────────────── */

export const STONE = { w: 40, h: 15 };

/** the top of the boulder at column x, for the mushrooms to stand on */
export function stoneTop(x: number) {
  const { w, h } = STONE;
  const t = Math.abs((x + 0.5 - w / 2) / (w / 2));
  return Math.round((h - 1) * (1 - Math.pow(Math.max(0, 1 - t ** 2.4), 1 / 2.4)) * 0.85);
}

/** a boulder, rounded on top and flat underneath, lit from the upper left,
 *  with moss over its crown */
export function stone(seed: number): string[] {
  const { w, h } = STONE;
  const c = new Canvas(w, h, { t: 0, r: 0, b: 0, l: 0 });
  for (let x = 0; x < w; x++) {
    const top = stoneTop(x);
    for (let y = top; y < h; y++) {
      const edge = y === top;
      const left = x === 0 || stoneTop(x - 1) > y;
      const right = x === w - 1 || stoneTop(x + 1) > y;
      let l = "e";
      if (y === h - 1) l = "b";
      else if (edge || left) l = x < w * 0.6 ? "a" : "m";
      else if (right) l = "b";
      else if (x / w + y / h > 1.3) l = "d";
      else if (noise(seed, x, y) < 0.05) l = "c";
      c.put(x, y, l);
    }
  }
  // moss over the crown
  for (let x = 4; x < w - 5; x++) {
    const top = stoneTop(x);
    const deep = 2 + Math.round(noise(seed, x, 1) * 2);
    for (let j = 0; j < deep; j++) c.put(x, top + j, j === 0 ? (noise(seed, x, 2) < 0.15 ? "z" : "m") : noise(seed, x, j) < 0.5 ? "b" : "d");
    if (noise(seed, x, 3) < 0.3) c.put(x, top - 1, "m");
  }
  return c.toRows();
}

/** each boulder's mushrooms, and where along it they stand */
export const STONE_SPROUTS = [
  { at: 9, rows: clump([{ size: "m", x: 0, stem: 6 }, { size: "s", x: 5, stem: 3 }, { size: "s", x: 9, stem: 5 }]) },
  { at: 22, rows: clump([{ size: "s", x: 0, stem: 3 }, { size: "l", x: 3, stem: 7 }]) },
  { at: 12, rows: clump([{ size: "l", x: 0, stem: 6 }, { size: "m", x: 7, stem: 3 }]) },
];

/**
 * "Desk planters": the desk's plants, outdoors. The résumé is a seed packet
 * — a paper envelope with a crimped, heat-sealed top and a clear window —
 * staked in a planter box of soil. The links are three small pots on a
 * shelf, holding the desk's snake plant, its cactus, and a mushroom log; each
 * grows up out of its pot when it's hovered.
 */

import { Canvas, noise, type Pad } from "./canvas";

/** the packet's paper round the window */
const BAND = 8;
/** the crimped strip along its top, and the teeth over it */
const CRIMP = 4;
const TEETH = 2;
/** the stake under it, and the planter box it's stuck in */
const STAKE = 9;
const BOX = 11;

export const PLANTERS_PAD: Pad = { t: BAND + CRIMP + TEETH + 1, r: BAND + 8, b: BAND + STAKE + BOX + 1, l: BAND + 8 };

/** a two-leaf seedling, in the box */
const SEEDLING = ["z..z", "mbbm", ".bm.", "..b.", "..b."];

/** the little sprout printed on the packet */
const PRINT = [".zz..", "zzy.z", ".yzzy", "..y..", "..y.."];

export function paintPlanters({ cols: C, rows: R }: { cols: number; rows: number }) {
  const c = new Canvas(C, R, PLANTERS_PAD);
  const top = -BAND - CRIMP;
  const x0 = -BAND;
  const x1 = C - 1 + BAND;
  const y1 = R - 1 + BAND;

  // the stake, behind the packet, down into the box
  const sx = Math.floor(C / 2) - 2;
  for (let y = y1 - 4; y <= y1 + STAKE + 3; y++) {
    for (let i = 0; i < 4; i++) c.put(sx + i, y, i === 0 ? "a" : i === 3 ? "b" : "m");
  }

  // the packet: paper round the window, lit top-left
  for (let y = top; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (x >= 0 && x < C && y >= 0 && y < R) continue;
      let l = "d";
      if (y === top || x === x0) l = "m";
      else if (y === y1 || x === x1) l = "b";
      else if (y < top + CRIMP) l = (x - x0) % 2 === 0 ? "c" : "d"; // the crimp
      else if (y === top + CRIMP) l = "b";
      c.put(x, y, l);
    }
  }
  // the window's edge: a thin dark line round the résumé
  for (let x = -1; x <= C; x++) {
    c.put(x, -1, "k");
    c.put(x, R, "k");
  }
  for (let y = -1; y <= R; y++) {
    c.put(-1, y, "k");
    c.put(C, y, "k");
  }
  // the crimped teeth along its top edge
  for (let x = x0; x <= x1; x++) {
    if ((x - x0) % 3 === 1) c.put(x, top - 1, "m");
    if ((x - x0) % 3 !== 2) c.put(x, top - 1 + ((x - x0) % 3 === 1 ? 0 : 1), "m");
  }
  // the printed sprout, top left
  c.stamp(PRINT, x0 + 6, top + CRIMP + 2);

  // the planter box: a long trough of boards, soil showing over its rim
  const bx0 = x0 - 4;
  const bx1 = x1 + 4;
  const by = y1 + STAKE + 1;
  for (let x = bx0; x <= bx1; x++) {
    // the soil, a little heaped
    c.put(x, by - 1, noise(3, x) < 0.5 ? "c" : "e");
    if (noise(4, x) < 0.25) c.put(x, by - 2, "e");
    for (let j = 0; j < BOX; j++) {
      const edge = x === bx0 || x === bx1;
      let l = j === 0 ? "a" : j === 1 ? "m" : j === BOX - 1 ? "b" : "e";
      if (edge && j > 0) l = x === bx0 ? "a" : "b";
      if (!edge && j > 1 && j < BOX - 1 && (j - 2) % 4 === 3) l = "k"; // the seams between boards
      c.put(x, by + j, l);
    }
  }
  // seedlings coming up at its ends
  for (const x of [bx0 + 5, bx0 + 13, bx1 - 9, bx1 - 18]) c.stand(SEEDLING, x, by - 1);

  return c.toRows();
}

/* ── the pots ──────────────────────────────────────────────────────────── */

export const POT = { w: 30, h: 13, rim: 3 };

/** a small pot, the desk plant's in miniature: a rim over a tapering body,
 *  lit down its left */
export function pot(): string[] {
  const { w, h, rim } = POT;
  const c = new Canvas(w, h, { t: 0, r: 0, b: 0, l: 0 });
  for (let y = 0; y < h; y++) {
    const inset = y < rim ? 0 : 1 + Math.floor(((y - rim) * 3) / (h - rim));
    for (let x = inset; x < w - inset; x++) {
      let l = "e";
      if (y === 0) l = "a";
      else if (y === rim - 1 || y === h - 1) l = "b";
      else if (x === inset) l = "a";
      else if (x === w - 1 - inset) l = "b";
      else if (y >= rim && x > w * 0.7) l = "k";
      c.put(x, y, l);
    }
  }
  return c.toRows();
}

/** rows of each plant kept under the soil until it's hovered */
export const RISE = 5;

/** the snake plant: stiff upright leaves with pale margins, banded across */
function snakePlant(): string[] {
  const leaves = [
    { x: 1, h: 17, lean: -1 },
    { x: 5, h: 22, lean: 0 },
    { x: 10, h: 19, lean: 1 },
    { x: 14, h: 14, lean: 1 },
  ];
  const H = 22 + RISE;
  const c = new Canvas(19, H, { t: 0, r: 0, b: 0, l: 0 });
  for (const { x, h, lean } of leaves) {
    for (let j = 0; j < h + RISE; j++) {
      const y = H - 1 - j;
      const left = x + Math.round((lean * j) / 14);
      const fromTip = h + RISE - 1 - j;
      const w = fromTip < 1 ? 1 : fromTip < 3 ? 2 : 3;
      for (let i = 0; i < w; i++) {
        const l = i === 0 ? "z" : i === w - 1 && w > 1 ? "b" : (y + x) % 4 === 0 ? "c" : "e";
        c.put(left + i, y, l);
      }
    }
  }
  return c.toRows();
}

/** the desk's cactus (`scripts/desk-pixels.mjs --dump cactus`, above its
 *  pot), with a flower that brightens with the link */
function cactus(): string[] {
  return [
    ".......uq.........",
    "......uqqr........",
    ".......aaaa.......",
    ".......accb.......",
    ".......babc...aa..",
    "......aeeeea.aeb..",
    "..aa.beecceb.aeeb.",
    "..aea.aecceebeeb..",
    ".beeb.aecceb.aeb..",
    "..aeb.aecceb.aeb..",
    "..aeebeeccebbeeb..",
    "..aeeeaeccebcbb...",
    "..aeeeaecceb......",
    "...abbaecceeb.....",
    "......aecceb......",
    "......aecceb......",
    "......aecceb......",
    "......aecceb......",
    "......aecceb......",
  ];
}

/** a mossy log with mushrooms on it */
function mushroomLog(): string[] {
  return [
    "...uuq.........uq.....",
    "..uuqqq.......uqqq....",
    "..qqqqq........rr.....",
    "...rrr....uq...ab.....",
    "...amb...uqqq..ab.....",
    "...amb....rr...ab.....",
    ".bmmmmmmmmabmmmmmmmmb.",
    "bmcdcmeeeeeeeeceeeeeeb",
    "bmdcdmeceeeeeeeeeceeeb",
    "bmcdcmeeeeeceeeeeeeeeb",
    ".bmmmbbbbbbbbbbbbbbbb.",
    ".....................",
    ".....................",
  ].map((r) => r.padEnd(22, "."));
}

export const PLANTS = [snakePlant(), cactus(), mushroomLog()];

/** the shelf the pots stand on */
export function shelf(w: number): string[] {
  const c = new Canvas(w, 4, { t: 0, r: 0, b: 0, l: 0 });
  for (let x = 0; x < w; x++) {
    c.put(x, 0, "a");
    c.put(x, 1, "e");
    c.put(x, 2, "e");
    c.put(x, 3, "b");
  }
  return c.toRows();
}

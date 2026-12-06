/**
 * "Trailhead board": the résumé pinned to a trailhead's notice board — a
 * backing of planks in a trim, a little shingled roof, two posts down to the
 * ground, thumbtacks in the light at its corners — with the desk lamp hung
 * off the eave as a camp lantern. Under it a signpost points the way: one
 * arrow sign per link, mushrooms at its foot.
 */

import { Canvas, noise, type Pad } from "./canvas";
import { GROUND_SOIL, clump, grass } from "./sprites";

/** the planks showing round the résumé, and the trim round them */
const MARGIN = 5;
const TRIM = 3;
const EDGE = MARGIN + TRIM;
/** the roof's rise over the board, and how far its eaves overhang */
const ROOF_H = 13;
const EAVE = 9;
/** rows from the board's foot to the ground, where the signpost stands */
export const ZONE = 52;

export const TRAILHEAD_PAD: Pad = {
  t: EDGE + ROOF_H + 2,
  r: EDGE + EAVE + 8,
  // down to the ground, and the soil under it
  b: EDGE + ZONE + GROUND_SOIL,
  l: EDGE + EAVE + 2,
};

/** the board's foot and the ground, in the résumé's rows */
export const boardFoot = (R: number) => R + EDGE;
export const groundRow = (R: number) => R + EDGE + ZONE - 1;

const TACK = ["vx.", "xxy", ".yy"];

const LANTERN = [
  "...bb...",
  "..b..b..",
  "..bmmb..",
  ".bmaamb.",
  "bmmmmmmb",
  ".e....e.",
  ".exvvxe.",
  ".exvnxe.",
  ".evnnve.",
  ".exvvxe.",
  ".eyxxye.",
  "bmmmmmmb",
  ".bbbbbb.",
];

export function paintTrailhead({ cols: C, rows: R }: { cols: number; rows: number }) {
  const c = new Canvas(C, R, TRAILHEAD_PAD);
  const x0 = -EDGE;
  const y0 = -EDGE;
  const x1 = C - 1 + EDGE;
  const y1 = R - 1 + EDGE;

  // the posts, from under the board to the ground
  const ground = groundRow(R);
  for (const px of [6, C - 11]) {
    for (let y = y1 + 1; y <= ground; y++) {
      for (let i = 0; i < 5; i++) c.put(px + i, y, i === 0 ? "a" : i === 4 ? "b" : i === 1 ? "m" : "e");
    }
    // a bolt through each, under the board
    c.put(px + 2, y1 + 3, "k");
  }

  // the backing: upright planks, a seam every 14, grain down them
  for (let y = y0 + TRIM; y <= y1 - TRIM; y++) {
    for (let x = x0 + TRIM; x <= x1 - TRIM; x++) {
      if (x >= 0 && x < C && y >= 0 && y < R) continue;
      const k = (x - x0 - TRIM) % 14;
      let l = k === 0 ? "k" : k === 1 ? "d" : "e";
      if (l === "e" && noise(5, x, Math.floor(y / 4)) < 0.12) l = "c";
      c.put(x, y, l);
    }
  }
  // the trim round it
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const d = Math.min(x - x0, y - y0, x1 - x, y1 - y);
      if (d >= TRIM) continue;
      const outerLit = x - x0 === d || y - y0 === d;
      c.put(x, y, d === 0 ? (outerLit ? "a" : "b") : d === 1 ? "e" : "c");
    }
  }

  // the roof: a shallow gable, eaves past the board, in courses of shingles
  const rx0 = x0 - EAVE;
  const rx1 = x1 + EAVE;
  const peak = (rx0 + rx1) / 2;
  const half = (rx1 - rx0) / 2;
  const eaveY = y0 - 1;
  for (let x = rx0; x <= rx1; x++) {
    const top = eaveY - Math.round(ROOF_H * (1 - Math.abs(x - peak) / half));
    for (let y = top; y <= eaveY; y++) {
      const fromEave = eaveY - y;
      let l: string;
      if (y === top) l = "a";
      else if (fromEave <= 1) l = fromEave === 0 ? "b" : "e"; // the fascia board
      else {
        const course = Math.floor((fromEave - 2) / 3);
        const inCourse = (fromEave - 2) % 3;
        const breakAt = (x + course * 4) % 8 === 0;
        l = inCourse === 2 ? "b" : breakAt ? "k" : inCourse === 1 ? "m" : "d";
      }
      c.put(x, y, l);
    }
  }
  // the shadow the roof casts on the board's top
  for (let x = x0 + 1; x < x1; x++) c.put(x, y0, "b");

  // the lantern, hung from the right eave
  const lx = x1 + EAVE - 7;
  for (let y = eaveY + 1; y < eaveY + 4; y++) c.put(lx + 3, y, "b");
  c.stamp(LANTERN, lx, eaveY + 3);

  // thumbtacks in the résumé's corners
  c.stamp(TACK, 3, 3);
  c.stamp(TACK, C - 6, 3);
  c.stamp(TACK, 3, R - 6);
  c.stamp(TACK, C - 6, R - 6);

  // grass round the posts' feet
  c.stand(grass(14, 4, 7, 0.6), 2, ground - 1);
  c.stand(grass(14, 4, 9, 0.6), C - 15, ground - 1);

  return c.toRows();
}

/* ── the signpost ──────────────────────────────────────────────────────── */

export const SIGN = { w: 46, h: 9 };
/** where the signpost's post stands, and how tall it is */
export const POST = { w: 4, h: 44 };
/** the signs' rows down the post, from its top */
export const SIGN_ROWS = [3, 15, 27];

/** an arrow sign: a board with a pointed end, nailed on at its square end,
 *  lit from the upper left whichever way it points */
export function sign(right: boolean): string[] {
  const { w, h } = SIGN;
  const mid = (h - 1) / 2;
  const c = new Canvas(w, h, { t: 0, r: 0, b: 0, l: 0 });
  for (let y = 0; y < h; y++) {
    const taper = Math.abs(y - mid);
    const start = right ? 0 : taper;
    const end = right ? w - 1 - taper : w - 1;
    for (let x = start; x <= end; x++) {
      let l = "e";
      if (y === 0) l = "a";
      else if (y === h - 1) l = "b";
      else if (x === start) l = right || y < mid ? "a" : "b";
      else if (x === end) l = !right || y >= mid ? "b" : "m";
      else if (noise(right ? 3 : 4, Math.floor(x / 4), y) < 0.14) l = "d";
      c.put(x, y, l);
    }
  }
  c.put(right ? 3 : w - 4, mid, "k");
  return c.toRows();
}

/** the signpost's post */
export function post(): string[] {
  const c = new Canvas(POST.w, POST.h, { t: 0, r: 0, b: 0, l: 0 });
  for (let y = 0; y < POST.h; y++) {
    for (let x = 0; x < POST.w; x++) c.put(x, y, x === 0 ? "a" : x === POST.w - 1 ? "b" : y === 0 ? "m" : "e");
  }
  return c.toRows();
}

/** the mushrooms at the post's foot, one clump for each sign */
export const FOOT_SPROUTS = [
  { dx: -11, rows: clump([{ size: "m", x: 0, stem: 4 }, { size: "s", x: 5, stem: 2 }]) },
  { dx: 6, rows: clump([{ size: "s", x: 0, stem: 2 }, { size: "l", x: 3, stem: 4 }]) },
  { dx: -20, rows: clump([{ size: "s", x: 0, stem: 3 }, { size: "m", x: 4, stem: 5 }]) },
];

/* ── the campfire ──────────────────────────────────────────────────────── */

/** three frames of flame, played in a loop (`.rt-flame`) */
export const FLAMES = [
  [
    "......z.......",
    ".....zy...z...",
    ".....yx..zy...",
    "....zyxz.yx...",
    "...zyxvxyxy...",
    "...yxvvvxxyz..",
    "..zyxvnnvxxy..",
    "..yxvvnnvvxy..",
    "..yxvnnnnvxy..",
    "...yxvvvvxy...",
  ],
  [
    "........z.....",
    "...z...zy.....",
    "...yz..yx.z...",
    "...yxz.yxzy...",
    "..zyxvxyxxy...",
    "..yxvvvxvxyz..",
    "..yxvnnvvxxy..",
    "..yxvnnnvvxy..",
    "..yxvnnnnvxy..",
    "...yxvvvvxy...",
  ],
  [
    ".....z........",
    ".....yz...z...",
    "....zyx..zy...",
    "....yxxz.yx...",
    "...zyxvxyxxz..",
    "..zyxvvvvxxy..",
    "..yxvvnnvxxy..",
    "..yxvnnnvvxy..",
    "..yxvnnnnvxy..",
    "...yxvvvvxy...",
  ],
];

export const FIRE_BASE = [
  "..am............ma..",
  "...bmm........mmb...",
  ".....eemm..mmee.....",
  ".......eemmee.......",
  "......mmeeeemm......",
  "...mmee......eemm...",
  ".cdc..............cd",
  "cddbc.cdc....cdc.cdd",
];

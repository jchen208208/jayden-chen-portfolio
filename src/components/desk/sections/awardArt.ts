/**
 * What stands on About's trophy shelf (`trophyShelf.tsx`), drawn as the desk's
 * objects are: solid bodies in its greys, lit from the upper left, each part
 * casting a shadow on what it stands in front of (`pixel/palette`,
 * `pixel/grid`). Each one's bottom row stands on the shelf.
 *
 * One letter of its own: `g`, what's engraved on a plate. It's the grey `c`
 * is, but goes darker than that in the light, to show on a gold plate.
 */

import { Grid } from "../pixel/grid";
import type { AwardObject } from "@/lib/site";

type Inside = (x: number, y: number) => boolean;

const box =
  (x: number, y: number, w: number, h: number): Inside =>
  (i, j) =>
    i >= x && i < x + w && j >= y && j < y + h;

/** round (`cx`, `cy`), measured to the middle of each pixel */
const oval =
  (cx: number, cy: number, rx: number, ry = rx): Inside =>
  (i, j) =>
    ((i + 0.5 - cx) / rx) ** 2 + ((j + 0.5 - cy) / ry) ** 2 <= 1;

/** something turned on a lathe: how far it reaches either side of `cx`, row by
 *  row from `y` */
const turned =
  (cx: number, y: number, h: number, half: (row: number) => number): Inside =>
  (i, j) =>
    j >= y && j < y + h && Math.abs(i + 0.5 - cx) < half(j - y);

const without =
  (a: Inside, b: Inside): Inside =>
  (i, j) =>
    a(i, j) && !b(i, j);

/** polished metal round `cx`, `half` wide either side: a bright streak in a
 *  pale band on the side toward the light, the far side in shadow */
const metal = (cx: number, half: (y: number) => number) => (x: number, y: number) => {
  const t = (x + 0.5 - cx) / half(y);
  return t < -0.72 ? "c" : t < -0.42 ? "m" : t < 0.08 ? "c" : t > 0.62 ? "k" : "e";
};

/** a five-pointed star */
const STAR = [
  "....a....",
  "...aam...",
  "...amm...",
  "aaaammmmb",
  ".aammmmb.",
  "..ammmb..",
  "..ammmb..",
  ".aammmmb.",
  ".ab...bb.",
];

/** half a laurel wreath: its left side, the other mirrored from it */
const LAUREL = [
  "....a....",
  "...am....",
  ".a.mm....",
  ".am.m....",
  "..mm..a..",
  "a...am...",
  "am.amm...",
  ".mmmb....",
  "...m..a..",
  "aa.m.am..",
  ".mmmmmb..",
  "....m..a.",
  "..aamm.am",
  "...mmmmmb",
  ".....bbmm",
];

/* ── the cup ───────────────────────────────────────────────────────────────── */

function cup() {
  const g = new Grid(49, 66);
  const cx = 24.5;
  // its handles, behind it
  for (const x of [9, 40]) g.shape(without(oval(x, 16, 9, 10), oval(x, 16, 6, 7)), "c");
  // the bowl, its foot, and the lip round its top
  const bowl = (row: number) => 3 + 12.5 * Math.sqrt(Math.max(0, 1 - (row / 31) ** 2.4));
  g.over(turned(cx, 4, 31, bowl), "e").tint(turned(cx, 4, 31, bowl), metal(cx, (y) => bowl(y - 4)));
  g.over(box(7, 1, 35, 4), "c").rect(9, 2, 8, 1, "m");
  // the stem: a collar, a knob, and out to the plinth
  g.over(turned(cx, 34, 14, (r) => (r < 2 ? 5 : r < 4 ? 2 : r < 8 ? 4 : r < 10 ? 2 : 2 + (r - 9) * 1.5)), "c");
  // the plinth, its plate engraved
  g.over(box(13, 48, 23, 4), "e").over(box(9, 52, 31, 14), "e");
  g.over(box(16, 56, 17, 6), "m", "a", "b").rect(19, 58, 11, 1, "g").rect(21, 60, 7, 1, "g");
  return g;
}

/* ── the medal, hung on its stand ──────────────────────────────────────────── */

function medal() {
  const g = new Grid(37, 66);
  const cx = 18.5;
  // the stand: a post on a stepped foot, and the bar across its top
  g.shape(box(17, 4, 3, 55), "c");
  g.over(box(9, 58, 19, 4), "e").over(box(3, 62, 31, 4), "e");
  // the ribbon, both ends down to the ring, a stripe along each
  const strap = (side: 1 | -1, inner: number, outer: number): Inside => (i, j) => {
    if (j < 6 || j > 32) return false;
    const u = (i + 0.5 - cx) * side - 8.5 * (1 - (j - 6) / 26);
    return u >= inner && u < outer;
  };
  for (const side of [1, -1] as const) g.over(strap(side, -4, 4), "e").tint(strap(side, -4, 4), (i, j) => (strap(side, -1, 1)(i, j) ? "m" : undefined));
  g.over(box(4, 3, 29, 4), "c");
  // the medal
  g.over(oval(cx, 42.5, 12.6), "c").shape(oval(cx, 42.5, 9.6), "e", "b", "m");
  g.put(14, 38, STAR);
  g.over(box(15, 28, 7, 4), "m");
  return g;
}

/* ── the plaque ────────────────────────────────────────────────────────────── */

function plaque() {
  const g = new Grid(39, 60);
  const cx = 19.5;
  const arch = (inset: number): Inside => (i, j) =>
    j < 60 - inset && Math.abs(i + 0.5 - cx) < 19.5 - inset && (j + 0.5 > 19.5 || oval(cx, 19.5, 19.5 - inset)(i, j));
  g.shape(arch(0), "c").shape(arch(3), "e", "b", "a").shape(arch(4), "e", "k", "e");
  // a boss, in a wreath
  LAUREL.forEach((row, y) => g.put(9, 15 + y, [row]).put(21, 15 + y, [[...row].reverse().join("")]));
  g.rect(18, 29, 3, 1, "m").shape(oval(cx, 21.5, 3.3), "m");
  // the plate, engraved
  g.over(box(9, 40, 21, 11), "m").rect(12, 43, 15, 1, "g").rect(12, 45, 15, 1, "g").rect(14, 47, 11, 1, "g");
  return g;
}

/* ── the certificate, framed ───────────────────────────────────────────────── */

function certificate() {
  const g = new Grid(41, 54);
  const [frame, sheet] = [box(0, 0, 41, 54), box(4, 4, 33, 46)];
  g.over(without(frame, sheet), "e").rect(4, 4, 33, 46, "k").rect(6, 6, 29, 42, "c");
  g.rect(13, 11, 15, 2, "a").rect(10, 16, 21, 1, "m");
  for (const [y, w] of [[21, 23], [24, 23], [27, 15]]) g.rect(9, y, w, 1, "b");
  g.rect(9, 41, 11, 1, "b");
  // the seal, over its two ribbon ends
  g.put(25, 40, ["ab.ab", "ab.ab", "ab.ab", "ab.ab", "b...b"]);
  g.over(oval(27.5, 36.5, 4.6), "m").rect(26, 35, 3, 3, "c");
  return g;
}

/* ── the rosette ───────────────────────────────────────────────────────────── */

function rosette() {
  const g = new Grid(41, 66);
  const [cx, cy] = [20.5, 20.5];
  // its two tails, cut to a swallowtail
  const tail = (side: 1 | -1): Inside => (i, j) => {
    const u = (i + 0.5 - cx) * side - 2 - (j - 30) * 0.24;
    return j >= 30 && u > -5 && u < 5 && j < 66 - Math.max(0, 5 - Math.abs(u) * 1.2);
  };
  for (const side of [1, -1] as const) g.over(tail(side), "e");
  // the frill, in pleats, its edge scalloped by them
  const PLEATS = 14;
  const at = (k: number, r: number) => [cx + r * Math.sin((k / PLEATS) * 2 * Math.PI), cy - r * Math.cos((k / PLEATS) * 2 * Math.PI)] as const;
  const scallops = Array.from({ length: PLEATS }, (_, k) => oval(...at(k, 15.5), 4.3));
  const frill: Inside = (i, j) => oval(cx, cy, 16)(i, j) || scallops.some((on) => on(i, j));
  const across = (i: number, j: number) => (((Math.atan2(i + 0.5 - cx, cy - j - 0.5) / (2 * Math.PI)) * PLEATS + PLEATS + 0.5) % 1);
  g.over(frill, "e").tint(frill, (i, j) => (across(i, j) < 0.16 ? "k" : across(i, j) < 0.55 ? "c" : "e"));
  // the button in its middle, a glint on it
  g.over(oval(cx, cy, 11.6), "c").shape(oval(cx, cy, 8.6), "e", "b", "m");
  g.over(oval(cx, cy, 5.6), "c").rect(18, 17, 3, 1, "m").rect(17, 18, 1, 3, "m");
  return g;
}

export const AWARD_ART: Record<AwardObject, Grid> = {
  cup: cup(),
  medal: medal(),
  plaque: plaque(),
  certificate: certificate(),
  rosette: rosette(),
};

/** the tallest of them, art pixels */
export const TALLEST = Math.max(...Object.values(AWARD_ART).map((g) => g.h));

/**
 * What stands on About's trophy shelves (`trophyShelf.tsx`), drawn as the desk's
 * objects are: solid bodies in its greys, lit from the upper left, each part
 * casting a shadow on what it stands in front of (`pixel/palette`,
 * `pixel/grid`). Each one's bottom row stands on the shelf.
 *
 * One letter of its own: `g`, what's engraved on a plate. It's the grey `c`
 * is, but goes darker than that in the light, to show on a gold plate. And
 * capitals are the parts that can be coloured (a ribbon, a star, a plate),
 * each the same shade as its small letter (`awards/ink.ts`).
 */

import { Grid } from "../pixel/grid";
import type { AwardObject } from "@/lib/site";
import { box, metal, oval, turned, without, type Inside } from "./awardShapes";
import { TENNIS_ART } from "./tennisArt";

/** the same shapes in the letters that can be coloured */
export const coloured = (rows: readonly string[]) => rows.map((row) => row.toUpperCase());

/** a five-pointed star */
const STAR = coloured([
  "....a....",
  "...aam...",
  "...amm...",
  "aaaammmmb",
  ".aammmmb.",
  "..ammmb..",
  "..ammmb..",
  ".aammmmb.",
  ".ab...bb.",
]);

/** half a laurel wreath: its left side, the other mirrored from it */
const LAUREL = coloured([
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
]);

/* ── the cup ───────────────────────────────────────────────────────────────── */

/** `star`: how high the star's jumped off its front, or none for no star */
export function cup(star: number | null = 0, g = new Grid(49, 66)) {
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
  g.over(box(16, 56, 17, 6), "M", "A", "B").rect(19, 58, 11, 1, "G").rect(21, 60, 7, 1, "G");
  return star === null ? g : g.put(20, 12 - star, STAR);
}

/* ── the medal, hung on its stand ──────────────────────────────────────────── */

/** `swing`: how far it's swung to the right, art px at the medal's middle */
export function medal(swing = 0, g = new Grid(37, 66)) {
  const cx = 18.5;
  const [reach, hung] = [36.5, 6];
  /** how far to the right whatever hangs at row `j` is */
  const off = (j: number) => (swing * Math.max(0, j + 0.5 - hung)) / reach;
  // the stand: a post on a stepped foot, and the bar across its top
  g.shape(box(17, 4, 3, 55), "c");
  g.over(box(9, 58, 19, 4), "e").over(box(3, 62, 31, 4), "e");
  // the ribbon, both ends down to the ring, a stripe along each
  const strap = (side: 1 | -1, inner: number, outer: number): Inside => (i, j) => {
    if (j < 6 || j > 32) return false;
    const u = (i + 0.5 - cx - off(j)) * side - 8.5 * (1 - (j - 6) / 26);
    return u >= inner && u < outer;
  };
  for (const side of [1, -1] as const) g.over(strap(side, -4, 4), "E", "A", "B").tint(strap(side, -4, 4), (i, j) => (strap(side, -1, 1)(i, j) ? "M" : undefined));
  g.over(box(4, 3, 29, 4), "c");
  // the medal
  const at = Math.round(swing);
  g.over(oval(cx + at, 42.5, 12.6), "c").shape(oval(cx + at, 42.5, 9.6), "e", "b", "m");
  g.put(14 + at, 38, STAR);
  g.over(box(15 + Math.round(off(29)), 28, 7, 4), "m");
  return g;
}

/* ── the plaque ────────────────────────────────────────────────────────────── */

/** `leaves`: how much of the wreath's grown, rows of it from the bottom up;
 *  `bright`: the boss catches the light */
export function plaque(leaves = LAUREL.length, bright = false, g = new Grid(39, 60)) {
  const cx = 19.5;
  const arch = (inset: number): Inside => (i, j) =>
    j < 60 - inset && Math.abs(i + 0.5 - cx) < 19.5 - inset && (j + 0.5 > 19.5 || oval(cx, 19.5, 19.5 - inset)(i, j));
  g.shape(arch(0), "c").shape(arch(3), "e", "b", "a").shape(arch(4), "e", "k", "e");
  // a boss, in a wreath
  LAUREL.forEach((row, y) => {
    if (y >= LAUREL.length - leaves) g.put(9, 15 + y, [row]).put(21, 15 + y, [[...row].reverse().join("")]);
  });
  g.rect(18, 29, 3, 1, "M").shape(oval(cx, 21.5, 3.3), bright ? "A" : "M", "A", "B");
  // the plate, engraved
  g.over(box(9, 40, 21, 11), "M", "A", "B").rect(12, 43, 15, 1, "G").rect(12, 45, 15, 1, "G").rect(14, 47, 11, 1, "G");
  return g;
}

/* ── the certificate, framed ───────────────────────────────────────────────── */

/** `lift`: how high the seal's held over it; `hit`: it's just been stamped */
export function certificate(lift = 0, hit = false, g = new Grid(41, 54)) {
  const [frame, sheet] = [box(0, 0, 41, 54), box(4, 4, 33, 46)];
  g.over(without(frame, sheet), "e").rect(4, 4, 33, 46, "k").rect(6, 6, 29, 42, "c");
  g.rect(13, 11, 15, 2, "a").rect(10, 16, 21, 1, "m");
  for (const [y, w] of [[21, 23], [24, 23], [27, 15]]) g.rect(9, y, w, 1, "b");
  g.rect(9, 41, 11, 1, "b");
  // the seal, over its two ribbon ends
  g.put(25, 40, ["AB.AB", "AB.AB", "AB.AB", "AB.AB", "B...B"]);
  // (nearer than the paper while it's held up, so bigger)
  const near = lift > 4 ? 2 : lift > 0 ? 1 : 0;
  g.over(oval(27.5, 36.5 - lift, 4.6 + near), "M", "A", "B").rect(26 - near, 35 - lift - near, 3 + near * 2, 3 + near * 2, "C");
  if (hit) for (const [x, y] of [[20, 30], [34, 30], [18, 36], [36, 36], [20, 42], [34, 42]]) g.rect(x, y, 2, 1, "A");
  return g;
}

/* ── the rosette ───────────────────────────────────────────────────────────── */

/** `turn`: how far its frill's gone round, in pleats */
export function rosette(turn = 0, g = new Grid(41, 66)) {
  const [cx, cy] = [20.5, 20.5];
  // its two tails, cut to a swallowtail
  const tail = (side: 1 | -1): Inside => (i, j) => {
    const u = (i + 0.5 - cx) * side - 2 - (j - 30) * 0.24;
    return j >= 30 && u > -5 && u < 5 && j < 66 - Math.max(0, 5 - Math.abs(u) * 1.2);
  };
  for (const side of [1, -1] as const) g.over(tail(side), "E", "A", "B");
  // the frill, in pleats, its edge scalloped by them
  const PLEATS = 14;
  const at = (k: number, r: number) => [cx + r * Math.sin((k / PLEATS) * 2 * Math.PI), cy - r * Math.cos((k / PLEATS) * 2 * Math.PI)] as const;
  const scallops = Array.from({ length: PLEATS }, (_, k) => oval(...at(k + (turn % 1), 15.5), 4.3));
  const frill: Inside = (i, j) => oval(cx, cy, 16)(i, j) || scallops.some((on) => on(i, j));
  const across = (i: number, j: number) => (((Math.atan2(i + 0.5 - cx, cy - j - 0.5) / (2 * Math.PI)) * PLEATS + PLEATS * 2 - (turn % 1) + 0.5) % 1);
  g.over(frill, "e").tint(frill, (i, j) => (across(i, j) < 0.16 ? "k" : across(i, j) < 0.55 ? "c" : "e"));
  // the button in its middle, a glint on it
  g.over(oval(cx, cy, 11.6), "c").shape(oval(cx, cy, 8.6), "e", "b", "m");
  g.over(oval(cx, cy, 5.6), "C", "A", "B").rect(18, 17, 3, 1, "M").rect(17, 18, 1, 3, "M");
  return g;
}

export const AWARD_ART: Record<AwardObject, Grid> = {
  cup: cup(),
  medal: medal(),
  plaque: plaque(),
  certificate: certificate(),
  rosette: rosette(),
  ...TENNIS_ART,
};

/** the tallest of them, art pixels */
export const TALLEST = Math.max(...Object.values(AWARD_ART).map((g) => g.h));

/**
 * The drawer's type: small metal sorts for the headings, and big wooden
 * letters for the name, each letter raised on a block of its own. (Real type's
 * a mirror image. This is for reading, not for printing with.)
 */

import { Grid } from "@/components/desk/pixel/grid";

/** 5 × 7, only what the headings need */
const METAL: Record<string, readonly string[]> = {
  A: [".WWW.", "W...W", "W...W", "WWWWW", "W...W", "W...W", "W...W"],
  C: [".WWWW", "W....", "W....", "W....", "W....", "W....", ".WWWW"],
  E: ["WWWWW", "W....", "W....", "WWWW.", "W....", "W....", "WWWWW"],
  H: ["W...W", "W...W", "W...W", "WWWWW", "W...W", "W...W", "W...W"],
  L: ["W....", "W....", "W....", "W....", "W....", "W....", "WWWWW"],
  N: ["W...W", "WW..W", "WW..W", "W.W.W", "W..WW", "W..WW", "W...W"],
  O: [".WWW.", "W...W", "W...W", "W...W", "W...W", "W...W", ".WWW."],
  P: ["WWWW.", "W...W", "W...W", "WWWW.", "W....", "W....", "W...."],
  R: ["WWWW.", "W...W", "W...W", "WWWW.", "W.W..", "W..W.", "W...W"],
  S: [".WWWW", "W....", "W....", ".WWW.", "....W", "....W", "WWWW."],
  T: ["WWWWW", "..W..", "..W..", "..W..", "..W..", "..W..", "..W.."],
  W: ["W...W", "W...W", "W...W", "W.W.W", "W.W.W", "WW.WW", "W...W"],
  X: ["W...W", "W...W", ".W.W.", "..W..", ".W.W.", "W...W", "W...W"],
};

/** 8 × 12, with slabs, as wood type has: the name's */
const WOODEN: Record<string, readonly string[]> = {
  J: ["..WWWWWW", "..WWWWWW", "....WW..", "....WW..", "....WW..", "....WW..", "....WW..", "WW..WW..", "WW..WW..", "WW..WW..", "WWWWWW..", ".WWWW..."],
  A: ["..WWWW..", "..WWWW..", ".WW..WW.", ".WW..WW.", ".WW..WW.", ".WW..WW.", ".WWWWWW.", ".WWWWWW.", ".WW..WW.", ".WW..WW.", "WWW..WWW", "WWW..WWW"],
  Y: ["WWW..WWW", "WWW..WWW", ".WW..WW.", ".WW..WW.", ".WWWWWW.", "..WWWW..", "...WW...", "...WW...", "...WW...", "...WW...", "..WWWW..", "..WWWW.."],
  D: ["WWWWWW..", "WWWWWWW.", ".WW..WWW", ".WW...WW", ".WW...WW", ".WW...WW", ".WW...WW", ".WW...WW", ".WW...WW", ".WW..WWW", "WWWWWWW.", "WWWWWW.."],
  E: ["WWWWWWWW", "WWWWWWWW", ".WW...WW", ".WW.....", ".WW.WW..", ".WWWWW..", ".WWWWW..", ".WW.WW..", ".WW.....", ".WW...WW", "WWWWWWWW", "WWWWWWWW"],
  N: ["WWW..WWW", "WWW..WWW", ".WWW..W.", ".WWW..W.", ".WWWW.W.", ".WWWW.W.", ".WW.WWW.", ".WW.WWW.", ".WW..WW.", ".WW..WW.", "WWWW.WW.", "WWWW..W."],
  C: ["..WWWWWW", ".WWWWWWW", "WWW...WW", "WW....WW", "WW......", "WW......", "WW......", "WW......", "WW....WW", "WWW...WW", ".WWWWWWW", "..WWWWW."],
  H: ["WWW..WWW", "WWW..WWW", ".WW..WW.", ".WW..WW.", ".WW..WW.", ".WWWWWW.", ".WWWWWW.", ".WW..WW.", ".WW..WW.", ".WW..WW.", "WWW..WWW", "WWW..WWW"],
};

/** a sort's width with the crack beside it, and its height */
const SORT = { w: 8, h: 13 } as const;

function sort(g: Grid, x: number, y: number, letter: string) {
  const face = SORT.w - 1;
  g.rect(x, y, face, SORT.h, "c")
    .rect(x, y, face, 1, "a")
    .rect(x, y + 1, 1, SORT.h - 1, "m")
    .rect(x + face - 1, y + 1, 1, SORT.h - 1, "b")
    // the nick in its shank, that a compositor feels for
    .rect(x, y + SORT.h - 3, face, 1, "k")
    .put(x + 1, y + 2, METAL[letter]);
}
/** a heading, set */
export function setInMetal(word: string) {
  const g = new Grid(word.length * SORT.w - 1, SORT.h);
  [...word.toUpperCase()].forEach((l, i) => sort(g, i * SORT.w, 0, l));
  return g.rows();
}

/** a wooden letter's block, and what's between two words */
const BLOCK = { w: 12, h: 18, space: 6 } as const;

function block(g: Grid, x: number, y: number, w: number, h: number, art: readonly string[]) {
  g.box(x, y, w, h, "e").rect(x, y + 1, 1, h - 1, "m");
  // the grain, then the letter, standing up off the block enough to throw a shadow
  for (let j = 3; j < h - 1; j += 4) g.rect(x + 2 + ((j * 5 + x) % 4), y + j, 4, 1, "c");
  const [ax, ay] = [x + Math.floor((w - art[0].length) / 2), y + Math.floor((h - art.length) / 2)];
  g.put(ax + 1, ay + 1, art.map((r) => r.replace(/W/g, "k"))).put(ax, ay, art);
}
const wide = (words: string) => words.length * BLOCK.w - (words.split(" ").length - 1) * (BLOCK.w - BLOCK.space);
/** the name, set */
export function setInWood(words: string) {
  const g = new Grid(wide(words), BLOCK.h);
  let x = 0;
  [...words.toUpperCase()].forEach((l) => {
    if (l === " ") return void (x += BLOCK.space);
    block(g, x, 0, BLOCK.w - 1, BLOCK.h, WOODEN[l]);
    x += BLOCK.w;
  });
  return g.rows();
}

/** the biggest letter in the drawer, all on its own */
const AND = [
  "....WWWWWW......",
  "...WWWWWWWW.....",
  "..WWW....WWW....",
  "..WWW....WWW....",
  "..WWW....WWW....",
  "...WWW..WWW.....",
  "....WWWWWW......",
  "....WWWWW.......",
  "...WWWWWWW...WWW",
  "..WWW..WWWW..WWW",
  ".WWW....WWWW.WW.",
  "WWW......WWWWWW.",
  "WWW.......WWWW..",
  "WWW........WWWW.",
  "WWWW......WWWWWW",
  ".WWWWWWWWWWW.WWW",
  "..WWWWWWWWW...WW",
].map((r) => r.replace(/W/g, "m"));
export const AMPERSAND = (() => {
  const g = new Grid(26, 29);
  block(g, 0, 0, 26, 29, AND);
  return g.rows();
})();

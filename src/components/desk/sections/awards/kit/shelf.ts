/**
 * The shelves and what's school's on the wall: books, and the banner over
 * each. Drawn as the awards are (`awardArt.ts`), in the desk's greys and
 * quieter than the awards; only the banners are in the light. No React in
 * here, so Node can draw it out.
 */

import { Grid } from "../../../pixel/grid";
import { box, type Inside } from "../../awardShapes";

/** a number from 0 to 1 that's always the same for the same two */
const chance = (a: number, b: number) => {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

/** wood's grain, running across: a few long streaks, on some rows only. Give it
 *  a pixel's row then column for wood that's upright */
const grain = (along: number, across: number, seed = 0) => {
  const line = across + seed * 17;
  if (chance(line, 1) < 0.45) return undefined;
  const long = 9 + Math.floor(chance(line, 2) * 14);
  return chance(Math.floor((along + chance(line, 3) * 40) / long), line) < 0.42 ? (chance(line, 4) < 0.5 ? "c" : "k") : undefined;
};

/* ── books ─────────────────────────────────────────────────────────────────── */

type Spine = "bands" | "label" | "title" | "plain";
type Book = readonly [w: number, h: number, fill: string, spine: Spine];

/** what's on a book's spine, `x` across it and `y` down it */
function spine([w, h, , kind]: Book, x: number, y: number) {
  if (x < 2 || x >= w - 1) return undefined;
  if (kind === "bands") return [4, 7, h - 6].includes(y) ? "b" : undefined;
  if (kind === "label") return y >= 5 && y < 12 ? (y === 8 && x < w - 2 ? "k" : "b") : y === h - 5 ? "b" : undefined;
  if (kind === "title") return Math.abs(x + 0.5 - w / 2) < 1 && y > 5 && y < h - 9 && y % 7 !== 5 ? "b" : y === h - 5 ? "b" : undefined;
  return y === 3 || y === h - 4 ? "k" : undefined;
}

/** stood up at `x`, its foot on the bottom row */
function stand(g: Grid, x: number, book: Book) {
  const [w, h, fill] = book;
  const on = box(x, g.h - h, w, h);
  g.over(on, fill).tint(on, (i, j) => spine(book, i - x, j - g.h + h));
}

/** leaning back to the left, `x` where its foot is */
function lean(g: Grid, x: number, book: Book, by: number) {
  const [w, h, fill] = book;
  const [c, s] = [Math.cos(by), Math.sin(by)];
  const own = (i: number, j: number) => {
    const [a, b] = [i + 0.5 - x, g.h - j - 0.5];
    return [a * c + b * s, b * c - a * s] as const;
  };
  const on: Inside = (i, j) => {
    const [a, b] = own(i, j);
    return a >= 0 && a < w && b >= 0 && b < h;
  };
  g.over(on, fill).tint(on, (i, j) => {
    const [a, b] = own(i, j);
    return spine(book, Math.floor(a), Math.floor(h - b));
  });
}

const ROWS: readonly { w: number; h: number; stood: readonly (readonly [x: number, book: Book])[]; leant: readonly [x: number, book: Book, by: number] }[] = [
  {
    w: 43,
    h: 36,
    stood: [[0, [8, 32, "e", "label"]], [8, [5, 28, "c", "plain"]], [13, [9, 36, "e", "bands"]], [22, [5, 30, "k", "title"]]],
    leant: [35, [6, 29, "c", "bands"], 0.27],
  },
  {
    w: 36,
    h: 38,
    stood: [[0, [7, 27, "c", "bands"]], [7, [10, 38, "e", "label"]], [17, [6, 31, "k", "plain"]]],
    leant: [30, [6, 31, "e", "title"], 0.22],
  },
  {
    w: 32,
    h: 31,
    stood: [[0, [6, 31, "e", "title"]], [6, [8, 26, "c", "label"]], [14, [5, 29, "e", "plain"]]],
    leant: [25, [7, 24, "k", "bands"], 0.25],
  },
];

/** a row of books stood on a shelf, the last leaning on the rest */
export function books(kind: 0 | 1 | 2) {
  const { w, h, stood, leant } = ROWS[kind];
  const g = new Grid(w, h);
  for (const [x, book] of stood) stand(g, x, book);
  lean(g, ...leant);
  return g;
}

/* ── shelves ───────────────────────────────────────────────────────────────── */

/** a shelf's board, its top edge its first row, and a carved bracket under
 *  each of `brackets` */
export function shelf(w: number, brackets: readonly number[] = []) {
  const g = new Grid(w, brackets.length ? 20 : 7);
  for (const at of brackets) {
    const x = Math.round(at) - 4;
    g.over((i, j) => box(x, 9, 9, 11)(i, j) && !(j > 16 && Math.min(i - x, x + 8 - i) < j - 16), "e");
    g.rect(x + 3, 11, 1, 6, "k").rect(x + 5, 11, 1, 6, "k");
    g.over(box(x - 2, 6, 13, 4), "e");
  }
  const board = box(0, 0, w, 7);
  return g.over(board, "e").tint(board, (i, j) => (j === 5 ? "k" : grain(i, j, 8)));
}

/* ── banners ───────────────────────────────────────────────────────────────── */

/** a felt banner hung from a rod, `word` down it a letter at a time */
export function banner(word: "SCHOOL" | "TENNIS") {
  const g = new Grid(21, 63);
  const flag: Inside = (i, j) => i >= 2 && i < 19 && j >= 2 && j < 62 - Math.max(0, 7 - Math.abs(i + 0.5 - 10.5));
  g.shape(flag, "z", "y", "j").over(box(0, 0, 21, 3), "c");
  [...word].forEach((l, n) => capital(g, l, 10 - Math.floor(CAPITALS[l][0].length / 2), 6 + n * 8, 7));
  return g;
}

/** a capital, `tall` rows of it: top and bottom, and in between as often as it
 *  takes */
const CAPITALS: Record<string, readonly [top: string, upper: string, middle: string, lower: string, bottom: string]> = {
  S: ["#####", "##...", "#####", "...##", "#####"],
  C: ["#####", "##...", "##...", "##...", "#####"],
  H: ["##.##", "##.##", "#####", "##.##", "##.##"],
  O: ["#####", "##.##", "##.##", "##.##", "#####"],
  L: ["##...", "##...", "##...", "##...", "#####"],
  T: ["#####", ".##..", ".##..", ".##..", ".##.."],
  E: ["#####", "##...", "####.", "##...", "#####"],
  N: ["##..#", "###.#", "#####", "#.###", "#..##"],
  I: ["##", "##", "##", "##", "##"],
};
function capital(g: Grid, l: string, x: number, y: number, tall: number) {
  const [top, upper, middle, lower, bottom] = CAPITALS[l];
  const mid = Math.floor((tall - 1) / 2);
  for (let j = 0; j < tall; j++) {
    const row = j === 0 ? top : j === tall - 1 ? bottom : j === mid ? middle : j < mid ? upper : lower;
    g.put(x, y + j, [row.replaceAll("#", "n")]);
  }
}

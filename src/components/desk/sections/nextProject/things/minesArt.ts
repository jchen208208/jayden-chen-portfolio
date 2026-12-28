import { Sheet, box } from "./kit";

/** Nine squares of a game of Minesweeper, with a flag in the middle
 *  one. */

/** a square's sides, and where the first is */
export const CELL = 24;
export const MINES = { w: 78, h: 78, x: 3, y: 3 };

/** a square that's still covered */
export const TILE = Array.from({ length: CELL }, (_, j) => Array.from({ length: CELL }, (_, i) => (j < 2 || i < 2 ? (i + j > CELL - 1 ? "c" : "a") : j > CELL - 3 || i > CELL - 3 ? "e" : "c")).join(""));
/** how many mines are next to one that's open, and where in it that is */
export const NUMBERS: Record<number, readonly string[]> = {
  1: ["...xx...", "..xxx...", ".xxxx...", "...xx...", "...xx...", "...xx...", "...xx...", "...xx...", ".xxxxxx.", ".xxxxxx."],
  2: [".vvvvvv.", "vvvvvvvv", "vv....vv", "......vv", "....vvvv", "..vvvv..", "vvvv....", "vv......", "vvvvvvvv", "vvvvvvvv"],
  3: ["nnnnnnn.", "nnnnnnnn", "......nn", "......nn", "..nnnnn.", "..nnnnn.", "......nn", "......nn", "nnnnnnnn", "nnnnnnn."],
};
export const NUMBER = { x: 8, y: 7 };

/** `wave`: its flag's, 0 to 3; `flag`: how far up it's gone, or none; `open`: the
 *  middle one is */
export function mines(wave = 0, flag: number | null = 0, open = false, g = new Sheet(MINES.w, MINES.h, 24)) {
  g.over(box(0, 0, MINES.w, MINES.h), "e");
  for (let n = 0; n < 9; n++) {
    const [x, y] = [MINES.x + (n % 3) * CELL, MINES.y + Math.floor(n / 3) * CELL];
    const next = n === 6 ? 1 : n === 7 ? 2 : 0;
    if (!next && !(open && n === 4)) {
      g.put(x, y, TILE);
      continue;
    }
    g.rect(x, y, CELL, CELL, "k").rect(x, y, CELL, 1, "c").rect(x, y, 1, CELL, "c");
    if (next) g.put(x + NUMBER.x, y + NUMBER.y, NUMBERS[next]);
  }
  if (flag === null) return g;
  const [x, y] = [MINES.x + CELL, MINES.y + CELL - flag];
  g.rect(x + 13, y + 4, 2, 14, "a").rect(x + 9, y + 18, 10, 2, "m");
  for (let i = 0; i < 9; i++) {
    const dip = wave ? [0, 0, 1, 1, 0, -1, -1, 0][(i + wave * 2) % 8] : 0;
    const half = Math.round(4.6 - i * 0.48);
    g.rect(x + 12 - i, y + 9 - half + dip, 1, half * 2 - 1, i < 3 ? "x" : "w");
  }
  return g;
}

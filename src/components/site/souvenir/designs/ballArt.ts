/** The tennis balls (`ballScene.ts`) and what they're thrown into. */

import { DIGITS, Grid } from "../../footer/cast/grid";
import { STAGE } from "../Spots";

/** a ball's radius */
export const R = 7;
/** where they bounce */
export const FLOOR = STAGE.h - 1;
/** the basket's inside: its sides, its rim and its bottom */
export const BASKET = { l: 108, r: 200, top: 22, bottom: FLOOR - 4 } as const;

const W = BASKET.r - BASKET.l + 5;
export const BASKET_AT = { x: BASKET.l - 3, y: BASKET.top - 9 } as const;
const H = FLOOR - BASKET_AT.y;
const TOP = BASKET.top - BASKET_AT.y;

/** its far side, behind the balls */
export const BASKET_BACK = (() => {
  const g = new Grid(W, H);
  for (let x = 9; x < W - 4; x += 8) g.rect(x, TOP, 1, H - TOP - 3, "k");
  for (let y = TOP + 8; y < H - 5; y += 8) g.rect(2, y, W - 4, 1, "k");
  return g.rows();
})();
/** its near side: a rim with a handle, its corners, two feet. No wires, so
 *  the names can be read through it */
export const BASKET_FRONT = (() => {
  const g = new Grid(W, H);
  g.rect(0, TOP, 2, H - TOP - 3, "a").rect(W - 2, TOP, 2, H - TOP - 3, "b");
  g.rect(0, TOP - 1, W, 1, "a").rect(0, TOP, W, 1, "b");
  g.rect(0, H - 4, W, 1, "a").rect(0, H - 3, W, 1, "b");
  g.rect(5, H - 2, 6, 2, "b").rect(W - 11, H - 2, 6, 2, "b");
  const grip = (W - 30) >> 1;
  g.rect(grip + 1, 0, 28, 1, "a").rect(grip + 1, 1, 28, 1, "b");
  for (const x of [grip, grip + 28]) g.rect(x, 1, 1, TOP - 2, "a").rect(x + 1, 2, 1, TOP - 3, "b");
  return g.rows();
})();

const SIZE = R * 2 + 1;
/** a ball by how long ago it was thrown: newest brightest. Its seam's two
 *  curves, turned by eighths */
const SHADES = [
  ["x", "v", "y", "n"],
  ["y", "x", "z", "v"],
  ["z", "y", "q", "x"],
] as const;
const ball = ([mid, lit, dim, seam]: (typeof SHADES)[number], turn: number) => {
  const inside = (x: number, y: number) => (x - R) ** 2 + (y - R) ** 2 <= R * R + 4;
  const g = new Grid(SIZE, SIZE).shape(inside, mid, lit, dim);
  const [c, s] = [Math.cos((turn * Math.PI) / 4), Math.sin((turn * Math.PI) / 4)];
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const [u, v] = [(x - R) * c + (y - R) * s, (y - R) * c - (x - R) * s];
      // each a curve that bends away from the middle
      const off = Math.hypot(Math.abs(u) - 11.4, v) - 6.4;
      if (inside(x, y) && Math.abs(off) < 0.5) g.set(x, y, seam);
    }
  return g.rows();
};
export const BALLS = SHADES.map((s) => [0, 1, 2, 3].map((turn) => ball(s, turn)));

const LETTERS: Record<string, string> = {
  A: ".#.|#.#|###|#.#|#.#", B: "##.|#.#|##.|#.#|##.", C: ".##|#..|#..|#..|.##", D: "##.|#.#|#.#|#.#|##.", E: "###|#..|##.|#..|###",
  F: "###|#..|##.|#..|#..", G: ".##|#..|#.#|#.#|.##", H: "#.#|#.#|###|#.#|#.#", I: "###|.#.|.#.|.#.|###", J: "..#|..#|..#|#.#|.#.",
  K: "#.#|#.#|##.|#.#|#.#", L: "#..|#..|#..|#..|###", M: "#.#|###|###|#.#|#.#", N: "##.|#.#|#.#|#.#|#.#", O: ".#.|#.#|#.#|#.#|.#.",
  P: "##.|#.#|##.|#..|#..", Q: ".#.|#.#|#.#|.#.|..#", R: "##.|#.#|##.|#.#|#.#", S: ".##|#..|.#.|..#|##.", T: "###|.#.|.#.|.#.|.#.",
  U: "#.#|#.#|#.#|#.#|###", V: "#.#|#.#|#.#|#.#|.#.", W: "#.#|#.#|###|###|#.#", X: "#.#|#.#|.#.|#.#|#.#", Y: "#.#|#.#|.#.|.#.|.#.",
  Z: "###|..#|.#.|#..|###",
};
const glyph = (c: string): readonly string[] | undefined => LETTERS[c]?.split("|") ?? DIGITS[c];

/** the initials written on it, as pixels from its middle: the first letters
 *  of two words, or of one. Nothing, if they're not ones this can write */
export function initials(name: string): readonly (readonly [number, number])[] {
  const words = name.normalize("NFD").replace(/\p{M}/gu, "").toUpperCase().split(" ");
  const marks = words.slice(0, 2).flatMap((w) => glyph([...w][0] ?? "") ?? []);
  const all = Array.from({ length: marks.length / 5 }, (_, i) => marks.slice(i * 5, i * 5 + 5));
  const left = -Math.floor((all.length * 4 - 1) / 2);
  return all.flatMap((rows, i) => rows.flatMap((row, y) => [...row].flatMap((on, x) => (on === "#" ? [[left + i * 4 + x, y - 2] as const] : []))));
}

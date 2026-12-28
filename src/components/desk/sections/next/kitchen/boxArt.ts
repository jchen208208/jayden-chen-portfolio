import type { Easel } from "../easel";

/**
 * The recipe box and what it stands on, seen straight on. No React in here, so
 * Node can draw it out.
 */

/** a bun on its label, 24 by 15: where its crust is, scored */
const crust = (i: number, j: number) => ((i - 12) / 11) ** 2 + ((j - 13) / 12) ** 2 < 1 && j < 11;
function bunOn(easel: Easel, x: number, y: number) {
  easel.shape(x, y, 24, 15, (a, b) => {
    const [i, j] = [a - x + 0.5, b - y + 0.5];
    if (crust(i, j)) return Math.abs(((i + j) % 6) - 3) < 0.6 || Math.abs(((i - j + 60) % 6) - 3) < 0.6 ? "z" : i + j < 14 ? "v" : "x";
    return j > 11 && j < 15 && Math.abs(i - 12) < 10 - (j - 12) * 0.6 ? "y" : undefined;
  });
}

/** the front of it: wood, its sides let into it, with a bun on its label */
export function recipeBox(easel: Easel, x: number, y: number, w: number, h: number) {
  easel.box(x, y, w, h, "c", "a", "k");
  // the grain
  for (let n = 0; n < 9; n++) {
    const [at, from, long] = [y + 6 + n * ((h - 10) / 8.5), x + 14 + ((n * 47) % 60), 34 + ((n * 29) % 40)];
    const next = from + long * 1.5;
    easel.rect(from, at, long, 1, "e").rect(next, at + 2, Math.min(long * 0.8, x + w - 14 - next), 1, "e");
  }
  // the ends of its sides, one in, one out
  const each = h / 5;
  for (let n = 0; n < 5; n++) {
    const [top, tall] = [Math.round(y + n * each), Math.round(each)];
    for (const side of [x, x + w - 10]) easel.box(side, top, 10, n === 4 ? y + h - top : tall, n % 2 ? "e" : "b", n % 2 ? "d" : "a", "k");
  }
  easel.rect(x, y, w, 2, "a").rect(x, y + 2, w, 1, "d");
  // its label, in a holder with a pin at each end
  const [lw, lh] = [62, Math.min(27, h - 14)];
  const [lx, ly] = [Math.round(x + (w - lw) / 2), Math.round(y + 2 + (h - lh) / 2)];
  easel.rect(lx + 1, ly + 1, lw, lh, "k").box(lx, ly, lw, lh, "b", "a", "e").box(lx + 9, ly + 4, lw - 18, lh - 8, "k", "0", "m");
  for (const pin of [lx + 3, lx + lw - 6]) easel.rect(pin, ly + Math.round(lh / 2) - 1, 3, 3, "k").rect(pin, ly + Math.round(lh / 2) - 1, 2, 2, "n");
  bunOn(easel, lx + lw / 2 - 12, ly + Math.round((lh - 15) / 2));
}

/** a worktop from side to side, its top at `y`: how thick it is */
export const TOP = 11;
export function worktop(easel: Easel, y: number) {
  const { w } = easel;
  easel.rect(0, y, w, TOP, "b").rect(0, y, w, 1, "a").rect(0, y + 1, w, 1, "m").rect(0, y + 4, w, 1, "d").rect(0, y + TOP - 2, w, 1, "c").rect(0, y + TOP - 1, w, 1, "k");
}

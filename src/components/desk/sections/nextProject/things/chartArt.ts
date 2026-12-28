import { Sheet, box, rounded } from "./kit";

/** Time-Series' chart, on a screen: what was measured, and the
 *  line that's a guess at it. */

export const MONITOR = { w: 118, h: 96 };
/** what the chart's on: its left, its foot, and how wide and tall it is */
const PLOT = { x: 14, y: 65, w: 90, h: 48 };

/** what was measured, 0 to 1 */
export const measured = (u: number) => {
  const rise = 1 / (1 + Math.exp(-(u - 0.3) * 19));
  const fall = 1 / (1 + Math.exp((u - 0.52) * 11));
  return Math.min(1, rise * (0.1 + 1.32 * fall));
};
/** and what's guessed, `off` as far out as it gets: it's more wrong the further on
 *  it goes */
const guessed = (u: number, off: number) => {
  const on = Math.max(0, u - 0.26) / 0.74;
  const wrong = -Math.sin(on * 6.2) * 0.42 - Math.sin(on * 14) * 0.12 + on * 0.34;
  return Math.max(-0.02, Math.min(1.06, measured(u) + wrong * off * Math.min(1, on * 5)));
};

/** `off`: how far out the guess is, 1 to 0, and `drawn`: how much of it's there */
export function monitor(off = 0.22, drawn = 1, g = new Sheet(MONITOR.w, MONITOR.h)) {
  g.over(box(36, 90, 46, 6), "c").over(box(41, 86, 36, 5), "e").over(box(50, 76, 18, 12), "e", "b", "c");
  const front = rounded(0, 0, 118, 79, 5);
  g.over(front, "e").tint(front, (i, j) => j < 3 && i > 5 && i < 112 && "c").shape(box(6, 6, 106, 63), "s", "k", "b");
  const { x, y, w, h } = PLOT;
  g.rect(x - 3, 10, 1, y - 9, "z").rect(x - 3, y + 1, w + 6, 1, "z");
  for (let n = 1; n < 5; n++) g.rect(x - 5, y + 1 - n * 11, 2, 1, "z").rect(x - 3 + n * 22, y + 2, 1, 1, "z");
  const high = (much: number) => Math.round(y - 3 - much * h);
  for (let i = 0; i <= w; i += 6) g.rect(x + i, high(measured(i / w)), 3, 3, i / w < 0.3 ? "a" : "m");
  let last: number | null = null;
  const from = Math.round(w * 0.26);
  const to = from + (w - from) * drawn;
  for (let i = from; i <= to; i++) {
    const at = high(guessed(i / w, off));
    for (let j = Math.min(at, last ?? at); j <= Math.max(at, last ?? at) + 1; j++) g.set(x + i, j, "x").set(x + i, j + 1, "y");
    last = at;
  }
  if (drawn < 1) g.rect(x + Math.floor(to) - 1, (last ?? 0) - 1, 4, 4, "n");
  return g.rect(103, 73, 5, 2, "x").rect(95, 73, 5, 2, "b").rect(87, 73, 5, 2, "b");
}

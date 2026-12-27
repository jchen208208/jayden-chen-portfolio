import { Grid } from "../../../pixel/grid";
import type { Stroke } from "../../pixelArt";
import { box, type Inside } from "../../awardShapes";

/**
 * A sports shop's wall: slats with a groove between each and the next, which
 * everything on it hooks into, and what's hooked in. No React in here, so Node
 * can draw it out.
 */

/** from one groove to the next, and how deep one is: they're along the bottom
 *  rows of every `SLAT` */
export const SLAT = 26;
const GROOVE = 3;

/** the wall's own greys, darker than anything's on it */
export const SLAT_FILL: Record<string, string> = { "0": "#050506", "2": "#131317", "3": "#1c1c21", "4": "#2b2b32" };

const chance = (a: number, b: number) => {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

/** `many` slats, `w` wide, as paths: it's far too big for a grid */
export function slats(w: number, many: number): Stroke[] {
  const d = { "2": `M0 0h${w}v${many * SLAT}h-${w}z`, "0": "", "3": "", "4": "" };
  for (let n = 0; n < many; n++) {
    const y = n * SLAT;
    d["4"] += `M0 ${y}h${w}v1h-${w}z`;
    d["0"] += `M0 ${y + SLAT - GROOVE}h${w}v${GROOVE}h-${w}z`;
    // a streak of grain here and there
    for (let k = 0; k < w / 70; k++) {
      const long = 8 + Math.floor(chance(n, k) * 26);
      d["3"] += `M${Math.floor((k + chance(k, n + 9)) * 70)} ${y + 4 + Math.floor(chance(n + 3, k) * (SLAT - GROOVE - 7))}h${long}v1h-${long}z`;
    }
  }
  return Object.entries(d).map(([letter, path]) => ({ letter, d: path }));
}

/** a hook, its plate in a groove: `long` is how far down it hangs */
export function hook(long: number) {
  const g = new Grid(10, 8 + long);
  g.over(box(0, 0, 10, 8), "c", "m", "b");
  if (long) g.over(box(3, 5, 4, long + 3), "c", "m", "b");
  return g.over(box(3, 3, 4, 4), "m", "a", "b");
}

/** a whiteboard, with two pens and a rubber on its tray */
const TRAY = 8;
export function whiteboard(w: number, h: number) {
  const g = new Grid(w, h);
  const tall = h - TRAY;
  g.over(box(0, 0, w, tall), "c").shape(box(3, 3, w - 6, tall - 6), "e", "b", "a").shape(box(4, 4, w - 8, tall - 8), "e", "e", "e");
  g.over(box(10, tall + 3, w - 20, 4), "e");
  g.over(box(20, tall, 15, 3), "c").rect(31, tall, 4, 3, "x");
  g.over(box(39, tall, 15, 3), "c").rect(50, tall, 4, 3, "a");
  return g.over(box(w - 38, tall - 2, 18, 5), "c").rect(w - 37, tall + 1, 16, 1, "k");
}

/** a note, taped up by its top edge, one corner of it curling up */
const CURL = 8;
export function note(w: number, h: number) {
  const g = new Grid(w, h, 4);
  const cut = (i: number, j: number) => w - 1 - i + (h - 1 - j) < CURL;
  const sheet: Inside = (i, j) => i >= 0 && j >= 0 && i < w && j < h && !cut(i, j);
  g.shape(sheet, "c", "b", "k");
  // the corner that's turned over, lit
  g.over((i, j) => i >= w - CURL && j >= h - CURL && i < w && j < h && !cut(i, j) && i - (w - CURL) + (j - (h - CURL)) >= 0, "d", "m", "b");
  const tape = Math.round(w / 2) - 11;
  return g.over(box(tape, -4, 22, 7), "b", "m", "d");
}

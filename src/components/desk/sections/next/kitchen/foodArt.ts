import { Grid } from "../../../pixel/grid";
import { box, oval, turned, type Inside } from "../../awardShapes";

/**
 * What goes into the cooking, drawn as the rest of the desk is, each seen
 * straight on: in the greys, with the light on the one thing in it you'd look for.
 * No React in here, so Node can draw it out.
 */

export type Art = { readonly w: number; readonly h: number; rows: () => readonly string[] };

const all =
  (...parts: readonly Inside[]): Inside =>
  (i, j) =>
    parts.some((inside) => inside(i, j));

/** an ear of wheat, its stalk's foot at `x`, `y` */
function wheat(g: Grid, x: number, y: number, ink: string, dim: string) {
  g.rect(x, y - 17, 1, 18, dim);
  for (let n = 0; n < 4; n++) {
    const at = y - 9 - n * 4;
    g.rect(x - 3, at - 2, 1, 2, ink).rect(x - 2, at - 1, 1, 2, ink).rect(x - 1, at, 1, 2, dim);
    g.rect(x + 3, at - 2, 1, 2, ink).rect(x + 2, at - 1, 1, 2, ink).rect(x + 1, at, 1, 2, dim);
  }
  g.rect(x, y - 27, 1, 4, ink).rect(x - 1, y - 25, 1, 2, ink).rect(x + 1, y - 25, 1, 2, ink);
}

/** a bag of flour, its top folded down */
function flour() {
  const g = new Grid(48, 62);
  // the sack, a bit fuller at its foot
  g.over(turned(24, 8, 54, (y) => 20 + (y < 30 ? 0 : Math.min(2.6, (y - 30) * 0.16)) - (y > 51 ? (y - 51) * 1.2 : 0)), "c");
  // its sides go in
  g.rect(8, 16, 1, 42, "e").rect(39, 16, 1, 42, "e").rect(9, 18, 1, 38, "b");
  // the fold, and the crease under it
  g.over(box(3, 2, 42, 12), "c", "a", "k").rect(5, 8, 38, 1, "e").rect(5, 9, 38, 1, "b");
  // its label
  g.over(box(12, 21, 24, 33), "k", "b", "b");
  wheat(g, 24, 50, "x", "y");
  return g;
}

/** a stick of butter, its wrapper folded back off one end */
function butter() {
  const g = new Grid(58, 27);
  g.over(box(2, 6, 54, 21), "x", "n", "y");
  g.rect(3, 7, 28, 2, "v").rect(3, 25, 28, 1, "z");
  // a slice cut nearly off
  g.rect(12, 7, 1, 19, "y").rect(13, 7, 1, 19, "v");
  // the wrapper, and where it's folded back
  g.over(box(27, 5, 31, 22), "c");
  for (let x = 34; x < 55; x += 5) g.rect(x, 6, 1, x % 10 === 4 ? 8 : 5, "a");
  g.rect(34, 18, 17, 2, "b").rect(34, 21, 11, 1, "b");
  g.over((i, j) => j >= 3 && j < 27 && i >= 23 - ((j * 5) % 3) && i < 30, "b", "a", "e");
  return g;
}

/** an egg, sat on `foot` */
const egg = (cx: number, foot: number, r: number): Inside => (i, j) => {
  const up = foot - j - 0.5;
  const tall = r * 2.55;
  if (up < 0 || up > tall) return false;
  const v = up / tall;
  // (fuller below its middle)
  return Math.abs(i + 0.5 - cx) < r * Math.sqrt(Math.max(0, 1 - (2 * v - 1) ** 2)) * (1.1 - v * 0.22);
};

/** a box of eggs, open */
function eggs() {
  const g = new Grid(62, 40);
  // its lid, stood up behind them
  g.over((i, j) => box(3, 1, 56, 24)(i, j) && !(j < 4 && (i < 6 || i > 55)), "e", "b", "k");
  for (let n = 0; n < 4; n++) g.shape(oval(10.5 + n * 13.7, 10, 5, 6), "k", "k", "c");
  // the eggs in it
  for (let n = 0; n < 4; n++) {
    const cx = 10.5 + n * 13.7;
    g.over(egg(cx, 33, 5.8), "a", "n", "m");
    g.rect(Math.round(cx - 3), 23, 2, 3, "n").rect(Math.round(cx + 2), 27, 2, 5, "m");
  }
  // and what they sit in: a dip for each
  g.over((i, j) => j >= 27 && j < 39 && i >= 1 && i < 61 && j - 27 >= 4 * Math.max(0, 1 - Math.abs(((i - 3.6) % 13.7) - 6.9) / 5) ** 0.7 && !(j > 35 && (i < 3 || i > 58)), "c", "a", "e");
  for (let n = 0; n < 5; n++) g.rect(Math.round(3 + n * 13.7), 31, 1, 6, "e");
  // a clasp
  return g.over(box(27, 32, 8, 4), "x", "v", "y");
}

/** a jar of peanut butter */
function peanutButter() {
  const g = new Grid(40, 50);
  const jar = turned(20, 11, 38, (y) => (y < 3 ? 15 + y : y > 35 ? 18 - (y - 35) : 18.5));
  g.over(jar, "y", "a", "b");
  // (what's in it's not quite level)
  g.tint(jar, (i, j) => (j < 16 + Math.sin(i * 0.45) * 1.4 ? "k" : i < 6 ? "x" : i > 34 ? "z" : undefined));
  g.over(box(2, 22, 36, 19), "e", "b", "k");
  // a peanut on its label
  const nut = all(oval(16, 31.5, 5.4, 4.8), oval(24.6, 31.5, 5.4, 4.8), box(16, 28, 9, 7));
  g.shape(nut, "x", "v", "y");
  for (const [x, y] of [[13, 30], [16, 33], [18, 29], [22, 32], [25, 29], [27, 33]]) g.set(x, y, "y");
  // its lid, ribbed
  g.over(box(3, 1, 34, 10), "c");
  for (let x = 6; x < 35; x += 3) g.rect(x, 4, 1, 6, "e");
  return g.rect(4, 2, 32, 1, "b");
}

/** a carton of milk */
function milk() {
  const g = new Grid(36, 60);
  g.over(box(2, 20, 32, 39), "c");
  // its side, away from the light
  g.rect(26, 21, 7, 37, "e").rect(25, 21, 1, 37, "b");
  // the top, sloping in to where it's pinched together
  g.over((i, j) => j >= 7 && j < 21 && i >= 2 + (20 - j) * 0.42 && i < 34 - (20 - j) * 0.42, "c", "a", "k");
  g.over(box(7, 1, 22, 8), "c").rect(9, 5, 18, 1, "e");
  // a drop on its front
  const drop: Inside = (i, j) => {
    const [x, y] = [i + 0.5 - 14, j - 28];
    if (y < 0 || y > 20) return false;
    return Math.abs(x) < (y < 11 ? y * 0.62 : Math.sqrt(Math.max(0, 1 - ((y - 11.6) / 8.6) ** 2)) * 7);
  };
  g.shape(drop, "a", "n", "m").rect(10, 39, 1, 4, "n").rect(11, 43, 1, 1, "n");
  return g;
}

/** a pepper */
function pepper() {
  const g = new Grid(36, 50);
  // broad at its shoulders, and three bumps at its foot
  const body: Inside = (i, j) => {
    const [x, t] = [Math.abs(i + 0.5 - 18), (j - 11) / 36];
    if (t < 0 || t > 1) return false;
    const wide = 17.4 * Math.min(1, 0.74 + t * 2.6) * (1 - 0.4 * t ** 2.2);
    const foot = 0.86 + 0.14 * Math.abs(Math.cos((x / 12) * Math.PI)) - (x > 9 ? (x - 9) * 0.03 : 0);
    const top = 0.09 * Math.max(0, 1 - Math.abs(x - 1) / 7);
    return x < wide && t < foot && t > top;
  };
  g.over(body, "x", "v", "y");
  // between its lobes, and the shine on it
  for (let y = 18; y < 43; y++) {
    const t = (y - 18) / 25;
    g.set(Math.round(11 + Math.sin(t * 2.4) * 1.6), y, "y").set(Math.round(25 - Math.sin(t * 2.4) * 1.6), y, "y");
    if (y > 27) g.set(Math.round(31 - t * 4.4), y, "y");
  }
  g.rect(4, 18, 2, 11, "n").rect(5, 16, 2, 2, "n").rect(15, 20, 1, 9, "v").rect(28, 18, 1, 5, "v");
  // its stalk, bent over
  g.over((i, j) => j >= 1 && j < 13 && Math.abs(i + 0.5 - 18 - Math.max(0, 7 - j) ** 1.5 * 0.42) < 2.6, "c", "a", "k");
  return g.over((i, j) => j >= 11 && j < 15 && Math.abs(i + 0.5 - 18) < 7.5 - Math.abs(j - 12) * 1.3, "c", "a", "k");
}

/** a spoon of peanut butter, stood up */
function spoon() {
  const g = new Grid(26, 60);
  g.over(turned(13, 24, 35, (y) => (y < 6 ? 3.4 - y * 0.2 : 2.2 + (y > 24 ? (y - 24) * 0.12 : 0))), "c");
  g.over(oval(13, 15, 9.6, 12.6), "c");
  // heaped, with a swirl in it
  const heap: Inside = (i, j) => oval(13, 13, 11.4, 9.4)(i, j) || oval(12, 5.4, 5.6, 4.6)(i, j) || oval(18, 21, 4.4, 3.4)(i, j);
  g.over(heap, "y", "v", "z");
  for (const [x, y, w] of [[8, 5, 5], [6, 9, 9], [5, 10, 3], [15, 10, 5], [7, 14, 10], [17, 15, 4], [11, 18, 7]]) g.rect(x, y, w, 1, "x");
  return g.rect(8, 6, 3, 1, "n").rect(5, 11, 2, 1, "n");
}

export const FOODS: Record<string, Art> = { flour: flour(), butter: butter(), eggs: eggs(), "peanut butter": peanutButter(), milk: milk(), pepper: pepper(), spoon: spoon() };

/** how far down something that's stood on its foot goes */
export const footOf = (art: Art) => art.rows().findLastIndex((row) => /[^.]/.test(row)) + 1;

/** how far the scissors kept off it, and how small a dent they didn't follow */
const [EDGE, DENT] = [3, 7];

/** how far apart two pixels are, going round corners as scissors would */
const apart = (x: number, y: number) => Math.max(Math.abs(x), Math.abs(y), (Math.abs(x) + Math.abs(y)) * 0.72);

/** which are within `r` of one that's `on` */
function near(on: readonly boolean[], w: number, h: number, r: number) {
  const out = on.slice();
  const R = Math.ceil(r);
  const round: [number, number][] = [];
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) if (apart(x, y) <= r) round.push([x, y]);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      // (only its edge can reach further than it does itself)
      if (!on[y * w + x] || (on[y * w + x - 1] && on[y * w + x + 1] && on[(y - 1) * w + x] && on[(y + 1) * w + x])) continue;
      for (const [i, j] of round) if (x + i >= 0 && y + j >= 0 && x + i < w && y + j < h) out[(y + j) * w + x + i] = true;
    }
  return out;
}

/** something cut out of paper, a little way off its edge all round */
export function cutOut(art: Art): Art {
  const spare = EDGE + DENT + 1;
  const [w, h] = [art.w + spare * 2, art.h + spare * 2];
  const rows = art.rows();
  const on = Array.from({ length: w * h }, (_, n) => (rows[Math.floor(n / w) - spare]?.[(n % w) - spare] ?? ".") !== ".");
  const wide = near(on, w, h, EDGE + DENT);
  // and back in again, which leaves its dents filled
  const outside = near(wide.map((it) => !it), w, h, DENT);
  const paper = outside.map((it) => !it);
  const out = Array.from({ length: art.h + EDGE * 2 }, (_, y) =>
    Array.from({ length: art.w + EDGE * 2 }, (_, x) => {
      const at = (y + spare - EDGE) * w + x + spare - EDGE;
      if (on[at]) return rows[y - EDGE][x - EDGE];
      if (!paper[at]) return ".";
      // (its own edge first, or a pale one's lost on the paper)
      if (on[at - 1] || on[at + 1] || on[at - w] || on[at + w]) return "k";
      return !paper[at + w] || !paper[at + 1] ? "m" : "a";
    }).join(""),
  );
  return { w: art.w + EDGE * 2, h: art.h + EDGE * 2, rows: () => out };
}

export const CUT_OUT: Record<string, Art> = Object.fromEntries(Object.entries(FOODS).map(([food, art]) => [food, cutOut(art)]));

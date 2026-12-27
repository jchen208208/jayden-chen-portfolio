/**
 * What stands on About's tennis shelf (`trophyShelf.tsx`), drawn as the rest
 * of its awards are (`awardArt.ts`).
 */

import { Grid } from "../pixel/grid";
import { box, metal, oval, turned, without, type Inside } from "./awardShapes";

/** small lettering, for what's engraved */
export const SMALL: Record<string, readonly string[]> = {
  C: ["###", "#..", "#..", "#..", "###"],
  E: ["###", "#..", "##.", "#..", "###"],
  H: ["#.#", "#.#", "###", "#.#", "#.#"],
  I: ["#", "#", "#", "#", "#"],
  L: ["#..", "#..", "#..", "#..", "###"],
  N: ["#..#", "##.#", "#.##", "#..#", "#..#"],
  O: ["###", "#.#", "#.#", "#.#", "###"],
  P: ["###", "#.#", "###", "#..", "#.."],
  R: ["##.", "#.#", "##.", "#.#", "#.#"],
  S: ["###", "#..", "###", "..#", "###"],
  T: ["###", ".#.", ".#.", ".#.", ".#."],
  U: ["#.#", "#.#", "#.#", "#.#", "###"],
  "1": [".#.", "##.", ".#.", ".#.", "###"],
  "6": ["###", "#..", "###", "#.#", "###"],
  "8": ["###", "#.#", "###", "#.#", "###"],
};
/** and big, for a podium's steps */
const BIG: Record<string, readonly string[]> = {
  "1": ["..##.", ".###.", "..##.", "..##.", "..##.", "..##.", ".####"],
  "2": [".###.", "##.##", "...##", "..##.", ".##..", "##...", "#####"],
  "3": ["####.", "...##", "...##", ".###.", "...##", "...##", "####."],
};
export function letter(g: Grid, x: number, y: number, text: string, face: typeof SMALL, ink: string) {
  for (const l of text) {
    g.put(x, y, face[l].map((row) => row.replaceAll("#", ink)));
    x += face[l][0].length + 1;
  }
}

/** a tennis ball, in the letters that can be coloured (`awardArt.ts`), its
 *  seam curving in from either side; `spin`, radians */
export function ball(g: Grid, cx: number, cy: number, r: number, spin = 0) {
  const [c, s] = [Math.cos(0.347 + spin), Math.sin(0.347 + spin)];
  const on = oval(cx, cy, r);
  g.over(on, "M", "A", "B");
  g.tint(on, (i, j) => {
    const [x, y] = [(i + 0.5 - cx) / r, (j + 0.5 - cy) / r];
    const seam = [1, -1].some((side) => Math.abs(Math.hypot(x * c + y * s - side * 1.32, y * c - x * s) - 0.95) < 0.5 / r + 0.02);
    return seam ? "A" : x + y > 0.75 ? "C" : undefined;
  });
}

/** a racket seen flat, its head's middle at (`x`, `y`), leaning `lean` radians:
 *  the frame, and the strings in it */
function racket(x: number, y: number, lean: number, size: number) {
  const [c, s] = [Math.cos(lean), Math.sin(lean)];
  /** where a pixel is on it: across, and down from the head's middle */
  const at = (i: number, j: number) => {
    const [a, b] = [i + 0.5 - x, j + 0.5 - y];
    return [(a * c + b * s) / size, (b * c - a * s) / size] as const;
  };
  const head = (i: number, j: number, by: number) => {
    const [a, b] = at(i, j);
    return (a / (5.6 - by)) ** 2 + (b / (7 - by)) ** 2 <= 1;
  };
  const rim = 1.05 / size;
  const frame: Inside = (i, j) => {
    const [a, b] = at(i, j);
    if (head(i, j, 0) && !head(i, j, rim)) return true;
    // the throat, the shaft and the grip
    return b > 6 && b < 21 && Math.abs(a) < (b < 8.5 ? 1.9 - (b - 6) * 0.4 : b < 14 ? 0.68 / size : 1.25);
  };
  const strings: Inside = (i, j) => head(i, j, rim) && (i + j) % 2 === 0;
  return { frame, strings };
}

/** two of them crossed, their grips below; `wide`: how much of their width
 *  shows, on something that's turning */
function crossed(g: Grid, cx: number, y: number, size: number, wide = 1) {
  for (const side of [1, -1]) {
    const { frame, strings } = racket(cx + side * 7.4 * size, y, side * 0.6, size);
    const seen = (on: Inside): Inside => (wide === 1 ? on : (i, j) => on(cx + (i + 0.5 - cx) / wide - 0.5, j));
    g.shape(seen(strings), "B", "B", "B").shape(seen(frame), "A", "A", "M");
  }
}

/* ── two cups, for two titles in one year ──────────────────────────────────── */

/** one of them: `cx` its middle, `y` the top of its lip, and its ball `up` out
 *  of it */
function lovingCup(g: Grid, cx: number, y: number, deep: number, age: string, up: number) {
  for (const side of [-1, 1]) g.over(without(oval(cx + side * 10, y + 8, 6, 7), oval(cx + side * 10, y + 8, 4, 5)), "c");
  ball(g, cx, y - 2 - up, 6.5, up * 0.12);
  const bowl = (row: number) => 2.4 + 8.1 * Math.sqrt(Math.max(0, 1 - (row / deep) ** 2.2));
  g.over(turned(cx, y + 2, deep, bowl), "e").tint(turned(cx, y + 2, deep, bowl), metal(cx, (j) => bowl(j - y - 2)));
  g.over(box(cx - 11.5, y, 23, 3), "c").rect(cx - 9.5, y + 1, 5, 1, "m");
  const stem = y + 2 + deep;
  g.over(turned(cx, stem - 1, 9, (r) => (r < 1 ? 4 : r < 3 ? 2 : r < 5 ? 3.5 : 2 + (r - 4) * 1.4)), "c");
  g.over(box(cx - 9.5, stem + 8, 19, 3), "e").over(box(cx - 11.5, stem + 11, 23, 13), "e");
  g.over(box(cx - 7.5, stem + 13, 15, 9), "M", "A", "B");
  letter(g, cx - 5.5, stem + 15, age, SMALL, "G");
}

/** `up`: how high each one's ball has popped */
export function cups(up: readonly [number, number] = [0, 0], g = new Grid(57, 64)) {
  lovingCup(g, 16.5, 25, 13, "U16", up[0]);
  lovingCup(g, 40.5, 12, 26, "U18", up[1]);
  return g;
}

/* ── a pair of glass plaques, one each for the two of a doubles team ───────── */

/** `apart`: how far each has moved off from the other (or into it, under 0);
 *  `ring`: they've just touched */
export function glass(apart = 0, ring = false, g = new Grid(53, 60)) {
  /** a slab of it on its foot, the light slanting across; `seen` is whatever's
   *  behind, through it */
  const slab = (x: number, y: number, w: number, h: number) => {
    const face = box(x, y, w, h);
    g.over(face, "k", "a", "m").tint(face, (i, j) => {
      const t = i - x + (j - y) * 0.55;
      if (t > 9 && t < 16) return "e";
      if (t > 18 && t < 20) return "c";
      // how thick it is, down its far side and along its bottom
      if (i === x + w - 4 || j === y + h - 4) return "c";
      return undefined;
    });
  };
  const [back, front] = [-apart, apart];
  slab(1 + back, 1, 29, 50);
  g.over(box(back, 50, 20, 10), "e").rect(3 + back, 54, 14, 2, "c");
  slab(20 + front, 8, 32, 43);
  g.rect(29 + back, 10, 1, 37, "e");
  crossed(g, 35 + front, 20.5, 1.02);
  g.over(box(18 + front, 50, 35, 10), "e").over(box(24 + front, 53, 23, 4), "M", "A", "B").rect(26 + front, 54, 19, 1, "G");
  if (ring) for (const [x, y, w, h] of [[34, -2, 1, 4], [39, 0, 2, 1], [41, -1, 2, 1], [28, -5, 1, 4], [42, 3, 4, 1]]) g.rect(x, y, w, h, "a");
  return g;
}

/* ── a silver plate on its stand ───────────────────────────────────────────── */

/** `wide`: how much of its width shows as it spins, its back under 0 */
export function plate(wide = 1, g = new Grid(51, 60)) {
  const [cx, cy] = [25.5, 25.5];
  // edge on it's still as thick as the plate is
  const round = Math.max(0.09, Math.abs(wide));
  const disc = (r: number) => oval(cx, cy, r * round, r);
  /** a dished ring of it: pale where it faces the light, and again, dimmer,
   *  where the light comes back off its far side */
  const dished = (away: 1 | -1): ((i: number, j: number) => string | undefined) => (i, j) => {
    const turn = Math.atan2(j + 0.5 - cy, (i + 0.5 - cx) / round) / Math.PI;
    const from = (at: number) => 1 - Math.abs(Math.abs(turn - at) - 1);
    const [near, far] = away === 1 ? [from(-0.75), from(0.25)] : [from(0.25), from(-0.75)];
    return near < 0.07 ? "m" : near < 0.2 ? "c" : far < 0.08 ? "c" : undefined;
  };
  g.over(disc(25.4), "e").tint(disc(24.6), dished(1));
  if (round > 0.2) {
    // a rope round its edge, then the well
    g.tint(disc(25.4), (i, j) => (!disc(22.6)(i, j) && disc(23.6)(i, j) ? ((i + j) % 2 ? "b" : "k") : undefined));
    g.shape(disc(17.4), "e", "b", "a").shape(disc(16.4), "e", "k", "e").tint(disc(15.6), dished(-1));
    if (wide > 0) crossed(g, cx, 20, 1, round);
  }
  g.over(box(11, 47, 29, 5), "e").over(box(7, 52, 37, 8), "e").over(box(15, 54, 21, 4), "M", "A", "B").rect(17, 55, 17, 1, "G");
  return g;
}

/* ── a podium, a ball on every step ────────────────────────────────────────── */

/** `up`: how high the balls have hopped, second's, third's and first's */
export function podium(up: readonly [number, number, number] = [0, 0, 0], g = new Grid(55, 56)) {
  for (const [n, [x, y, place, w]] of ([[0, 32, "2", 18], [37, 38, "3", 18], [18, 22, "1", 19]] as const).entries()) {
    ball(g, x + w / 2, y - 5.5 - up[n], 6, up[n] * 0.12);
    g.over(box(x, y, w, 56 - y), "e").rect(x + 1, y + 1, w - 2, 2, "c");
    letter(g, x + Math.round((w - 5) / 2), y + 7, place, BIG, place === "1" ? "M" : "m");
  }
  return g;
}

/* ── a globe on its stand ──────────────────────────────────────────────────── */

/** the world's lands, roughly: corners as longitude, latitude */
const LANDS = [
  [[-166, 66], [-156, 71], [-128, 70], [-110, 73], [-95, 72], [-82, 73], [-72, 71], [-64, 64], [-77, 62], [-78, 53], [-83, 55], [-93, 59], [-94, 63], [-86, 66], [-80, 66], [-72, 60], [-60, 56], [-55, 51], [-66, 49], [-61, 45], [-70, 42], [-76, 35], [-81, 30], [-80, 25], [-84, 30], [-97, 28], [-97, 20], [-88, 21], [-84, 14], [-79, 8], [-85, 10], [-96, 15], [-105, 20], [-112, 29], [-120, 34], [-124, 42], [-124, 49], [-134, 58], [-150, 60], [-162, 56]],
  [[-79, 8], [-72, 12], [-60, 10], [-50, 2], [-35, -6], [-39, -18], [-48, -27], [-58, -38], [-65, -45], [-69, -55], [-75, -48], [-71, -20], [-81, -5]],
  [[-54, 60], [-43, 60], [-22, 70], [-20, 81], [-55, 82], [-70, 77], [-54, 70]],
  // Africa, Europe and Asia, Australia
  [[-6, 35], [10, 37], [20, 32], [32, 31], [43, 12], [51, 11], [40, -5], [40, -16], [33, -27], [26, -34], [18, -34], [12, -17], [9, 3], [-7, 5], [-17, 14], [-16, 24]],
  [[-9, 37], [-9, 43], [-1, 44], [-4, 48], [8, 54], [5, 60], [14, 68], [28, 71], [44, 67], [70, 73], [104, 77], [140, 73], [178, 69], [163, 60], [156, 52], [140, 55], [129, 42], [126, 35], [121, 39], [121, 30], [109, 21], [106, 9], [101, 13], [103, 2], [98, 9], [92, 22], [80, 15], [77, 8], [72, 20], [66, 25], [57, 26], [57, 18], [44, 13], [35, 29], [36, 36], [27, 37], [22, 38], [13, 45], [16, 39], [8, 44], [0, 38]],
  [[114, -22], [122, -18], [131, -12], [136, -13], [140, -17], [142, -11], [153, -27], [149, -38], [139, -36], [130, -32], [115, -34]],
] as const;

/** `turn`: how far round it's gone, degrees */
export function globe(turn = 0, g = new Grid(47, 64)) {
  const [cx, cy, r] = [23.5, 23.5, 18];
  // its foot, and the arm it turns in
  g.over(turned(cx, 45, 13, (row) => (row < 7 ? 2 : 2 + (row - 6) * 2.4)), "c");
  g.over(box(9, 58, 29, 6), "e");
  const lean = 0.41;
  const arm: Inside = (i, j) => without(oval(cx, cy, 23.4), oval(cx, cy, 20.6))(i, j) && (i + 0.5 - cx) * Math.cos(lean) + (j + 0.5 - cy) * Math.sin(lean) > -1.5;
  g.over(arm, "C", "A", "B");
  g.over(oval(cx, cy, r), "e");
  // the land on it, leaning as the earth does
  const [lat0, lon0] = [16 * (Math.PI / 180), -88 * (Math.PI / 180)];
  const land: Inside = (i, j) => {
    const [a, b] = [(i + 0.5 - cx) / r, -(j + 0.5 - cy) / r];
    const [x, y] = [a * Math.cos(lean) - b * Math.sin(lean), a * Math.sin(lean) + b * Math.cos(lean)];
    const z = Math.sqrt(1 - x * x - y * y);
    if (!(z > 0.12)) return false;
    const lat = Math.asin(y * Math.cos(lat0) + z * Math.sin(lat0)) * (180 / Math.PI);
    const from = (lon0 + Math.atan2(x, z * Math.cos(lat0) - y * Math.sin(lat0))) * (180 / Math.PI);
    const lon = turn ? ((((from - turn + 180) % 360) + 360) % 360) - 180 : from;
    return LANDS.some((points) => points.reduce((inside, [px, py], k) => {
      const [qx, qy] = points[(k + 1) % points.length];
      return py > lat !== qy > lat && lon < ((qx - px) * (lat - py)) / (qy - py) + px ? !inside : inside;
    }, false));
  };
  g.tint(oval(cx, cy, r), (i, j) => {
    const [x, y] = [(i + 0.5 - cx) / r, (j + 0.5 - cy) / r];
    const lit = -0.58 * x - 0.58 * y + 0.57 * Math.sqrt(Math.max(0, 1 - x * x - y * y));
    return land(i, j) ? (lit < 0.12 ? "b" : lit > 0.93 ? "a" : "m") : lit < 0.12 ? "k" : lit > 0.88 ? "c" : undefined;
  });
  return g;
}

/* ── the bag, full of trophies there's no room to stand up ─────────────────── */

/** a racket's handle sticking up out of something: its butt at (`x`, `y`),
 *  leaning `lean` px across for each one down */
function grip(g: Grid, x: number, y: number, long: number, lean: number) {
  const across = (j: number) => x + (j - y) * lean;
  const on: Inside = (i, j) => j >= y + 3 && j < y + long && Math.abs(i + 0.5 - across(j)) < 3;
  g.over(on, "e").tint(on, (i, j) => ((j + Math.floor((i - across(j)) / 2) + 400) % 5 < 1 ? "k" : "c"));
  g.over((i, j) => j >= y && j < y + 4 && Math.abs(i + 0.5 - across(j)) < 4, "c");
}

/** `up`: how high what's in it has jumped, back to front; `rattle`: how far to
 *  the right the bag is */
export function haul(up: readonly [number, number, number, number] = [0, 0, 0, 0], rattle = 0, g = new Grid(63, 64)) {
  const x = rattle;
  // the far side of its mouth, and what's in it, back to front: two rackets,
  // a tall trophy with a ball on it, two cups
  g.over(oval(31.5 + x, 40, 28, 6), "k", "c", "k");
  grip(g, 48, 9 - up[0], 34, -0.12);
  grip(g, 56, 14 - up[0], 30, -0.26);
  g.over(box(25, 16 - up[1], 7, 26), "e").tint(box(25, 16 - up[1], 7, 26), (i) => (i === 27 ? "m" : undefined)).over(box(22, 13 - up[1], 13, 4), "c");
  ball(g, 28.5, 7.5 - Math.round(up[1] * 1.6), 6.5);
  const small = (cx: number, y: number, deep: number) => {
    for (const side of [-1, 1]) g.over(without(oval(cx + side * 7, y + 6, 4.6, 5.2), oval(cx + side * 7, y + 6, 2.8, 3.4)), "c");
    const bowl = (row: number) => 2 + 5.8 * Math.sqrt(Math.max(0, 1 - (row / deep) ** 2.2));
    g.over(turned(cx, y + 2, deep, bowl), "e").tint(turned(cx, y + 2, deep, bowl), metal(cx, (j) => bowl(j - y - 2)));
    g.over(box(cx - 8.5, y, 17, 3), "c").rect(cx - 6.5, y + 1, 4, 1, "m");
    g.over(box(cx - 2.5, y + 1 + deep, 5, 12), "c");
  };
  small(14.5, 20 - up[2], 15);
  small(41.5, 25 - up[3], 13);
  // the bag: its near side, sagging a little along the zip, its ends rounded
  const zip = (i: number) => 40 + 3.4 * (1 - ((i + 0.5 - 31.5 - x) / 30) ** 2);
  const side: Inside = (i, j) => {
    const off = Math.abs(i + 0.5 - 31.5 - x);
    if (j < zip(i) || j >= 64 || off > 31) return false;
    const corner = Math.max(0, off - 24);
    return corner === 0 || j + 0.5 < 57 + Math.sqrt(Math.max(0, 49 - corner * corner));
  };
  g.over(side, "e");
  // the zip's teeth, a panel at either end, and the pocket on its front
  g.tint(side, (i, j) => (j < zip(i) + 3 ? (i % 2 ? "m" : "k") : Math.abs(Math.abs(i + 0.5 - 31.5 - x) - 21) < 1 ? "k" : undefined));
  g.over(box(20 + x, 50, 23, 11), "e", "c", "k").rect(22 + x, 52, 19, 1, "b").rect(38 + x, 53, 2, 3, "m");
  // its strap, slung down over the front
  const strap: Inside = (i, j) => {
    const d = Math.hypot((i + 0.5 - 31.5 - x) / 1.5, j + 0.5 - 42);
    return j > 42 && d < 12.4 && d > 9.4;
  };
  g.over(strap, "c");
  // a medal hung over its edge
  for (const way of [1, -1]) g.over((i, j) => j >= 40 && j < 50 && Math.abs(i + 0.5 - x - (51.5 + way * (3.2 - (j - 40) * 0.3))) < 1.6, "C", "A", "B");
  g.over(oval(51.5 + x, 53.5, 4.6), "M", "A", "B").rect(51 + x, 52, 1, 4, "A").rect(49 + x, 53, 5, 1, "A");
  return g;
}

export const TENNIS_ART = { cups: cups(), glass: glass(), plate: plate(), podium: podium(), globe: globe(), haul: haul() };

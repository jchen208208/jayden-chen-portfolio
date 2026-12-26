/**
 * What stands on About's tennis shelf (`trophyShelf.tsx`), drawn as the rest
 * of its awards are (`awardArt.ts`).
 */

import { Grid } from "../pixel/grid";
import { box, metal, oval, turned, without, type Inside } from "./awardShapes";

/** small lettering, for what's engraved */
const SMALL: Record<string, readonly string[]> = {
  E: ["###", "#..", "##.", "#..", "###"],
  H: ["#.#", "#.#", "###", "#.#", "#.#"],
  I: ["#", "#", "#", "#", "#"],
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
function letter(g: Grid, x: number, y: number, text: string, face: typeof SMALL, ink: string) {
  for (const l of text) {
    g.put(x, y, face[l].map((row) => row.replaceAll("#", ink)));
    x += face[l][0].length + 1;
  }
}

/** a tennis ball, its seam curving in from either side */
function ball(g: Grid, cx: number, cy: number, r: number) {
  const on = oval(cx, cy, r);
  g.over(on, "m");
  g.tint(on, (i, j) => {
    const [x, y] = [(i + 0.5 - cx) / r, (j + 0.5 - cy) / r];
    const seam = [1, -1].some((side) => Math.abs(Math.hypot(x * 0.94 + y * 0.34 - side * 1.32, y * 0.94 - x * 0.34) - 0.95) < 0.5 / r + 0.02);
    return seam ? "a" : x + y > 0.75 ? "c" : undefined;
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

/** two of them crossed, their grips below */
function crossed(g: Grid, cx: number, y: number, size: number) {
  for (const side of [1, -1]) {
    const { frame, strings } = racket(cx + side * 7.4 * size, y, side * 0.6, size);
    g.shape(strings, "b", "b", "b").shape(frame, "a", "a", "m");
  }
}

/* ── two cups, for two titles in one year ──────────────────────────────────── */

/** one of them: `cx` its middle, `y` the top of its lip */
function lovingCup(g: Grid, cx: number, y: number, deep: number, age: string) {
  for (const side of [-1, 1]) g.over(without(oval(cx + side * 10, y + 8, 6, 7), oval(cx + side * 10, y + 8, 4, 5)), "c");
  ball(g, cx, y - 2, 6.5);
  const bowl = (row: number) => 2.4 + 8.1 * Math.sqrt(Math.max(0, 1 - (row / deep) ** 2.2));
  g.over(turned(cx, y + 2, deep, bowl), "e").tint(turned(cx, y + 2, deep, bowl), metal(cx, (j) => bowl(j - y - 2)));
  g.over(box(cx - 11.5, y, 23, 3), "c").rect(cx - 9.5, y + 1, 5, 1, "m");
  const stem = y + 2 + deep;
  g.over(turned(cx, stem - 1, 9, (r) => (r < 1 ? 4 : r < 3 ? 2 : r < 5 ? 3.5 : 2 + (r - 4) * 1.4)), "c");
  g.over(box(cx - 9.5, stem + 8, 19, 3), "e").over(box(cx - 11.5, stem + 11, 23, 13), "e");
  g.over(box(cx - 7.5, stem + 13, 15, 9), "m");
  letter(g, cx - 5.5, stem + 15, age, SMALL, "g");
}

function cups() {
  const g = new Grid(57, 64);
  lovingCup(g, 16.5, 25, 13, "U16");
  lovingCup(g, 40.5, 12, 26, "U18");
  return g;
}

/* ── a pair of glass plaques, one each for the two of a doubles team ───────── */

function glass() {
  const g = new Grid(53, 60);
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
  slab(1, 1, 29, 50);
  slab(20, 8, 32, 43);
  g.rect(29, 10, 1, 37, "e");
  crossed(g, 35, 20.5, 1.02);
  g.over(box(0, 50, 20, 10), "e").rect(3, 54, 14, 2, "c");
  g.over(box(18, 50, 35, 10), "e").over(box(24, 53, 23, 4), "m").rect(26, 54, 19, 1, "g");
  return g;
}

/* ── a silver plate on its stand ───────────────────────────────────────────── */

function plate() {
  const g = new Grid(51, 60);
  const [cx, cy] = [25.5, 25.5];
  /** a dished ring of it: pale where it faces the light, and again, dimmer,
   *  where the light comes back off its far side */
  const dished = (away: 1 | -1): ((i: number, j: number) => string | undefined) => (i, j) => {
    const turn = Math.atan2(j + 0.5 - cy, i + 0.5 - cx) / Math.PI;
    const from = (at: number) => 1 - Math.abs(Math.abs(turn - at) - 1);
    const [near, far] = away === 1 ? [from(-0.75), from(0.25)] : [from(0.25), from(-0.75)];
    return near < 0.07 ? "m" : near < 0.2 ? "c" : far < 0.08 ? "c" : undefined;
  };
  g.over(oval(cx, cy, 25.4), "e").tint(oval(cx, cy, 24.6), dished(1));
  // a rope round its edge, then the well
  g.tint(oval(cx, cy, 25.4), (i, j) => (!oval(cx, cy, 22.6)(i, j) && oval(cx, cy, 23.6)(i, j) ? ((i + j) % 2 ? "b" : "k") : undefined));
  g.shape(oval(cx, cy, 17.4), "e", "b", "a").shape(oval(cx, cy, 16.4), "e", "k", "e").tint(oval(cx, cy, 15.6), dished(-1));
  crossed(g, cx, 20, 1);
  g.over(box(11, 47, 29, 5), "e").over(box(7, 52, 37, 8), "e").over(box(15, 54, 21, 4), "m").rect(17, 55, 17, 1, "g");
  return g;
}

/* ── a podium, a ball on every step ────────────────────────────────────────── */

function podium() {
  const g = new Grid(55, 56);
  for (const [x, y, place, w] of [[0, 32, "2", 18], [37, 38, "3", 18], [18, 22, "1", 19]] as const) {
    ball(g, x + w / 2, y - 5.5, 6);
    g.over(box(x, y, w, 56 - y), "e").rect(x + 1, y + 1, w - 2, 2, "c");
    letter(g, x + Math.round((w - 5) / 2), y + 7, place, BIG, "m");
  }
  return g;
}

/* ── a globe on its stand ──────────────────────────────────────────────────── */

/** the Americas and Greenland, roughly: corners as longitude, latitude */
const LANDS = [
  [[-166, 66], [-156, 71], [-128, 70], [-110, 73], [-95, 72], [-82, 73], [-72, 71], [-64, 64], [-77, 62], [-78, 53], [-83, 55], [-93, 59], [-94, 63], [-86, 66], [-80, 66], [-72, 60], [-60, 56], [-55, 51], [-66, 49], [-61, 45], [-70, 42], [-76, 35], [-81, 30], [-80, 25], [-84, 30], [-97, 28], [-97, 20], [-88, 21], [-84, 14], [-79, 8], [-85, 10], [-96, 15], [-105, 20], [-112, 29], [-120, 34], [-124, 42], [-124, 49], [-134, 58], [-150, 60], [-162, 56]],
  [[-79, 8], [-72, 12], [-60, 10], [-50, 2], [-35, -6], [-39, -18], [-48, -27], [-58, -38], [-65, -45], [-69, -55], [-75, -48], [-71, -20], [-81, -5]],
  [[-54, 60], [-43, 60], [-22, 70], [-20, 81], [-55, 82], [-70, 77], [-54, 70]],
] as const;

function globe() {
  const g = new Grid(47, 64);
  const [cx, cy, r] = [23.5, 23.5, 18];
  // its foot, and the arm it turns in
  g.over(turned(cx, 45, 13, (row) => (row < 7 ? 2 : 2 + (row - 6) * 2.4)), "c");
  g.over(box(9, 58, 29, 6), "e");
  const lean = 0.41;
  const arm: Inside = (i, j) => without(oval(cx, cy, 23.4), oval(cx, cy, 20.6))(i, j) && (i + 0.5 - cx) * Math.cos(lean) + (j + 0.5 - cy) * Math.sin(lean) > -1.5;
  g.over(arm, "c");
  g.over(oval(cx, cy, r), "e");
  // the land on it, leaning as the earth does
  const [lat0, lon0] = [16 * (Math.PI / 180), -88 * (Math.PI / 180)];
  const land: Inside = (i, j) => {
    const [a, b] = [(i + 0.5 - cx) / r, -(j + 0.5 - cy) / r];
    const [x, y] = [a * Math.cos(lean) - b * Math.sin(lean), a * Math.sin(lean) + b * Math.cos(lean)];
    const z = Math.sqrt(1 - x * x - y * y);
    if (!(z > 0.12)) return false;
    const lat = Math.asin(y * Math.cos(lat0) + z * Math.sin(lat0)) * (180 / Math.PI);
    const lon = (lon0 + Math.atan2(x, z * Math.cos(lat0) - y * Math.sin(lat0))) * (180 / Math.PI);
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

/* ── a box of trophies, too many to stand on a shelf ───────────────────────── */

function haul() {
  const g = new Grid(59, 64);
  // what's in it, back to front: a racket, a tall one with a ball on it, two cups
  const { frame, strings } = racket(46.5, 12.5, 0.32, 1.35);
  g.shape(strings, "b", "b", "b").over(frame, "c");
  g.over(box(24, 16, 7, 26), "e").tint(box(24, 16, 7, 26), (i) => (i === 26 ? "m" : undefined)).over(box(21, 13, 13, 4), "c");
  ball(g, 27.5, 7.5, 6.5);
  const small = (cx: number, y: number, deep: number) => {
    for (const side of [-1, 1]) g.over(without(oval(cx + side * 7, y + 6, 4.6, 5.2), oval(cx + side * 7, y + 6, 2.8, 3.4)), "c");
    const bowl = (row: number) => 2 + 5.8 * Math.sqrt(Math.max(0, 1 - (row / deep) ** 2.2));
    g.over(turned(cx, y + 2, deep, bowl), "e").tint(turned(cx, y + 2, deep, bowl), metal(cx, (j) => bowl(j - y - 2)));
    g.over(box(cx - 8.5, y, 17, 3), "c").rect(cx - 6.5, y + 1, 4, 1, "m");
    g.over(box(cx - 2.5, y + 1 + deep, 5, 12), "c");
  };
  small(14.5, 20, 15);
  small(40.5, 25, 13);
  // the box: its side flaps folded out, its front, the tape down it, and what
  // someone's written on it
  const flap = (side: 1 | -1): Inside => (i, j) => {
    const u = (i + 0.5 - 29.5) * side - 23;
    const v = j + 0.5 - 38 - u * 0.75;
    return u > 0 && u < 6.5 && v > 0 && v < 9;
  };
  for (const side of [1, -1] as const) g.over(flap(side), "c");
  g.over(box(6, 38, 47, 26), "e").rect(7, 39, 45, 1, "k");
  g.rect(26, 39, 7, 8, "c").rect(26, 47, 7, 1, "k");
  letter(g, 9, 55, "TROPHIES", SMALL, "b");
  // a medal hung over its edge
  for (const side of [1, -1]) g.over((i, j) => j >= 36 && j < 47 && Math.abs(i + 0.5 - (45.5 + side * (3.4 - (j - 36) * 0.3))) < 1.6, "c");
  g.over(oval(45.5, 51, 5), "m").rect(45, 49, 1, 4, "a").rect(43, 50, 5, 1, "a");
  return g;
}

export const TENNIS_ART = { cups: cups(), glass: glass(), plate: plate(), podium: podium(), globe: globe(), haul: haul() };

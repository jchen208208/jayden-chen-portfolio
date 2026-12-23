/**
 * What's lying about in the collage: flowers, something to eat and drink, and
 * what goes with a camera. Pixels, lit like the desk's own objects, and the
 * light in whichever of its shades. Each is drawn at the angle it's put down at.
 */

import { Grid } from "../../footer/cast/grid";
import { band, bar, box, disc, paths, turned, type Drawn } from "../art";

type Turned = ReturnType<typeof turned>;

/** something `w` × `h`, turned, on a grid just big enough for it */
function put(w: number, h: number, deg: number, draw: (t: Turned) => void): Drawn {
  const [sin, cos] = [Math.abs(Math.sin((deg * Math.PI) / 180)), Math.abs(Math.cos((deg * Math.PI) / 180))];
  const g = new Grid(Math.ceil(w * cos + h * sin) + 2, Math.ceil(w * sin + h * cos) + 2);
  draw(turned(g, w, h, deg));
  return { w: g.w, h: g.h, paths: paths(g) };
}

/** a strip of negatives, `frames` long: hills, a face, the sea, a window. Hung
 *  up, it's by a clip on a nail. */
export const film = (deg: number, frames: number, hung = false) => {
  const H = frames * 17 + 2;
  const top = hung ? 12 : 0;
  return put(28, H + top, deg, (all) => {
    const t = { part: (inside: (u: number, v: number) => boolean, ...letters: [string, string?, string?]) => (all.part((u, v) => inside(u, v - top), ...letters), t) };
    t.part(box(0, 0, 28, H), "e", "a", "b");
    for (let y = 2.5; y < H - 3; y += 4.25) t.part(box(1.8, y, 2.2, 2.2), ".").part(box(24, y, 2.2, 2.2), ".");
    for (let i = 0; i < frames; i++) {
      const y = 2 + i * 17;
      const inside = (part: (u: number, v: number) => boolean) => (u: number, v: number) => u >= 6 && u <= 22 && v >= y && v <= y + 14.5 && part(u, v);
      t.part(box(6, y, 16, 14.5), "z");
      if (i % 4 === 0) t.part(inside(disc(17, y + 5, 2.6)), "v").part(inside((u, v) => v > y + 14 - Math.max(0, 8 - Math.abs(u - 11)) - Math.max(0, 5 - Math.abs(u - 19))), "y");
      if (i % 4 === 1) t.part(inside(disc(14, y + 16, 7)), "y").part(inside(disc(14, y + 6.5, 3.8)), "x");
      if (i % 4 === 2) t.part(inside((u, v) => v > y + 8), "y").part(inside(disc(12, y + 8, 3.4)), "x").part(inside((_, v) => v > y + 8 && Math.floor(v - y) % 3 === 0), "z");
      if (i % 4 === 3) t.part(inside(box(9, y + 3, 10, 9)), "x").part(inside(box(13.4, y + 3, 1.3, 9)), "z").part(inside(box(9, y + 7, 10, 1.3)), "z");
    }
    if (hung) all.part((u, v) => disc(14, 5, 4.4)(u, v) && !disc(14, 5, 2.6)(u, v), "a").part((u, v) => v >= 8 && v <= 16 && Math.abs(u - 14) <= 5 + (v - 8) * 0.4, "m", "a", "c").part(disc(14, 2, 1.6), "x", "v", "y");
  });
};

/** pads of notes on a notebook, from the side: what the camera's propped up on
 *  (`PADS` px tall, not counting the sheet that's curling up) */
export const PADS = 20;
export function pads(): Drawn {
  const g = new Grid(40, 13);
  // each as [left, right, its rows, top to bottom]
  const LAYERS = [[2, 33, "vxyx"], [5, 37, "nwn"], [0, 40, "aeb"]] as const;
  let y = 3;
  for (const [from, to, rows] of LAYERS)
    for (const letter of rows) {
      for (let x = from; x < to; x++) g.set(x, y, letter === "e" && (x === from || x > to - 2) ? "a" : letter);
      y++;
    }
  // the top sheet, come unstuck at its end
  for (const [x, up] of [[30, 2], [31, 2], [32, 2], [33, 1], [34, 1], [35, 0]]) g.set(x, up, "v");
  return { w: g.w, h: g.h, paths: paths(g) };
}

/** a pineapple bun: it's called that for its crust. At `size` 1 it's a big one. */
export const bun = (deg: number, size = 1) =>
  put(46 * size, 30 * size, deg, (full) => {
    const t = { part: (inside: (u: number, v: number) => boolean, ...letters: [string, string?, string?]) => (full.part((u, v) => inside(u / size, v / size), ...letters), t) };
    const crust = (u: number, v: number) => ((u - 23) / 22) ** 2 + ((v - 20) / 19.5) ** 2 <= 1 && v <= 21 + 1.6 * Math.sin(u / 2.6);
    const near = (n: number, by: number) => Math.abs(((n % by) + by) % by) < 1.15;
    t.part(box(2, 15, 42, 14.5, 6), "w", "v", "y").part(crust, "y", "x", "z");
    t.part((u, v) => crust(u, v) && disc(16, 9, 9)(u, v), "x");
    t.part((u, v) => crust(u, v) && crust(u - 1, v - 1.4) && crust(u + 1.4, v + 1) && (near(u + v * 1.25, 8.5) || near(u - v * 1.25 + 2, 8.5)), "z");
    t.part((u, v) => crust(u, v) && disc(13.5, 7.5, 1.7)(u, v), "v").part((u, v) => crust(u, v) && disc(20, 4.6, 1.2)(u, v), "v");
  });

/** a plate, from the side: what's on it sits `PLATE` px up */
export const PLATE = 8;
export function plate(): Drawn {
  const g = new Grid(44, 6);
  // half as wide as it is, row by row: the rim, the dish, its foot
  const HALF = [22, 21, 19, 15, 10, 10];
  g.shape((x, y) => Math.abs(x + 0.5 - 22) < (HALF[y] ?? 0), "m", "a", "c");
  return { w: g.w, h: g.h, paths: paths(g) };
}

/** a mug, half drunk, and still hot if there's `steam` */
export const cup = (deg: number, steam = false) =>
  put(36, 44, deg, (t) => {
    if (steam) for (const [x, y] of [[11, 0], [19, 3]]) t.part((u, v) => v >= y && v <= 14 && Math.abs(u - x - 1.7 * Math.sin((v - y) / 2.3)) < 0.75, "b");
    t.part((u, v) => disc(27, 29, 8)(u, v) && !disc(27, 29, 4.6)(u, v), "e", "a", "b");
    t.part(box(1, 17, 27, 26.5, 4), "e", "a", "b").part(box(1.9, 27, 25.2, 5), "x").part(box(1.9, 33.4, 25.2, 1.4), "x");
    t.part(box(3, 18, 23, 3.4, 1.6), "z", "k", "y");
  });

/** what the flowers stand in */
export const vase = () =>
  put(24, 34, 0, (t) => {
    t.part((u, v) => v >= 1 && v <= 33.5 && Math.abs(u - 12) <= (v < 9 ? 5.4 + ((9 - v) / 8) ** 2 * 1.6 : 5.4 + 6 * Math.sin(Math.min(1, (v - 9) / 16) * (Math.PI / 2)) - Math.max(0, v - 28) * 0.55), "m", "a", "c");
    t.part(box(7.6, 0.6, 8.8, 1.8), "c").part((u, v) => v >= 19 && v <= 22 && Math.abs(u - 12) <= 10.3, "x", "v", "y").part(box(4.6, 14.6, 1.6, 9, 0.8), "a");
  });

/* ── flowers ───────────────────────────────────────────────────────────────── */

/** one flower of the canola: four petals round a dark middle */
function bloom(g: Grid, x: number, y: number, r: number, turn = 0) {
  const petals = [0, 1, 2, 3].map((i) => turn + (i * Math.PI) / 2).map((a) => disc(x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.58, r * 0.56));
  g.shape((i, j) => petals.some((p) => p(i + 0.5, j + 0.5)), "x", "v", "y");
  const mid = Math.max(1, r * 0.2);
  g.shape((i, j) => disc(x, y, mid)(i + 0.5, j + 0.5), "z", "z", "z");
}

/** a stem of canola `h` tall, bending `lean` to the right by its top: buds at
 *  the tip, flowers round it, a leaf or two */
export function canola(h: number, lean: number, blooms = 6): Drawn {
  const w = Math.abs(lean) + 34;
  const g = new Grid(w, h);
  const foot = lean < 0 ? w - 17 : 17;
  const at = (t: number) => [foot + lean * t * t, h - 1 - t * (h - 10)] as const;
  band(g, [at(0), at(0.35), at(0.7), at(1)], 2, "mab");
  const leaf = (t: number, side: 1 | -1, long: number) => {
    const [x, y] = at(t);
    g.shape((i, j) => {
      const [u, v] = [(i + 0.5 - x) * side, y - (j + 0.5)];
      const along = u * 0.8 + v * 0.6;
      return along > 0 && along < long && Math.abs(v * 0.8 - u * 0.6) < 2.7 * Math.sin((Math.PI * along) / long) ** 0.8;
    }, "b", "a", "d");
  };
  leaf(0.18, 1, h * 0.24);
  leaf(0.34, -1, h * 0.2);
  const [tx, ty] = at(1);
  const ROUND = [[-6, 9, 5.4], [7, 7, 5.4], [0, 14, 5.6], [-8, 18, 4.6], [9, 17, 4.8], [1, 3, 4.8], [-3, 24, 4.4], [8, 27, 4]] as const;
  ROUND.slice(0, blooms).forEach(([dx, dy, r], i) => {
    const [sx, sy] = at(Math.max(0, 1 - (dy + 5) / (h - 10)));
    for (let k = 0; k <= 8; k++) g.set(Math.round(sx + ((tx + dx - sx) * k) / 8), Math.round(sy + ((ty + dy - sy) * k) / 8), "b");
    bloom(g, tx + dx, ty + dy, r, i * 0.5 + 0.3);
  });
  for (const [dx, dy] of [[-5, -2], [3, -5], [7, 0], [-1, -7]]) {
    for (let k = 0; k <= 8; k++) g.set(Math.round(tx + (dx * k) / 8), Math.round(ty + 3 + ((dy - 3) * k) / 8), "b");
    g.shape((i, j) => disc(tx + dx, ty + dy, 1.9)(i + 0.5, j + 0.5), "y", "x", "z");
  }
  return { w, h, paths: paths(g) };
}

/** what a burst leaves in the air: streaks going out from the middle of its
 *  bottom edge, each thinner as it goes */
export function rays(): Drawn {
  const g = new Grid(180, 66);
  // degrees round from straight up, how far out it starts and stops, how
  // thick, and whether it's in the light
  const STREAKS = [
    [-84, 50, 86, 1.4, 0], [-66, 46, 70, 1.1, 1], [-47, 44, 80, 1.4, 0], [-31, 42, 64, 1.1, 1],
    [27, 42, 62, 1.1, 1], [44, 44, 84, 1.4, 0], [62, 46, 72, 1.1, 1], [80, 50, 84, 1.4, 0],
  ] as const;
  for (const [deg, near, far, r, lit] of STREAKS) {
    const [sin, cos] = [Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180) * 0.72];
    const streak = bar(90 + sin * near, 65 - cos * near, 90 + sin * far, 65 - cos * far, r, 0.4);
    const letter = lit ? "z" : "c";
    g.shape((i, j) => streak(i + 0.5, j + 0.5), letter, letter, letter);
  }
  return { w: g.w, h: g.h, paths: paths(g) };
}

/** a flower on its own, come off */
export function petal(r = 7, turn = 0.4): Drawn {
  const n = Math.ceil(r * 2.4) + 2;
  const g = new Grid(n, n);
  bloom(g, n / 2, n / 2, r, turn);
  return { w: n, h: n, paths: paths(g) };
}

/**
 * The shelf's books, drawn the way the desk is (`scripts/desk-pixels.mjs`), at
 * its pixel size and in its letters (`desk/pixel/palette`): a dark body with a
 * pale rim along its top and left and a dimmer one along the rest, a tone or
 * two flat across it, and an outline that steps — corners cut, backs rounded,
 * covers sagging. No hairlines: nothing's finer than what's on the desk.
 */

import { Grid } from "@/components/desk/pixel/grid";

type Rows = readonly string[];
export type Volume = {
  w: number;
  h: number;
  rows: Rows;
  /** what's stamped on it, at rest in greys */
  trim: Rows;
  /** …and in the light, as it's pulled out */
  lit: Rows;
};

/** the greys of the stamping, and what each is in the light */
const LIT: Record<string, string> = { a: "v", m: "x", b: "y", d: "z" };
const volume = (g: Grid, trim: Grid): Volume => ({
  w: g.w,
  h: g.h,
  rows: g.rows(),
  trim: trim.rows(),
  lit: trim.rows().map((r) => [...r].map((l) => LIT[l] ?? l).join("")),
});

type Lying = {
  /** where on the grid it is */
  x?: number;
  y?: number;
  w: number;
  h: number;
  /** its corners, cut off by this */
  cut?: number;
  /** how far its top's down, and its foot's up, at each place along it */
  top?: (x: number) => number;
  foot?: (x: number) => number;
  /** its tones: where the light catches its back, the rest, and underneath */
  tones?: string;
};

/** something lying down with a rounded back to us: lit high up, in its own
 *  shadow low down, like the pot and the bin on their sides */
export function lying(g: Grid, { x: x0 = 0, y: y0 = 0, w, h, cut = 0, top = () => 0, foot = () => 0, tones = "cek" }: Lying) {
  const inside = (i: number, j: number) => {
    const [x, y] = [i - x0, j - y0];
    if (x < 0 || x >= w) return false;
    const [over, under] = [y - top(x), h - 1 - foot(x) - y];
    return over >= 0 && under >= 0 && Math.min(x, w - 1 - x) + Math.min(over, under) >= cut;
  };
  g.shape(inside, tones[1]);
  for (let i = x0 + 1; i < x0 + w - 1; i++)
    for (let j = y0 + 1; j < y0 + h - 1; j++) {
      // (the rim's left as it is)
      if (!inside(i, j) || !inside(i - 1, j) || !inside(i + 1, j) || !inside(i, j - 1) || !inside(i, j + 1)) continue;
      const down = (j - y0 - top(i - x0)) / (h - 1);
      g.set(i, j, down < 0.36 ? tones[0] : down < 0.74 ? tones[1] : tones[2]);
    }
  return g;
}

/** a hardback: two thick boards, and its back rounding out between them */
function hardback(w: number, h: number, tones = "cek") {
  const g = new Grid(w, h);
  lying(g, { x: 2, y: 1, w: w - 4, h: h - 2, cut: 2, tones });
  for (const y of [0, h - 3]) g.box(0, y, w, 3, "e", { cut: 1 });
  return g;
}

/** a band across a back, from board to board */
const band = (g: Grid, x: number, from: number, to: number, w = 2) => g.rect(x, from, w, to - from, "m").rect(x, from, w, 1, "a").rect(x, to - 1, w, 1, "b");

/** a diamond, `r` out from its middle */
const gem = (g: Grid, cx: number, cy: number, r: number) => {
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (Math.abs(x) + Math.abs(y) <= r) g.set(cx + x, cy + y, Math.abs(x) + Math.abs(y) < r ? "b" : y < 0 || (y === 0 && x < 0) ? "a" : "m");
  return g;
};

/** a hardback whose boards have warped: they curl off it at both ends */
function projects() {
  const [w, h] = [64, 16];
  const g = lying(new Grid(w, h), { x: 3, y: 2, w: w - 6, h: h - 4, cut: 2 });
  const up = (x: number) => (Math.min(x, w - 1 - x) < 5 ? 0 : Math.min(x, w - 1 - x) < 12 ? 1 : 2);
  for (let x = 0; x < w; x++) {
    g.rect(x, up(x), 1, 3, "e").set(x, up(x), "a").set(x, up(x) + 2, "b");
    g.rect(x, h - 3 - up(x), 1, 3, "e").set(x, h - 3 - up(x), "a").set(x, h - 1 - up(x), "b");
  }
  for (const y of [1, h - 2]) g.set(0, y, "a").set(w - 1, y, "b");
  const t = new Grid(w, h);
  band(t, 8, 5, h - 5);
  band(t, w - 10, 5, h - 5);
  gem(t, w - 17, 7, 2);
  return volume(g, t);
}

/** an old one, bound over two cords as thick as rope: they stand out past the
 *  rest of its back */
function experience() {
  const [w, h] = [72, 16];
  const cords = [8, w - 13];
  /** how far it's drawn in between them */
  const waist = (x: number) => Math.min(2, ...cords.map((c) => Math.max(0, c - x, x - c - 4)));
  const g = lying(new Grid(w, h), { w, h, cut: 3, top: waist, foot: waist, tones: "eek" });
  const t = new Grid(w, h);
  for (const c of cords) for (let y = 1; y < h - 1; y++) for (let i = 0; i < 5; i++) (i < 3 && y <= h - 5 ? t : g).set(c + i, y, i === 4 ? "k" : i === 3 ? "c" : y > h - 5 ? "e" : y < 6 ? "m" : "b");
  gem(t, 4, 7, 1);
  gem(t, w - 5, 7, 1);
  return volume(g, t);
}

/** a paperback that's been read a lot: it won't lie flat any more */
function skills() {
  const [w, h] = [62, 14];
  const sag = (x: number) => Math.round(3 * Math.abs((2 * x) / (w - 1) - 1) ** 2.2);
  const g = lying(new Grid(w, h), { w, h, cut: 1, top: sag, foot: (x) => 3 - sag(x), tones: "ddc" });
  const t = new Grid(w, h);
  for (const x of [6, 9]) for (let i = 0; i < 2; i++) for (let y = 2; y < 8; y++) t.set(x + i, y + sag(x + i), y < 3 ? "a" : "m");
  // where its back's cracked
  for (const [x, y, n] of [[w - 14, 1, 5], [w - 13, 5, 4], [w - 9, 1, 3], [w - 10, 4, 3]]) for (let j = 0; j < n; j++) g.set(x, y + j + sag(x), "k");
  return volume(g, t);
}

/** half in one cloth and half in another, with a ribbon in it (`RIBBON`) */
function about() {
  const [w, h] = [68, 15];
  const g = hardback(w, h, "eek");
  for (const [from, to] of [[3, 13], [w - 13, w - 3]])
    for (let y = 3; y < h - 3; y++) for (let x = from; x < to; x++) g.set(x, y, (x + y) % 2 ? "c" : y < 7 ? "b" : "e");
  const t = new Grid(w, h);
  band(t, 13, 3, h - 3);
  band(t, w - 15, 3, h - 3);
  return volume(g, t);
}

/** a fat little one, its back rounded right off */
function github() {
  const [w, h] = [60, 15];
  const g = lying(new Grid(w, h), { w, h, cut: 4 });
  const t = new Grid(w, h);
  for (const x of [7, 11, w - 13, w - 9]) band(t, x, 1, h - 1);
  return volume(g, t);
}

/** a ledger with a label let into it, and flags sticking out of its pages */
function linkedin() {
  const [w, h] = [68, 14];
  const g = new Grid(w, h).put(0, 0, hardback(64, h, "ddc").rows());
  g.box(5, 2, 45, h - 4, "k", { cut: 2, lit: "k", dim: "k" });
  for (const [y, n, l] of [[4, 5, "m"], [6, 3, "b"], [8, 4, "m"]] as const) g.rect(62, y, n, 2, l).rect(62, y, n, 1, l === "m" ? "a" : "m");
  const t = new Grid(w, h);
  for (const x of [53, 57]) band(t, x, 3, h - 3);
  return volume(g, t);
}

/** a ring binder, with the hole in its back to pull it out by, and papers that
 *  were never put in it straight */
function resume() {
  const [w, h, out] = [64, 17, 4];
  const g = new Grid(w, h);
  for (const [y, x, l] of [[3, 1, "a"], [4, 1, "m"], [5, 2, "b"], [7, 0, "a"], [8, 0, "m"], [9, 1, "m"], [10, 2, "b"], [12, 2, "m"], [13, 3, "b"]] as const) g.rect(x, y, out + 2 - x, 1, l);
  lying(g, { x: out, w: w - out, h, cut: 2, tones: "eee" });
  const t = new Grid(w, h);
  t.disc(w - 11, 8, 5.3, "m").clear((x, y) => (x - w + 11) ** 2 + (y - 8) ** 2 <= 11);
  g.disc(w - 11, 8, 3.6, "k", "k", "k");
  for (const y of [4, h - 6]) t.rect(out + 4, y, 2, 2, "m").set(out + 4, y, "a");
  return volume(g, t);
}

/** the thick one: its back rounds right away to the boards, and two straps go
 *  all the way round it, buckled. Two lines are stamped on it */
function contact() {
  const [w, h] = [104, 34];
  const g = new Grid(w, h);
  // drawn in at both ends, by more the further round its back goes
  for (let y = 3; y < h - 3; y++) {
    const mid = Math.abs((2 * (y - 3)) / (h - 7) - 1);
    const from = 1 + Math.round(6 * mid ** 3);
    const down = (y - 3) / (h - 7);
    g.rect(from, y, w - from * 2, 1, down < 0.12 ? "e" : down < 0.36 ? "c" : down < 0.74 ? "e" : "k").set(from, y, "a").set(w - 1 - from, y, "b");
  }
  for (const y of [1, h - 5]) g.box(0, y, w, 4, "e", { cut: 2 });
  g.rect(5, 5, w - 10, 1, "k");
  const t = new Grid(w, h);
  for (const x of [5, w - 12]) {
    // the strap, proud of the boards it goes over
    for (let y = 0; y < h; y++) g.rect(x, y, 7, 1, y > h * 0.72 ? "e" : "d").set(x, y, "a").set(x + 6, y, "b").set(x + 7, y, y > 4 && y < h - 5 ? "k" : ".");
    g.rect(x + 1, 0, 5, 1, "a").rect(x + 1, h - 1, 5, 1, "b");
    for (const y of [4, h - 6]) g.rect(x + 1, y, 5, 1, "b");
    // its buckle, and the holes it's not on
    t.box(x - 1, 12, 9, 9, "m", { cut: 1 }).rect(x + 1, 14, 5, 5, "k").rect(x + 1, 16, 5, 1, "a");
    g.set(x + 3, 23, "k").set(x + 3, 26, "k").set(x + 3, 9, "k");
  }
  return volume(g, t);
}

/** a notebook on a coil, its pages out unevenly, and the elastic that keeps it
 *  shut. That's in the light already: it's here to be used */
function copy() {
  const [w, h] = [54, 14];
  const g = new Grid(w, h);
  g.box(0, 2, w, 11, "e", { cut: 1 });
  // the coil, along the edge it opens from
  for (let x = 3; x < w - 13; x += 4) g.rect(x, 0, 2, 4, "m").set(x, 0, "a").set(x + 1, 0, "a").set(x + 1, 3, "k").set(x, 3, "b");
  g.rect(w - 9, 2, 3, 11, "x").rect(w - 9, 2, 3, 1, "v").rect(w - 7, 3, 1, 10, "y");
  return volume(g, new Grid(w, h));
}

export const VOLUMES = { projects: projects(), experience: experience(), skills: skills(), about: about(), github: github(), linkedin: linkedin(), resume: resume(), contact: contact(), copy: copy() };

/** the ribbon out of the end of `about`, over the shelf's front */
export const RIBBON: Rows = ["yyyy", "wxxy", "wxxy", "wxxy", "wxxy", "wxxy", "wxxy", "wyxy", "w..y"];

/* ── the big one, facing out ───────────────────────────────────────────────── */

/** how far down the cover the paper strip round it is, and how deep */
export const OBI = { y: 57, h: 17 } as const;
/** how far the bands across its back stand out past its front */
const LEDGE = 2;
/** how wide its front is: past that there's the edge of its pages, and the
 *  back board, as it's stood a little turned */
export const FRONT = 72;
/** the cloth of it, past the hinge: what's on it is centred on this */
export const PANEL = { x: 12, w: 60 } as const;

/**
 * What's stamped round his name, in the light like gold leaf: the flourishes
 * an old book's cover would have, but they're a circuit's. They run out of a
 * chip, down both sides of the name and on under the strip. Drawn on the left,
 * and the same again on the right.
 */
function foil(g: Grid) {
  const both = (x: number, y: number, l: string) => g.set(x, y, l).set(PANEL.x * 2 + PANEL.w - 1 - x, y, l);
  /** along a track, from corner to corner of it: straight, or on the slant */
  const track = (...at: (readonly [number, number])[]) =>
    at.slice(1).forEach(([x1, y1], i) => {
      const [x0, y0] = at[i];
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let j = 0; j <= n; j++) both(x0 + Math.round(((x1 - x0) * j) / n), y0 + Math.round(((y1 - y0) * j) / n), "y");
    });
  /** where one ends: a ring, with the hole it's drilled through */
  const via = (x: number, y: number) => [".vx.", "vkkx", "xkkx", ".xx."].forEach((row, j) => [...row].forEach((l, i) => l !== "." && both(x + i, y + j, l)));

  // the outside one goes all the way round
  track([34, 6], [26, 6], [24, 4], [18, 4], [13, 9], [13, 82], [18, 87], [41, 87]);
  track([34, 9], [25, 9], [23, 11], [21, 11]);
  via(17, 9);
  track([34, 12], [31, 12], [28, 15], [27, 15]);
  via(23, 14);
  // in to either side of the second word
  track([13, 42], [15, 44]);
  via(15, 43);
  // under the strip
  track([37, 81], [29, 81], [27, 79], [25, 79]);
  via(21, 78);
  for (const [x, y] of [[41, 78], [40, 79], [39, 80], [38, 81], [39, 82], [40, 83], [41, 84]]) both(x, y, y < 81 ? "v" : "x");
  both(41, 81, "x");

  // the chip: its legs, its body, the dot that says which way up it goes
  for (const y of [6, 9, 12]) for (const x of [33, 34]) both(x, y, "v");
  g.box(35, 3, 14, 13, "k", { cut: 1, lit: "x", dim: "y" });
  g.set(37, 5, "x");
  for (const [y, n] of [[6, 2], [7, 2], [8, 4], [9, 8], [10, 4], [11, 2], [12, 2]]) g.rect(42 - n / 2, y, n, 1, y < 8 ? "v" : "x");
  g.rect(41, 8, 2, 3, "n");
}

export const COVER = (() => {
  const [w, h] = [LEDGE + FRONT + 9, 92];
  const g = new Grid(w, h);
  const [l, r] = [LEDGE, LEDGE + FRONT];
  // the back board, and the pages in front of it, in from both and not cut
  // quite evenly
  g.box(r - 6, 3, 15, h - 3, "e", { cut: 3 });
  for (let x = r - 2; x < w - 3; x++) {
    const in_ = [0, 0, 1, 0, 1, 1, 0, 2][(x - r + 2) % 8];
    g.rect(x, 6 + in_, 1, h - 9 - in_, x % 2 ? "b" : "m").set(x, 6 + in_, "a");
  }
  g.rect(r, 7, 1, h - 10, "k");
  // the front one
  g.box(l, 0, FRONT, h, "e", { cut: 4 });
  // its back, on the left: rounded, and drawn in between the bands across it
  const bands = [9, 26, 82];
  for (let y = 2; y < h - 2; y++) {
    const near = Math.min(...bands.map((b) => Math.max(0, b - y, y - b - 4)));
    const from = near < 1 ? 0 : near < 3 ? 1 : 2;
    const ends = Math.max(0, 4 - Math.min(y, h - 1 - y));
    g.rect(from + ends, y, 8, 1, near < 1 ? "d" : "c").set(from + ends, y, "a").rect(9, y, 2, 1, "k");
    if (near < 1) g.rect(5, y, 4, 1, "b");
  }
  for (const b of bands) g.rect(1, b, 8, 1, "a").rect(1, b + 4, 8, 1, "k");
  foil(g);
  // the strip of paper, on round over the pages, out of the light: it's torn
  // along its foot
  const [t, b] = [OBI.y, OBI.y + OBI.h];
  g.rect(r, t + 1, w - r, OBI.h - 1, "z").rect(r, t + 1, w - r, 1, "y");
  g.rect(2, t, r - 2, OBI.h, "x").rect(1, t + 1, 1, OBI.h - 2, "v").rect(2, t, r - 2, 1, "v");
  for (let x = 2; x < r; x++) {
    const n = [0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1, 2, 2, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0][(x * 1) % 29];
    g.set(x, b - 1 - n, "y");
    for (let y = b - n; y <= b; y++) g.set(x, y, "k");
  }
  g.rect(9, t + 1, 2, OBI.h - 3, "y");
  return g.rows();
})();

/** letters drawn a pixel at a time, from the top of the capitals down. `tuck` is
 *  how far the next one comes in under or over the end of one */
type Face = { letters: Record<string, Rows>; tuck: Record<string, number> };
const down = (n: number, row: string) => Array<string>(n).fill(row);

/** what his name's stamped in: an old printer's roman, after the Fell types, with
 *  thick and thin strokes, and feet on them */
const TITLE: Face = {
  letters: {
    J: [".######", ...down(13, "..###.."), "#.##...", "####...", ".##...."],
    C: ["...#####.#", ".####..###", ".###....##", "###......#", ...down(5, "###......."), "###......#", ".###....##", ".####..##.", "...#####.."],
    a: [...down(5, ""), ".#####..", "##..###.", "....###.", ".######.", "###.###.", "###.###.", "#######.", ".###.###"],
    d: ["....####.", ...down(4, ".....###."), "..######.", ".##..###.", ...down(4, "###..###."), ".##..###.", "..#######"],
    e: [...down(5, ""), "..####.", ".##..##", "###..##", "#######", "###....", "###....", ".###..#", "..####."],
    h: ["####......", ...down(4, ".###......"), ".###.###..", ".####.###.", ...down(5, ".###..###."), "#####.####"],
    n: [...down(5, ""), "####.###..", ".####.###.", ...down(5, ".###..###."), "#####.####"],
    y: [...down(5, ""), "####.###", ".###..#.", ".###..#.", "..###.#.", "..###.#.", "...###..", "...###..", "....#...", "....#...", "...#....", "####....", "###....."],
  },
  tuck: { J: 1, a: 1 },
};
/** …and what the strip's printed in: the same, but small */
const PRINT: Face = {
  letters: {
    C: ["..###.#", ".##.###", "##...##", "##....#", ...down(4, "##....."), "##....#", "##...##", ".##.##.", "..###.."],
    E: ["#######", ".##..##", ".##...#", ".##....", ".##.#..", ".####..", ".##.#..", ".##....", ".##....", ".##...#", ".##..##", "#######"],
    "@": ["", "...####...", ".##....##.", ".#......#.", "#...##.#.#", "#..#.##..#", "#.##.##..#", "#.##.##..#", "#.##.##.#.", ".#.##.##..", ".##.......", "...#####.."],
    W: ["###..###.###", ".##...##..#.", ".##...##..#.", ".##..###..#.", ...down(4, "..##.#.##.#."), "...###..###.", "...##...##..", "...##...##..", "...#....#..."],
    a: [...down(4, ""), ".####..", "##..##.", "....##.", ".#####.", "##..##.", "##..##.", "##.###.", ".##.###"],
    t: ["", "", "..#..", ".##..", "#####", ...down(5, ".##.."), ".##.#", "..##."],
    e: [...down(4, ""), ".####.", "##..##", "##..##", "######", "##....", "##....", "##...#", ".####."],
    r: [...down(4, ""), "###.##", ".#####", ".##..#", ...down(4, ".##..."), "####.."],
    l: ["###.", ...down(10, ".##."), "####"],
    o: [...down(4, ""), ".####.", ...down(6, "##..##"), ".####."],
    " ": ["."],
  },
  tuck: { W: 1, a: 1, r: 1 },
};

/** some words in one of those, and how wide they come to */
function setIn({ letters, tuck }: Face, words: string, put: (x: number, y: number) => void) {
  let [x, end] = [0, 0];
  for (const ch of words) {
    const rows = letters[ch] ?? [];
    rows.forEach((row, y) => [...row].forEach((on, i) => on === "#" && put(x + i, y)));
    end = x + Math.max(0, ...rows.map((r) => r.length));
    x = end + 1 - (tuck[ch] ?? 0);
  }
  return end;
}
/** a word of his name stamped on the cover, with the shadow it casts there. `#`
 *  is white: it's words, not part of the room */
export function stamped(word: string): Rows {
  // (a pixel in, so that with its shadow it's still in the middle)
  const g = new Grid(setIn(TITLE, word, () => {}) + 2, 18);
  setIn(TITLE, word, (x, y) => g.set(x + 2, y + 1, "k"));
  setIn(TITLE, word, (x, y) => g.set(x + 1, y, "#"));
  return g.rows();
}
/** what's printed on the strip */
export function printed(words: string): Rows {
  const g = new Grid(setIn(PRINT, words, () => {}), 12);
  setIn(PRINT, words, (x, y) => g.set(x, y, "k"));
  return g.rows();
}

/** out of here, to another site */
export const AWAY: Rows = ["..aaa", "...aa", "..a.a", ".a...", "a...."];

/* ── the shelf ─────────────────────────────────────────────────────────────── */

/** the plate on the shelf's edge for a group's name: screwed on at both ends */
export const HOLDER = (() => {
  const [w, h] = [44, 11];
  const g = new Grid(w, h).box(0, 1, w, h - 2, "b", { cut: 2, lit: "a", dim: "k" }).box(5, 0, w - 10, h, "a", { cut: 1, lit: "a", dim: "m" });
  for (const x of [2, w - 4]) g.rect(x, 5, 2, 2, "k");
  return g.rows();
})();

/** one of the two beams the shelf's held up on. They come out of the wall, so
 *  what's seen of one is its sawn end, close up under the board, and behind that
 *  the plate it's fixed to, nailed to the wall */
export const BEAM = (() => {
  const g = new Grid(26, 17).box(0, 0, 26, 17, "e", { cut: 1 });
  for (const x of [3, 21]) for (const y of [4, 11]) g.rect(x, y, 3, 3, "k").rect(x, y, 2, 2, "a");
  // the shadow of the beam on it, and of the board on them both
  g.rect(8, 0, 12, 15, "k");
  // the end of the beam, and the rings in the wood
  g.box(7, -1, 12, 15, "c").rect(9, 3, 8, 9, "b").rect(10, 4, 6, 7, "c").rect(12, 6, 2, 3, "b");
  return g.rect(1, 0, 24, 1, "k").rows();
})();

/** what a figurine's stood on, `w` across */
export const base = (w: number): Rows => new Grid(w, 3).box(0, 0, w, 3, "e", { cut: 1 }).rows();

/** one that's been put down open, on its face, to keep the page: its covers
 *  slope off its back in steps, the pages under them */
export const OPEN: Rows = (() => {
  const [w, h, mid] = [44, 16, 25];
  const g = new Grid(w, h);
  for (let x = 0; x < w; x++) {
    const left = x < mid;
    const [out, long] = left ? [mid - 1 - x, mid] : [x - mid, w - mid];
    // down a pixel for every two along, near enough: flat steps, like the legs'
    const y = Math.min(h - 3, Math.max(0, Math.round(((out - 3) * (h - 3)) / (long - 4))));
    // the pages stop short of the covers, more of them on the left
    if (out > 2 && out < long - 4) g.rect(x, y + 3, 1, Math.min(left ? 4 : 2, h - y - 3), "m").set(x, Math.min(h - 1, y + (left ? 6 : 4)), "b");
    g.set(x, y, "a").set(x, y + 1, left ? "c" : "e").set(x, y + 2, "k");
  }
  g.rect(mid - 3, 0, 6, 1, "a").rect(mid - 3, 1, 6, 2, "c").rect(mid - 3, 3, 6, 1, "k").set(mid - 4, 1, "a").set(mid + 3, 1, "b");
  return g.rows();
})();

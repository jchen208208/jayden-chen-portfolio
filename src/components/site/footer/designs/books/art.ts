/**
 * The shelf's books, in the desk's letters (`desk/pixel/palette`). They lie
 * flat with their spines out: the boards over and under stick out past the
 * spine at both ends, which rounds away between them. What's stamped on one,
 * and catches the light as it's pulled out, is its `trim`, drawn apart.
 */

import { Grid } from "@/components/desk/pixel/grid";

type Rows = readonly string[];
export type Volume = {
  w: number;
  h: number;
  rows: Rows;
  /** the stamping, at rest in greys */
  trim: Rows;
  /** …and in the light */
  lit: Rows;
};

/** the greys of the stamping, and what each is in the light */
const LIT: Record<string, string> = { a: "v", m: "x", b: "y", d: "z" };
const lit = (rows: Rows) => rows.map((r) => [...r].map((l) => LIT[l] ?? l).join(""));

const volume = (g: Grid, trim: Grid): Volume => ({ w: g.w, h: g.h, rows: g.rows(), trim: trim.rows(), lit: lit(trim.rows()) });

/** a hardback lying down: `over` is how far its boards stick out past the
 *  spine, whose cloth is `body` */
function hardback(w: number, h: number, { over = 2, body = "e", high = "c", low = "k" } = {}) {
  const g = new Grid(w, h);
  // the boards, edge on
  for (const y of [0, h - 2]) g.rect(0, y, w, 1, "a").rect(0, y + 1, w, 1, "b").set(w - 1, y, "b");
  g.rect(0, h - 2, w, 1, "m").set(w - 1, h - 2, "b");
  // the spine: lit where it starts to round, darker underneath
  g.rect(over, 2, w - over * 2, h - 4, body)
    .rect(over, 2, w - over * 2, 1, low)
    .rect(over + 1, 3, w - over * 2 - 2, 2, high)
    .rect(over, h - 4, w - over * 2, 2, low)
    .rect(over, 3, 1, h - 6, "b")
    .rect(w - over - 1, 3, 1, h - 6, low);
  return g;
}

/** a rule across a spine: one that's stamped, from board to board */
const rule = (g: Grid, x: number, h: number, w = 1) => g.rect(x, 3, w, h - 6, "m").rect(x, 3, w, 1, "a").rect(x, h - 5, w, 2, "b");

/** a raised band: a cord under the leather */
function cord(g: Grid, x: number, h: number) {
  g.rect(x, 2, 1, h - 4, "a").rect(x + 1, 2, 2, h - 4, "b").rect(x + 3, 3, 1, h - 5, "k").rect(x, h - 4, 3, 2, "c");
}

function projects() {
  const [w, h] = [94, 19];
  const g = hardback(w, h);
  const t = new Grid(w, h);
  for (const x of [6, 8, w - 9, w - 7]) rule(t, x, h);
  t.put(w - 19, 7, ["..m..", ".m.m.", "m...m", ".b.b.", "..b.."]);
  return volume(g, t);
}

function experience() {
  const [w, h] = [112, 21];
  const g = hardback(w, h, { over: 3, body: "k", high: "e" });
  for (const x of [7, 17, 83, 93, 103]) cord(g, x, h);
  const t = new Grid(w, h);
  for (const x of [13, 89, 99]) t.put(x - 1, 9, [".m.", "mam", ".b."]);
  return volume(g, t);
}

/** a paperback: no boards, and its spine's been cracked */
function skills() {
  const [w, h] = [98, 15];
  const g = new Grid(w, h)
    .rect(0, 0, w, h, "d")
    .rect(0, 0, w, 1, "a")
    .rect(0, 0, 1, h, "m")
    .rect(1, 1, w - 2, 1, "b")
    .rect(0, h - 2, w, 1, "c")
    .rect(0, h - 1, w, 1, "b")
    .rect(w - 1, 1, 1, h - 1, "b");
  for (const [x, y, n] of [[70, 2, 9], [71, 8, 4], [76, 1, 7], [77, 6, 6]]) g.rect(x, y, 1, n, "e").rect(x + 1, y, 1, n, "b");
  const t = new Grid(w, h).rect(5, 1, 7, h - 3, "b").rect(5, 1, 1, h - 3, "m").rect(7, 4, 3, 1, "a").rect(7, 6, 3, 1, "a").rect(7, 8, 3, 1, "a");
  return volume(g, t);
}

/** bound in two cloths, the ends rougher, with a ribbon in it (`RIBBON`) */
function about() {
  const [w, h] = [106, 20];
  const g = hardback(w, h);
  for (const [from, to] of [[3, 15], [w - 15, w - 3]]) for (let y = 3; y < h - 4; y++) for (let x = from; x < to; x++) g.set(x, y, (x + y) % 2 ? "c" : y < 5 ? "b" : "d");
  const t = new Grid(w, h);
  rule(t, 15, h);
  rule(t, w - 16, h);
  return volume(g, t);
}

function github() {
  const [w, h] = [88, 18];
  const g = hardback(w, h);
  const t = new Grid(w, h);
  rule(t, 6, h, 3);
  rule(t, 11, h);
  rule(t, w - 12, h);
  rule(t, w - 9, h, 3);
  return volume(g, t);
}

/** a ledger: a label for its title let into the cloth */
function linkedin() {
  const [w, h] = [96, 19];
  const g = hardback(w, h, { high: "d", body: "c", low: "e" });
  g.rect(8, 3, 70, h - 7, "b").rect(9, 4, 68, h - 9, "k");
  const t = new Grid(w, h);
  for (const x of [81, 84, 87]) rule(t, x, h);
  return volume(g, t);
}

/** a ring binder, with the hole in its spine to pull it out by */
function resume() {
  const [w, h] = [90, 22];
  const g = new Grid(w, h)
    .rect(0, 0, w, h, "e")
    .rect(0, 0, w, 1, "a")
    .rect(0, 1, 1, h - 1, "m")
    .rect(1, 1, w - 2, 1, "c")
    .rect(0, h - 1, w, 1, "b")
    .rect(w - 1, 1, 1, h - 1, "b")
    // where it folds into its covers
    .rect(1, 3, w - 2, 1, "k")
    .rect(1, h - 4, w - 2, 1, "k")
    .rect(1, h - 3, w - 2, 2, "c");
  const t = new Grid(w, h);
  const hole = (r: number) => (x: number, y: number) => (x + 0.5 - (w - 15)) ** 2 + (y + 0.5 - 11) ** 2 <= r * r;
  t.shape(hole(5.6), "m").shape(hole(3.7), "k", "b", "k");
  // the rivets its rings are held on by
  for (const y of [6, h - 8]) t.rect(5, y, 2, 2, "m").set(6, y + 1, "b");
  return volume(g, t);
}

/** the thick one: an old binding, its spine rounding right away to the boards
 *  and drawn in at both ends, over four cords. Two lines are stamped on it */
function contact() {
  const [w, h] = [144, 44];
  const g = new Grid(w, h);
  for (const y of [0, h - 3]) g.rect(0, y, w, 1, y ? "m" : "a").rect(0, y + 1, w, 1, "c").rect(0, y + 2, w, 1, "b").set(w - 1, y, "b");
  const [top, foot] = [3, h - 4];
  for (let y = top; y <= foot; y++) {
    const from = 2 + ([4, 2, 1, 1][Math.min(y - top, foot - y)] ?? 0);
    const down = (y - top) / (foot - top);
    g.rect(from, y, w - from * 2, 1, down < 0.05 ? "k" : down < 0.2 ? "d" : down < 0.36 ? "c" : down < 0.78 ? "e" : "k");
    g.set(from, y, down < 0.7 ? "m" : "b").set(w - from - 1, y, "k");
  }
  const t = new Grid(w, h);
  for (const x of [6, 15, w - 18, w - 9]) {
    // a cord, rounding away with the rest
    for (let y = top; y <= foot; y++) {
      const down = (y - top) / (foot - top);
      const [lit, mid] = down < 0.12 ? "bc" : down < 0.5 ? "am" : down < 0.8 ? "mb" : "bc";
      g.set(x, y, lit).set(x + 1, y, mid).set(x + 2, y, mid).set(x + 3, y, "k");
    }
  }
  for (const x of [11, w - 13]) for (const y of [11, 20, 29]) t.put(x, y, [".m.", "mam", ".b."]);
  return volume(g, t);
}

/** a notebook, its pages to you and a label stuck across them, and the elastic
 *  that keeps it shut. That's in the light already: it's here to be used */
function copy() {
  const [w, h] = [74, 17];
  const g = new Grid(w, h);
  for (let y = 2; y < h - 2; y++) g.rect(1, y, w - 2, 1, y % 3 === 2 ? "b" : y % 3 ? "m" : "a");
  g.rect(1, 2, w - 2, 1, "d").rect(w - 2, 3, 1, h - 5, "d");
  for (const y of [0, h - 2]) g.rect(0, y, w, 1, y ? "b" : "a").rect(0, y + 1, w, 1, "c").set(w - 1, y, "b");
  g.rect(5, 2, 50, h - 4, "e").rect(5, 2, 50, 1, "k").rect(5, 2, 1, h - 4, "b").rect(54, 2, 1, h - 4, "k");
  g.rect(w - 12, 0, 3, h, "x").rect(w - 12, 0, 1, h, "w").rect(w - 10, 0, 1, h, "y");
  const t = new Grid(w, h).rect(4, 1, 52, 1, "m").rect(4, h - 2, 52, 1, "b").rect(4, 1, 1, h - 2, "m").rect(55, 1, 1, h - 2, "b");
  return volume(g, t);
}

export const VOLUMES = { projects: projects(), experience: experience(), skills: skills(), about: about(), github: github(), linkedin: linkedin(), resume: resume(), contact: contact(), copy: copy() };

/** the ribbon out of the end of `about`, over the shelf's front */
export const RIBBON: Rows = ["yyyyyy", ...Array<string>(12).fill("wxxxxy"), "wxxxxy", "wxyzxy", "wy..wy", "w....y"];

/* ── the big one, facing out ───────────────────────────────────────────────── */

/** how far down the cover the paper strip round it is, and how deep */
export const OBI = { y: 74, h: 38 } as const;
/** how wide its front is: past that there's the edge of its pages, and the
 *  back board, as it's stood a little turned */
export const FRONT = 98;
export const COVER = (() => {
  const [w, h] = [FRONT + 9, 134];
  const g = new Grid(w, h);
  // the pages, in from the boards, in the shadow of the front one
  for (let x = FRONT; x < w - 2; x++) g.rect(x, 2, 1, h - 3, "kbmbmcm"[x - FRONT]);
  g.rect(FRONT, 2, w - FRONT - 2, 1, "a").rect(w - 2, 1, 2, h - 1, "c").rect(w - 2, 1, 2, 1, "m").rect(w - 1, 2, 1, h - 2, "b");
  g.box(0, 0, FRONT, h, "e", { cut: 1 });
  // where the cover hinges, by the spine
  g.rect(1, 1, 6, h - 2, "c").rect(1, 1, 6, 1, "m").rect(3, 2, 1, h - 3, "d").rect(7, 1, 2, h - 2, "k").rect(9, 1, 1, h - 2, "c");
  // a rule pressed into the cloth round it, its corners cut across
  const [x, y, r, b] = [13, 5, FRONT - 5, h - 7];
  g.rect(x + 1, y, r - x - 2, 1, "c").rect(x + 1, b, r - x - 2, 1, "c").rect(x, y + 1, 1, b - y - 1, "c").rect(r - 1, y + 1, 1, b - y - 1, "c");
  // the strip of paper, and on round over the pages, out of the light
  g.rect(0, OBI.y, FRONT, OBI.h, "x").rect(0, OBI.y, FRONT, 1, "v").rect(0, OBI.y + OBI.h - 1, FRONT, 1, "y");
  g.rect(7, OBI.y + 1, 2, OBI.h - 1, "y").rect(FRONT, OBI.y, w - FRONT, OBI.h, "z").rect(FRONT, OBI.y, w - FRONT, 1, "y").rect(0, OBI.y + OBI.h, w, 2, "k");
  return g.rows();
})();

/* ── the shelf ─────────────────────────────────────────────────────────────── */

/** the holder on the shelf's edge for a group's name: a metal frame, screwed
 *  on, with a card slid into it */
export const HOLDER = (() => {
  const [w, h] = [70, 15];
  const g = new Grid(w, h).rect(4, 0, w - 8, h, "b").rect(4, h - 1, w - 8, 1, "k").rect(4, 0, 1, h, "m").rect(w - 5, 0, 1, h, "k");
  // open along its top, where the card goes in
  g.rect(6, 0, w - 12, h - 2, "k").rect(7, 1, w - 14, h - 4, "a").rect(7, h - 4, w - 14, 1, "m");
  // its ears, and a screw in each
  for (const x of [0, w - 4]) g.rect(x, 4, 4, 6, "b").rect(x, 4, 4, 1, "m").rect(x + 1, 6, 2, 2, "a").set(x + 2, 7, "k");
  return g.rows();
})();

/** what a figurine's stood on: a disc of black plastic, `w` across */
export const base = (w: number): Rows => {
  const g = new Grid(w, 4).rect(1, 0, w - 2, 1, "m").rect(0, 1, w, 2, "k").rect(0, 1, w, 1, "e").rect(1, 3, w - 2, 1, "c");
  // the light's on the left of its rim
  g.rect(3, 0, Math.round(w * 0.45), 1, "a").set(0, 1, "a").set(0, 2, "b").set(w - 1, 2, "c");
  return g.rows();
};

/** one that's been put down open, on its face, to keep the page: two stiff
 *  boards sloping off its back, and the pages under them — most of them on
 *  the left, as it's nearly finished */
export const OPEN: Rows = (() => {
  const [w, h, mid] = [58, 18, 34];
  const g = new Grid(w, h);
  /** half as wide as its back is */
  const back = 4;
  for (let x = 0; x < w; x++) {
    const left = x < mid;
    /** out from its back, and how far down its board is there */
    const [u, long] = left ? [mid - 1 - x, mid] : [x - mid, w - mid];
    const y = Math.max(0, Math.round(((u - back) * (h - 2)) / (long - back - 1)));
    const pages = left ? "kaammaamabm" : "kbmmb";
    // the pages stop short of the board's edge, and part under its back
    if (u < long - 4) for (let n = 0; n < pages.length && y + 2 + n < h; n++) g.set(x, y + 2 + n, u < 1 && !left ? "k" : pages[n]);
    g.rect(x, y, 1, Math.min(left ? 2 : 3, h - y), left ? "c" : "e").set(x, y, left ? "a" : "m");
  }
  // its back, rounded, which the boards are hinged on
  g.rect(mid - back, 0, back * 2, 1, "a").rect(mid - back, 1, back * 2, 2, "d").rect(mid - back, 3, back * 2, 1, "k");
  for (const x of [mid - back, mid + back - 1]) g.rect(x, 0, 1, 3, "b");
  return g.rows();
})();

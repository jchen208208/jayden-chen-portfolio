/** the other corner of the desk's room, a letter a pixel (`shapes.ts`): a loft bed, the
 *  nook under it, the stairs up to it, and a window over those */
import { firelit, Grid, type Rows } from "../shapes";

/** the sheet: its left edge is the sign-off's */
export const SHEET = { w: 412, h: 159, floor: 155 } as const;
const F = SHEET.floor;
/** the bed: the row the top of its rail's on */
const BED = { w: 240, rail: 52 } as const;
/** what's open under it, and how round that is at the top */
const NOOK = { x: 7, y: BED.rail + 12, w: BED.w - 14, round: 20 } as const;
const STEP = { w: 43, h: 20, all: 4 } as const;

export type Spot = { x: number; y: number; w: number; h: number };
/** the TV's glass */
export const GLASS: Spot = { x: 126, y: F - 78, w: 96, h: 56 };
/** the beanbag, and where the ghost's head's top left is when it's sat on that */
export const BAG: Spot = { x: 42, y: F - 36, w: 62, h: 36 };
export const SAT = { x: 67, y: F - 47 } as const;
/** and whoever's in bed: the point their feet are on, under the blanket */
export const ASLEEP = { x: 34, y: BED.rail - 5 } as const;
/** the window over the stairs: what's seen through it */
export const PANE: Spot = { x: 274, y: 8, w: 108, h: 62 };

/* ── the window ────────────────────────────────────────────────────────────── */

/** its frame, and its sill */
function frame(g: Grid) {
  const { x, y, w, h } = PANE;
  g.box(x - 6, y - 6, w + 12, h + 12, "e", { lit: "a", dim: "b" });
  g.box(x - 2, y - 2, w + 4, h + 4, "c", { lit: "c", dim: "b" });
  g.clear((i, j) => i >= x && i < x + w && j >= y && j < y + h);
  g.box(x - 10, y + h + 4, w + 20, 5, "c", { lit: "a", dim: "b" }).rect(x - 7, y + h + 9, w + 14, 1, "k");
}
/** how far open its two halves go, a drawing each */
export const OPENS = 6;
/** the two halves of it, `open` of `OPENS` of the way in to the room: narrower the further
 *  round they are, and taller at the side that's come toward us */
export function sashes(open: number): Rows {
  const g = new Grid(SHEET.w, SHEET.h);
  const { x, y, w, h } = PANE;
  const turned = (open / OPENS) * 1.32;
  const wide = Math.max(7, Math.round((w / 2) * Math.cos(turned)));
  const near = Math.round(9 * Math.sin(turned));
  for (const way of [1, -1] as const)
    for (let i = 0; i < wide; i++) {
      const grow = Math.round((near * i) / wide);
      const [top, foot] = [y - grow, y + h - 1 + grow];
      const col = way > 0 ? x + i : x + w - 1 - i;
      const rail = Math.max(1, Math.round((4 * wide) / (w / 2)));
      const side = i < rail || i >= wide - rail;
      for (let j = top; j <= foot; j++) {
        const bar = j < top + 4 || j > foot - 4 || Math.abs(j - (top + foot) / 2) < 1.5;
        if (!side && !bar) continue;
        g.set(col, j, j === top || i === (way > 0 ? 0 : wide - 1) ? "a" : j === foot || i === (way > 0 ? wide - 1 : 0) ? "b" : "c");
      }
      // the handle
      if (i === wide - rail - 1 || i === wide - rail) for (let j = -3; j < 3; j++) g.set(col, Math.round((top + foot) / 2) + j + 6, "x");
    }
  return g.rows();
}

/* ── the bed ───────────────────────────────────────────────────────────────── */

/** the top of the blanket: over whoever's under it, and their feet, and the rest lies flat */
const TUCK = (x: number) => {
  const hump = (at: number, wide: number, high: number) => high * Math.max(0, 1 - ((x - at) / wide) ** 2) ** 0.7;
  return Math.round(BED.rail - 9 - Math.max(hump(ASLEEP.x + 2, 30, 9), hump(ASLEEP.x + 48, 30, 6), hump(ASLEEP.x + 92, 16, 7)));
};
/** a cushion, a bit plump */
function cushion(g: Grid, x: number, y: number, w: number, h: number, body: string) {
  g.over((i, j) => {
    const [u, v] = [(i + 0.5 - x) / w, (j + 0.5 - y) / h];
    if (u < 0 || u > 1 || v < 0 || v > 1) return false;
    // its sides are drawn in, and its corners are out
    const [inU, inV] = [0.035 * Math.sin(Math.PI * v), 0.045 * Math.sin(Math.PI * u)];
    const cut = Math.min(u, 1 - u) * w + Math.min(v, 1 - v) * h;
    return cut > 2.2 && u > inU && u < 1 - inU && v > inV && v < 1 - inV * 0.4;
  }, body);
}

function bed(g: Grid) {
  const { w, rail } = BED;
  // the posts it's on, the head of it higher than the foot
  for (const [x, top] of [[0, rail - 26], [w - 7, rail - 10]] as const) {
    g.box(x, top, 7, F - top, "e").rect(x + 3, top + 4, 1, F - top - 8, "c");
    g.box(x - (x ? 0 : 1), top - 2, x ? 8 : 9, 3, "e");
  }
  // the mattress
  g.box(7, rail - 8, w - 14, 9, "c", { lit: "m", dim: "b" });
  // the board along the front, its corners round where it comes down into the posts
  const { x, y, w: wide, round } = NOOK;
  const open = (i: number, j: number) => {
    if (i < x || i >= x + wide || j < y) return false;
    const [dx, dy] = [Math.max(x + round - i - 0.5, i + 0.5 - (x + wide - round), 0), Math.max(y + round - j - 0.5, 0)];
    return Math.hypot(dx, dy) <= round;
  };
  g.shape((i, j) => i >= 6 && i < w - 6 && j >= rail && j < y + round && !open(i, j), "e", "a", "c");
  g.rect(9, rail + 4, w - 18, 1, "c");
  for (const bolt of [10, w - 13]) g.put(bolt, rail + 6, ["mb", "bk"]);
  // the light under that, all the way round the top of the nook
  const from = (i: number, j: number) => {
    const [dx, dy] = [Math.max(x + round - i - 0.5, i + 0.5 - (x + wide - round), 0), Math.max(y + round - j - 0.5, 0)];
    return dx && dy ? round - Math.hypot(dx, dy) : Math.min(i + 0.5 - x, x + wide - i - 0.5, j + 0.5 - y);
  };
  for (let j = y; j < y + round + 6; j++)
    for (let i = x; i < x + wide; i++) {
      if (!open(i, j)) continue;
      const deep = from(i, j);
      // (it runs out down the posts)
      const out = Math.max(0, j - y - round * 0.72);
      if (out > 9) continue;
      const l = deep < 1 ? "v" : deep < 2 ? "x" : deep < 3 ? ((i * 3 + j) % 4 < 3 ? "z" : undefined) : deep < 4 ? ((i + j) % 2 ? "q" : undefined) : deep < 7 ? ((i + j * 2) % 5 === 0 ? "q" : undefined) : undefined;
      if (l && (i * 7 + j * 3) % 10 >= out) g.set(i, j, l);
    }
}

/** the blanket's ends */
const [FROM, TO] = [10, BED.w - 34];
/** whether there's bed at (`x`, `y`): what goes through it can't be seen in there */
export const solid = (x: number, y: number) => x >= 0 && x < BED.w && y >= (x >= FROM && x < TO ? TUCK(Math.floor(x)) : BED.rail - 8) && y < NOOK.y;

function blanket(g: Grid) {
  const { rail } = BED;
  const [from, to] = [FROM, TO];
  const over = (i: number, j: number) => i >= from && i < to && j >= TUCK(i) && j < rail + 5 - (i % 23 < 2 ? 1 : 0);
  g.over(over, "b", "a", "d");
  // it's turned down at the top, and quilted
  g.tint(over, (i, j) => {
    const down = j - TUCK(i);
    if (down < 4) return "m";
    if (down === 4) return "c";
    return (i + j) % 11 === 0 || (i - j + 400) % 11 === 0 ? "d" : undefined;
  });
}

/* ── the stairs ────────────────────────────────────────────────────────────── */

/** a book's back: how wide, how tall and what it's in */
const BOOKS = [[4, 15, "b"], [3, 13, "c"], [5, 16, "e"], [3, 14, "m"], [4, 12, "c"]] as const;

/** solid, a light under the edge of each, and things kept in them: a racket, books, and
 *  drawers */
function stairs(g: Grid) {
  for (let i = 0; i < STEP.all; i++) {
    const [x, y] = [BED.w + i * STEP.w, BED.rail + STEP.h * (i + 1) + 3];
    const w = STEP.w;
    g.box(x, y, w, F - y, "e", { lit: "b", dim: "c" });
    // the light under its edge
    g.rect(x + 1, y + 1, w - 2, 1, "x");
    for (let j = 2; j < 6; j++) for (let k = 0; k < w - 2; k++) if ((k * 5 + j * 7) % 8 > j * 1.3) g.set(x + 1 + k, y + j, j < 3 ? "z" : "q");
    // the tread, over the edge of it a bit
    g.box(x - (i ? 1 : 0), y - 3, w + 3, 4, "c", { lit: "a", dim: "b" });
    if (i === 0) {
      // open at the front, for the racket
      g.box(x + 6, y + 10, w - 12, F - y - 15, "k", { lit: "c", dim: "b" });
      racket(g, x + 21, y + 14);
    } else if (i === 1) {
      // books, and a drawer under them
      g.box(x + 5, y + 9, w - 10, 20, "k", { lit: "c", dim: "b" });
      let at = x + 7;
      BOOKS.forEach(([bw, h, ink]) => {
        g.box(at, y + 28 - h, bw, h, ink, { lit: "m", dim: "c" });
        at += bw;
      });
      g.put(at + 1, y + 23, [".vvx.", "vxxvx", "xxvxx", "xvxxy", ".xyy."]);
      drawer(g, x + 5, y + 33, w - 10, F - y - 37);
    } else drawer(g, x + 5, y + 9, w - 10, F - y - 13);
  }
}
function drawer(g: Grid, x: number, y: number, w: number, h: number) {
  if (h < 5) return;
  g.box(x, y, w, h, "e", { lit: "b", dim: "c" });
  const mid = y + Math.floor(h / 2) - 1;
  g.rect(x + w / 2 - 5, mid, 10, 1, "a").rect(x + w / 2 - 5, mid + 1, 10, 1, "k");
}

/** a racket stood in there, about as long as it'd really be next to a bed */
function racket(g: Grid, x: number, y: number) {
  const head = (i: number, j: number, by: number) => ((i + 0.5 - x) / (8.5 - by)) ** 2 + ((j + 0.5 - y - 10) / (10.5 - by)) ** 2 <= 1;
  for (let j = y; j < y + 22; j++) for (let i = x - 9; i < x + 9; i++) if (head(i, j, 1.6) && ((i - x + 20) % 3 === 0 || (j - y) % 3 === 1)) g.set(i, j, "c");
  g.shape((i, j) => {
    if (head(i, j, 0) && !head(i, j, 1.7)) return true;
    const down = j - y;
    // the throat's two arms, and the grip
    if (down >= 19 && down < 27) return Math.abs(Math.abs(i + 0.5 - x) - (27 - down) * 0.62) < 1.1;
    return down >= 26 && down < 44 && Math.abs(i + 0.5 - x) < (down < 30 ? 1.2 : 2.1);
  }, "m", "a", "b");
  for (let j = y + 31; j < y + 43; j += 3) g.rect(x - 1, j, 2, 1, "k");
}

/* ── what's in the nook ────────────────────────────────────────────────────── */

/** the beanbag, `down` px of it gone under whoever's landed on it */
export function beanbag(down = 0): Rows {
  const { w, h } = BAG;
  const g = new Grid(w, h, 0, 4);
  const [tall, wide] = [h - down, w + down];
  const shape = (i: number, j: number) => {
    const [u, v] = [(i + 0.5 + down / 2) / wide, (h - j - 0.5) / tall];
    if (u < 0 || u > 1 || v < 0) return false;
    // fat at the bottom, up to a shoulder at the back, and a seat in front of that
    const back = 1 - Math.abs((u - 0.27) / 0.36) ** 2.6;
    const seat = 0.62 * (1 - Math.abs((u - 0.55) / 0.46) ** 4);
    const side = v < 0.3 ? 0.06 * (1 - v / 0.3) ** 2 : 0;
    return v <= Math.max(back, seat) && u > side && u < 1 - side;
  };
  g.shape(shape, "c", "a", "b");
  // its seams, running down from the top
  for (const [top, lean] of [[0.24, -0.1], [0.34, 0.16], [0.44, 0.42]] as const)
    for (let t = 0.12; t < 1; t += 0.01) {
      const [i, j] = [Math.round(wide * (top + lean * t ** 1.5) - down / 2), Math.round(h - tall * (1 - t))];
      if (shape(i, j) && shape(i + 2, j) && shape(i - 2, j) && shape(i, j - 2)) g.set(i, j, "e");
    }
  // a fold where it's sat on
  for (let i = 0; i < w * 0.34; i++) g.set(Math.round(w * 0.46 + i), Math.round(h - tall * 0.44 + Math.sin(i / 5) * 1.4), "e");
  return g.rows();
}

function television(g: Grid) {
  const { x, y, w, h } = GLASS;
  const [left, wide] = [x - 6, w + 12];
  // the stand: a long low box, a cubby in it and a drawer
  g.box(left, F - 14, wide, 11, "e");
  for (const leg of [left + 3, left + wide - 7]) g.box(leg, F - 4, 4, 4, "k", { lit: "b", dim: "c" });
  g.box(left + 4, F - 11, 50, 5, "k", { lit: "k", dim: "c" });
  g.box(left + 58, F - 11, wide - 62, 5, "e", { lit: "b", dim: "c" }).rect(left + wide - 26, F - 9, 6, 1, "a");
  // the player, its light on
  g.box(left + 9, F - 10, 26, 4, "c", { lit: "m", dim: "b" }).rect(left + 12, F - 8, 2, 1, "x");
  // the set
  g.box(x + w / 2 - 10, y + h + 3, 20, 5, "c", { lit: "a", dim: "b" });
  g.box(x - 3, y - 3, w + 6, h + 6, "e", { cut: 1 });
  g.box(x - 1, y - 1, w + 2, h + 2, "k", { lit: "k", dim: "c" });
  g.rect(x, y, w, h, "s");
}

/** the ghost's popcorn: in its hand, from `SAT` */
export const CORN_AT = { x: SAT.x + 19, y: SAT.y + 8 } as const;
export const popcorn = (): Rows => ["..nn.nv..", ".nvnnnvn.", "nnvnvnnvn", "axxaaxxaa", "axxaaxxab", "axxaaxxab", ".xxaaxxb.", ".xxaaxxb.", ".xxaaxxb."];

type Room = {
  /** what's behind whoever's in bed and the ghost, and in front of them */
  back: Rows;
  front: Rows;
};

export function corner(): Room {
  const back = new Grid(SHEET.w, SHEET.h);
  frame(back);
  bed(back);
  // the pillow, stood up against the head of it, and cushions at the foot
  back.box(ASLEEP.x - 26, BED.rail - 37, 52, 31, "m", { cut: 4, lit: "a", dim: "b" });
  back.rect(ASLEEP.x + 12, BED.rail - 32, 10, 1, "a").rect(ASLEEP.x - 20, BED.rail - 14, 8, 1, "b");
  cushion(back, BED.w - 47, BED.rail - 29, 25, 23, "c");
  cushion(back, BED.w - 29, BED.rail - 24, 21, 18, "b");
  stairs(back);
  television(back);
  const front = new Grid(SHEET.w, SHEET.h);
  blanket(front);
  return { back: back.rows(), front: front.rows() };
}

/** lit by the TV, for what faces it in the nook: `rows`, their top left at (`x`, `y`) */
export const byTheTV = (rows: Rows, x: number, y: number) =>
  firelit(rows, GLASS.x + GLASS.w / 2 - x, GLASS.y + GLASS.h / 2 - y, [["x", 64], ["y", 92], ["z", 120]], "ab");

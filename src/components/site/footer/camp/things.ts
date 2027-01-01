/** what's at the camp, a letter a pixel (`shapes.ts`), on a sheet of its own as wide as the
 *  land's (`land.ts`), whose foot is level with that one's */
import { firelit, Grid, mirrored, slanted, type Rows } from "../shapes";
import { chance, MID, SHEET as LAND } from "./land";

export const SHEET = { w: LAND.w, h: 140 + LAND.h - LAND.floor, floor: 140 } as const;
/** the land's row its top is on */
export const TOP = LAND.floor - SHEET.floor;
const F = SHEET.floor;
export type Spot = { x: number; y: number; w: number; h: number };
type Point = readonly [x: number, y: number];

/** how far either side of the middle there's anything */
export const HALF = 314;
/** the middle of the fire's foot */
const FIRE = MID + 48;
/** where the rest of it is, from the left */
const TRUCK = { x: MID - 308, y: F - 46, w: 100, h: 50 } as const;
const POST = MID - 184;
const TENT = { x: MID - 136, y: F - 65 } as const;
const BOX = { x: MID + 114, y: F - 66, w: 56, h: 32 } as const;
const BOARD = { x: MID + 199, y: F - 128, w: 104 } as const;

/** whether a point's inside some corners joined up */
const within = (corners: readonly Point[]) => (x: number, y: number) => {
  let is = false;
  corners.forEach(([x1, y1], i) => {
    const [x2, y2] = corners[(i + 1) % corners.length];
    if (y1 <= y + 0.5 !== y2 <= y + 0.5 && x + 0.5 < x1 + ((y + 0.5 - y1) / (y2 - y1)) * (x2 - x1)) is = !is;
  });
  return is;
};
/** a drawing put in front of what's there already, with its shadow on that */
const inFront = (g: Grid, x: number, y: number, rows: Rows) => g.over((i, j) => (rows[j - y]?.[i - x] ?? ".") !== ".", "e").put(x, y, rows);

/* ── the fire, and what the ghost's toasting on it ─────────────────────────── */

/** a log `long` px, its cut end at the left, going down a step every `run` */
function log(long: number, run: number, thick = 9): Rows {
  const h = thick + (Number.isFinite(run) ? Math.trunc((long - 1) / run) : 0);
  const mid = (thick - 1) / 2;
  return slanted(new Grid(long, h), 0, h - 1, long, thick, run, (i, j) => {
    const end = Math.hypot((i - 3) / 3.5, (j - mid) / (mid + 0.4));
    if (end <= 1) return end > 0.74 ? "a" : end > 0.38 ? "c" : "m";
    if (i < 3 || (i >= long - 1 && (j < 1 || j > thick - 2))) return;
    if (j === 0) return "a";
    if (j === thick - 1) return "b";
    // two cracks along its bark
    if ((j === 3 && (i + 4) % 27 < 13) || (j === 6 && (i + 16) % 31 < 15)) return "k";
    return j > thick - 4 ? "e" : "c";
  }).rows();
}
function stone(w: number, h: number): Rows {
  const g = new Grid(w, h);
  const [cx, cy] = [w / 2, h * 0.64];
  g.shape((x, y) => ((x + 0.5 - cx) / (w / 2)) ** 2 + ((y + 0.5 - cy) / (y < cy ? cy : h * 0.6)) ** 2 <= 1, "e", "b", "c");
  return g.rect(Math.round(w * 0.3), 2, Math.round(w * 0.32), 1, "c").rows();
}
function hearth(back: Grid, front: Grid) {
  back.put(FIRE - 36, F - 17, log(72, Infinity));
  const crossed = log(62, 4);
  front.put(FIRE - 32, F - 2 - crossed.length, mirrored(crossed)).put(FIRE - 30, F - 2 - crossed.length, crossed);
  for (const [off, w, h] of [[-44, 14, 8], [31, 13, 8], [-19, 13, 7], [8, 13, 7], [-34, 17, 10], [-10, 21, 9], [18, 17, 10]] as const) inFront(front, FIRE + off, F + 1 - h, stone(w, h));
}

/** a stick `long` px, a step up every 9, with a twig and a leaf on it */
function stick(long: number): Rows {
  const rise = Math.trunc((long - 1) / 9);
  const g = new Grid(long, rise + 10);
  // (whittled, toward its point)
  slanted(g, 0, rise + 9, long, 3, 9, (i, j) => (i < 1 && j !== 1 ? undefined : i > long - 9 ? (j === 1 ? "a" : undefined) : j === 0 ? "a" : j === 1 ? "b" : i > long - 20 ? undefined : "c"));
  const y = rise + 4;
  return g.set(18, y, "b").set(17, y - 1, "b").put(11, y - 5, ["..ab.", ".aab.", "aabb.", ".bb.."]).rows();
}
/** a marshmallow from its side, `done` once it's gold on the side that's to the fire: the
 *  hole the stick goes in by is at its near end */
function marshmallow(done: boolean): Rows {
  const g = new Grid(14, 12);
  g.put(0, 0, [
    "..nnnnnnnnnn..",
    ".nWWWWWWWWWWn.",
    "nWWWWWWWWWWWWa",
    "nWWWWWWWWWWWWa",
    "nWWWWWWWWWWWWa",
    "nbWWWWWWWWWWWa",
    "nbbWWWWWWWWWWa",
    "nbWWWWWWWWWWWa",
    "nWWWWWWWWWWWva",
    "nvWWWWWWWWWvva",
    ".nvvvvvvvvvva.",
    "..aaaaaaaaaa..",
  ]);
  if (done) g.put(7, 1, ["...xx.", "..xxxy", ".xxyxy", "..xxyy", ".xxxyy", ".xxyxy", "..xxyy", ".xxxyy", "..xyyy", ".xyyy."]);
  return g.rows();
}
/** the two of them, with where that goes: the stick's through the middle of it, and out at
 *  the far end */
export const TOAST = { x: FIRE - 74, y: F - 64 } as const;
export function toast(done: boolean): Rows {
  const g = new Grid(72, 22);
  const long = 64;
  const through = 45;
  // (its left end's where the ghost's hand is, however long it is)
  const top = 18 - stick(long).length + 1;
  g.put(0, top, stick(long));
  const row = 18 - 1 - Math.trunc((through + 7) / 9);
  return g.put(through, row - 6, marshmallow(done)).rows();
}
/** the ghost's head's top left, once it's got hold of that */
export const SITS = { x: TOAST.x - 21, y: TOAST.y + 3 } as const;
export const FLAMES = { x: FIRE, y: F - 7, w: 104, h: 104, wide: 42, high: 62 } as const;
/** the smoke's sheet: its foot's in among the tips of those */
export const SMOKE = { x: FIRE, y: F - 56, w: 56, h: 118 } as const;

/* ── the words ─────────────────────────────────────────────────────────────── */

/** a board of the signpost, its point at the right */
const TALL = 17;
function board(w: number, seed: number): Rows {
  const g = new Grid(w, TALL);
  const mid = (TALL - 1) / 2;
  g.shape((x, y) => x <= w - 1 - Math.round(Math.abs(y - mid) * 0.9), "e", "a", "b");
  // its grain, clear of the word
  return g.rect(4 + seed * 5, 2, 15, 1, "c").rect(14 + seed * 3, TALL - 3, 13, 1, "c").rows();
}
/** px of the board to a letter of the word on it */
const BOARD_LETTER = 4.1;
export type Board = Spot & { right: boolean };
/** the pages, one to a board, each pointing the other way from the last */
export const boardsFor = (words: readonly string[]): Board[] =>
  words.map((word, i) => {
    const w = Math.round(word.length * BOARD_LETTER) + 22;
    const right = i % 2 === 1;
    return { x: right ? POST - 3 : POST + 10 - w, y: F - 98 + i * 19, w, h: TALL, right };
  });
function signpost(g: Grid, all: readonly Board[]) {
  const top = F - 106;
  g.shape((x, y) => x >= POST && x < POST + 7 && y >= top + Math.abs(x - POST - 3) && y <= F, "e").rect(POST + 2, top + 8, 1, F - top - 12, "c");
  all.forEach((b, i) => {
    const rows = board(b.w, i % 3);
    inFront(g, b.x, b.y, b.right ? rows : mirrored(rows));
    g.rect(POST + 3, b.y + 2, 1, 1, "a").rect(POST + 3, b.y + TALL - 3, 1, 1, "a");
  });
  clump(g, POST - 4, F, 1);
  clump(g, POST + 10, F, 8);
}

/** a trailhead's notice board, with a roof over it: a map of round here, and room under that
 *  for three papers, pinned over the foot of it */
export const PAPER = { w: 30, h: 40 } as const;
const MAP = { x: BOARD.x + 5, y: BOARD.y + 19, w: 94, h: 35 } as const;
export const PAPERS: readonly Spot[] = [0, 1, 2].map((i) => ({ x: BOARD.x + 5 + i * 32, y: BOARD.y + 52, ...PAPER }));
/** the map: the way from the camp, round the lake and up the mountain */
function map(): Rows {
  const { w, h } = MAP;
  const g = new Grid(w, h);
  g.box(0, 0, w, h, "z", { lit: "y", dim: "q" });
  // the heights, as rings round two tops
  const high = (x: number, y: number) => 46 * Math.exp(-(((x - 67) / 15) ** 2) - ((y - 11) / 9) ** 2) + 34 * Math.exp(-(((x - 20) / 14) ** 2) - ((y - 7) / 9) ** 2) + 2 * Math.sin(x / 5) + 1.5 * Math.sin(y / 3 + x / 9);
  const ring = (x: number, y: number) => Math.floor((high(x, y) + 3) / 8);
  // the lake, and the river down to it
  const lake = (x: number, y: number) => ((x - 42) / 13) ** 2 + ((y - 23 - Math.sin(x / 4)) / 5.5) ** 2 < 1;
  const river = (x: number, y: number) => y < 20 && Math.abs(x - 43 - 3 * Math.sin(y / 3.2)) < 1;
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      if (lake(x, y)) g.set(x, y, !lake(x, y - 1) || !lake(x - 1, y) ? "o" : "q");
      else if (river(x, y)) g.set(x, y, "q");
      else if (ring(x, y) !== ring(x + 1, y) || ring(x, y) !== ring(x, y + 1)) g.set(x, y, "q");
    }
  // the trail, in dashes, from the tent to the top
  const way: readonly Point[] = [[14, 27], [24, 30], [36, 31], [50, 30], [59, 25], [62, 20], [70, 18], [68, 11]];
  let gone = 0;
  for (let i = 1; i < way.length; i++) {
    const [[x1, y1], [x2, y2]] = [way[i - 1], way[i]];
    const n = Math.round(Math.hypot(x2 - x1, y2 - y1) * 1.4);
    for (let k = 0; k < n; k++, gone++) if (gone % 7 < 4) g.set(Math.round(x1 + ((x2 - x1) * k) / n), Math.round(y1 + ((y2 - y1) * k) / n), "n");
  }
  g.put(8, 23, ["...n...", "..nnn..", ".nnonn.", "nnooonn"]);
  g.put(67, 4, ["nvv", "nvvv", "nvv", "n..", "n..", "n.."]);
  // which way's north
  return g.put(82, 4, ["...n...", "...n...", "..nnn..", "nnnonnn", "..nnn..", "...n...", "...n..."]).rows();
}
function noticeBoard(g: Grid) {
  const { x, y, w } = BOARD;
  for (const at of [x + 8, x + w - 15]) g.box(at, y + 10, 7, F - y - 9, "e").rect(at + 2, y + 100, 1, F - y - 104, "c");
  // a rail across between them, low down
  g.box(x + 15, F - 14, w - 30, 4, "e", { lit: "b", dim: "c" });
  // the board, and its frame
  g.box(x + 1, y + 15, w - 2, 81, "c").rect(x + 4, y + 18, w - 8, 75, "k");
  inFront(g, MAP.x, MAP.y, map());
  for (const at of [MAP.x + 2, MAP.x + MAP.w - 4]) g.put(at, MAP.y + 1, ["vx", "xy"]);
  // the roof: two rows of shingles, over its edges
  const roof = (i: number, j: number) => j >= y && j < y + 15 && i >= x - 7 + Math.round((y + 14 - j) * 0.9) && i < x + w + 7 - Math.round((y + 14 - j) * 0.9);
  g.over(roof, "e", "a", "b");
  g.tint(roof, (i, j) => {
    const row = Math.floor((j - y) / 5);
    return (j - y) % 5 === 4 ? "k" : (i + row * 5) % 11 === 0 ? "k" : (j - y) % 5 === 0 ? "c" : undefined;
  });
  clump(g, x + 5, F, 3);
  clump(g, x + w - 6, F, 5);
}
/** one of the papers, pinned up; `on`, in the light */
export function paper(on: boolean): Rows {
  const g = new Grid(PAPER.w, PAPER.h);
  g.box(0, 0, PAPER.w, PAPER.h, on ? "x" : "e", on ? { lit: "v", dim: "y" } : { lit: "m", dim: "b" });
  // a corner of it's turned up
  const { w, h } = PAPER;
  g.rect(w - 5, h - 1, 5, 1, ".").rect(w - 1, h - 5, 1, 5, ".").put(w - 5, h - 5, on ? ["xxxxw", "xxxw.", "xxw..", "xw...", "w...."] : ["eeeea", "eeea.", "eea..", "ea...", "a...."]);
  return g.put(w / 2 - 1, 1, on ? ["nn", "nn"] : ["vx", "xy"]).rows();
}

/** a mailbox from its side: its door's at the left, and its flag's up. There's a letter
 *  painted on it (`envelope`), and the address is on a plank across its post */
export const PLANK: Spot = { x: BOX.x + 28 - 44, y: BOX.y + BOX.h + 7, w: 88, h: 14 };
export const LETTER: Spot = { x: BOX.x + 21, y: BOX.y + 10, w: 22, h: 15 };
/** all of it that can be pointed at */
export const MAIL: Spot = { x: PLANK.x, y: BOX.y, w: PLANK.w, h: PLANK.y + PLANK.h - BOX.y };
export function envelope(on: boolean): Rows {
  const { w, h } = LETTER;
  const [fill, line, rim] = on ? ["x", "y", "v"] : ["b", "e", "a"];
  const g = new Grid(w, h);
  g.box(0, 0, w, h, fill, { lit: rim, dim: on ? "y" : "m" });
  // its flap, and the seal on that
  for (let i = 1; i < w / 2; i++) g.set(i, 1 + Math.round(i * 0.72), line).set(w - 1 - i, 1 + Math.round(i * 0.72), line);
  return g.put(w / 2 - 2, 7, on ? [".nn.", "nnnn", "nnnn", ".nn."] : [".wx.", "wxxy", "xxyy", ".yy."]).rows();
}
function mailbox(g: Grid) {
  const { x, y, w, h } = BOX;
  const foot = y + h;
  g.box(x + 24, foot, 9, F - foot + 1, "e").rect(x + 27, foot + 24, 1, F - foot - 27, "c");
  // the shelf it's on
  g.box(x + 6, foot, w - 12, 4, "c");
  // round over the top, all along it
  const body = (i: number, j: number) => {
    if (i < x + 4 || i >= x + w || j < y || j >= foot) return false;
    const cut = [6, 4, 2, 1, 1][j - y] ?? 0;
    return i < x + w - cut;
  };
  g.shape(body, "e");
  g.tint(body, (_, j) => (j - y < 3 ? "b" : j - y < 6 ? "c" : j > foot - 3 ? "c" : undefined));
  // the door on the end of it, that we can only see a bit of, its hinge and its catch
  const door = (i: number, j: number) => j >= y && j < foot && Math.abs(i + 0.5 - x - 6) <= 6 * Math.min(1, ((j - y + 1) / 10) ** 0.5);
  g.shape(door, "c", "a", "b").put(x + 4, y + 7, ["aa.", "abk", "abk", ".kk"]).rect(x + 3, foot - 3, 6, 1, "k");
  // the flag: tin, its end cut to a swallow's tail, on an arm that's turned up on a bolt
  g.put(x + w - 19, y - 14, [
    ".ab..............",
    ".abvvvvvvvvvvvvv.",
    ".abwxxxxxxxxxxy..",
    ".abwxxxxxxxxxy...",
    ".abwxxxxxxxxy....",
    ".abwxxxxxxxxxy...",
    ".abwxxxxxxxxxxy..",
    ".abyyyyyyyyyyyyy.",
    ".ab..............",
    ".ab..............",
    ".ab..............",
    ".ab..............",
    ".ab..............",
    ".ab..............",
    ".abk.............",
    ".abk.............",
    "aaabk............",
    "amxbk............",
    "abbbk............",
    ".kkk.............",
  ]);
  // the plank with the address on, nailed across the post
  const p = PLANK;
  inFront(g, p.x, p.y, plank(p.w, p.h));
  clump(g, x + 20, F, 4);
  clump(g, x + 36, F, 7);
}
function plank(w: number, h: number): Rows {
  const g = new Grid(w, h);
  // (its ends are sawn a bit uneven)
  g.shape((x, y) => x >= (y % 5 < 2 ? 1 : 0) && x < w - (y % 6 < 3 ? 0 : 1), "e", "a", "b");
  g.rect(6, 2, 17, 1, "c").rect(50, 2, 22, 1, "c").rect(14, h - 3, 26, 1, "c").rect(58, h - 3, 9, 1, "c");
  return g.rows();
}

/* ── the way back up ───────────────────────────────────────────────────────── */

/** the truck that brought everyone, its nose to the way home. `on`, only what of it's lit:
 *  its lamps, and the beam ahead of it */
export const RIDE: Spot = TRUCK;
/** the side of its bed, where the words go */
export const BED: Spot = { x: TRUCK.x + 51, y: TRUCK.y + 14, w: 44, h: 13 };
const BEAM = 46;
function truck(g: Grid) {
  const { x, y } = TRUCK;
  const foot = F + 3;
  // what's in the back: logs, a rolled-up mat, and a crate
  for (const [dx, dy] of [[58, 9], [66, 9], [62, 3]] as const) g.disc(x + dx, y + dy, 4, "c", "a", "b").disc(x + dx, y + dy, 2, "m", "m", "b").set(x + dx, y + dy, "e");
  g.box(x + 73, y + 5, 18, 10, "e", { lit: "b", dim: "c" }).rect(x + 74, y + 9, 16, 1, "k").rect(x + 79, y + 6, 1, 8, "c").rect(x + 84, y + 6, 1, 8, "c");
  // the cab: its roof's round, and the glass leans back from the bonnet
  const cab = (i: number, j: number) => {
    const [u, v] = [i - x, j - y];
    if (v < 0 || v > 34 || u > 51) return false;
    const front = 31 - Math.min(6, Math.max(0, v - 1) * 0.45);
    const round = v < 4 ? [5, 3, 1, 1][v] : 0;
    return u >= (v < 19 ? front : 25) + round && u <= 51 - (v < 4 ? [4, 2, 1, 1][v] : 0);
  };
  g.shape(cab, "c");
  // its window, and a shine across that
  const glass = (i: number, j: number) => cab(i - 4, j) && cab(i + 5, j) && j >= y + 5 && j <= y + 17;
  g.shape(glass, "k", "b", "b");
  g.tint(glass, (i, j) => ((i + j - x - y) % 17 < 3 ? "d" : undefined));
  g.rect(x + 39, y + 5, 2, 13, "c");
  // the bonnet, its nose round, and the side of the bed
  const nose = (i: number, j: number) => {
    const [u, v] = [i - x, j - y];
    return u >= 3 + ([7, 4, 2, 1, 1][v - 18] ?? 0) && u < 30 && v >= 18 && v <= 36;
  };
  g.shape(nose, "c");
  g.box(x + 24, y + 18, 28, 19, "c", { lit: "c", dim: "b" }).rect(x + 26, y + 18, 5, 1, "a");
  g.box(x + 51, y + 12, 46, 25, "c").rect(x + 52, y + 13, 44, 1, "m");
  // the door, and its handle
  g.rect(x + 29, y + 19, 1, 17, "k").rect(x + 49, y + 4, 1, 32, "k").rect(x + 44, y + 22, 4, 1, "a").rect(x + 44, y + 23, 4, 1, "k");
  // the vents in the bonnet
  for (const dy of [23, 26, 29]) g.rect(x + 15, y + dy, 8, 1, "k");
  // the sill, and a bumper at each end
  g.rect(x + 28, y + 36, 40, 2, "b").box(x, y + 33, 8, 4, "m", { lit: "a", dim: "b" }).box(x + 94, y + 33, 6, 4, "m", { lit: "a", dim: "b" });
  // the lamps
  g.disc(x + 6, y + 26, 3, "v", "a", "b").rect(x + 95, y + 23, 2, 5, "x");
  // the wheels, under their arches
  for (const cx of [x + 18, x + 79]) {
    const cy = foot - 9;
    g.shape((i, j) => Math.hypot(i - cx, j - cy) <= 12.3 && j <= cy - 1, "c", "a", "b");
    g.disc(cx, cy, 9.4, "k", "k", "k").disc(cx, cy, 8.4, "e", "c", "k").disc(cx, cy, 4.4, "m", "a", "b").disc(cx, cy, 1.5, "e", "e", "e");
  }
  clump(g, x + 34, F + 2, 2);
  clump(g, x + 60, F + 2, 6);
}
/** its lamps on, and what they light: on a sheet `BEAM` wider than it at the left */
export function lamps(): Rows {
  const g = new Grid(TRUCK.w + BEAM, TRUCK.h);
  const [lx, ly] = [BEAM + 4, 26];
  for (let i = 0; i < lx; i++) {
    const half = 2 + ((lx - i) / lx) * 12;
    for (let j = Math.round(ly - half * 0.55); j <= ly + half; j++) {
      // (each band of it ends round)
      const far = Math.hypot(lx - i, (j - ly - 3) * 1.5) / lx;
      if (far < 0.98) g.set(i, j, far < 0.34 ? "y" : far < 0.68 ? "q" : "o");
    }
  }
  return g.disc(BEAM + 6, ly, 3, "n", "W", "v").rect(BEAM + 95, 23, 2, 5, "v").rows();
}

/* ── the tent ──────────────────────────────────────────────────────────────── */

/** its door's to the fire, open, with a lantern on inside */
function tent(g: Grid) {
  const at = (corners: readonly Point[]) => corners.map(([x, y]) => [TENT.x + x, TENT.y + y] as const);
  const [top, back] = [[65, 4], [22, 10]] as const;
  // its ropes, and the pegs they're on
  const rope = ([x1, y1]: Point, [x2, y2]: Point) => {
    const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
    for (let i = 0; i <= n; i++) g.set(Math.round(TENT.x + x1 + ((x2 - x1) * i) / n), Math.round(TENT.y + y1 + ((y2 - y1) * i) / n), "c");
  };
  rope(back, [-7, 58]);
  g.rect(TENT.x - 8, TENT.y + 56, 2, 5, "a");
  // its side, sagging a little between the poles
  const side = within(at([top, [44, 8], back, [14, 30], [3, 58], [20, 61], [37, 64], [50, 36]]));
  g.shape(side, "c", "a", "b");
  g.tint(side, (x, y) => {
    // a seam down the middle of it, and it's darker low down
    const [u, v] = [x - TENT.x, y - TENT.y];
    const seam = 45 - ((v - 7) / 55) * 23;
    return Math.abs(u - seam) < 0.8 ? "e" : v > 50 - u * 0.1 ? "e" : undefined;
  });
  // the front, and the way in
  const front = within(at([top, [37, 65], [94, 65]]));
  g.shape(front, "e", "a", "b");
  const open = within(at([[65, 15], [49, 65], [83, 65]]));
  for (let y = TENT.y; y < TENT.y + 65; y++)
    for (let x = TENT.x; x < TENT.x + 96; x++) {
      if (!open(x, y)) continue;
      const far = Math.hypot((x - TENT.x - 66) / 1, (y - TENT.y - 46) / 1.35);
      g.set(x, y, far < 6 ? "v" : far < 12 ? "x" : far < 19 ? "y" : "q");
    }
  // its flaps, tied back either side
  const flap = (corners: readonly Point[]) => g.shape(within(at(corners)), "c", "a", "b");
  flap([[65, 12], [55, 36], [51, 40], [47, 65], [41, 65], [50, 38]]);
  flap([[65, 12], [76, 36], [80, 40], [84, 65], [90, 65], [81, 38]]);
  g.rect(TENT.x + 50, TENT.y + 37, 5, 2, "x").rect(TENT.x + 76, TENT.y + 37, 5, 2, "x");
  // the lantern, hung from the top of it
  g.rect(TENT.x + 65, TENT.y + 18, 1, 22, "z").put(TENT.x + 63, TENT.y + 40, [".bb..", "bnnb.", "nnnn.", "nnnn.", "bbbb."]);
  // the poles, crossed over it
  for (let i = 0; i < 6; i++) g.set(TENT.x + 62 + i, TENT.y + i, "m").set(TENT.x + 67 - i, TENT.y + i, "b");
}

/* ── the ground ────────────────────────────────────────────────────────────── */

/** some grass, its blades leaning their own ways; `n`, which */
function clump(g: Grid, x: number, y: number, n: number, ink: readonly [string, string] = ["b", "c"]) {
  const blades = 4 + Math.floor(chance(n * 3.1) * 4);
  for (let i = 0; i < blades; i++) {
    const tall = 3 + Math.round(chance(n * 7.7 + i * 1.3) * 4);
    const lean = (chance(n * 2.9 + i * 5.1) - 0.5) * 5;
    const from = x + Math.round((i - (blades - 1) / 2) * 1.7);
    for (let j = 0; j < tall; j++) g.set(from + Math.round(lean * (j / tall) ** 1.7), y - j, j > tall - 3 ? ink[0] : ink[1]);
  }
}

/** the row its edge by the water's on */
const BANK = (x: number) => F - 9 + Math.round(Math.sin(x / 41) * 1.6 + Math.sin(x / 17 + 2) * 0.9);
/** a tone up and a tone down from each the ground's in */
const UP: Record<string, string> = { k: "e", e: "c", q: "z", z: "y", y: "x", x: "w" };
const DOWN: Record<string, string> = { k: "u", e: "k", q: "o", z: "q", y: "z", x: "y" };

function ground(g: Grid) {
  const lies = Array.from({ length: SHEET.h }, () => Array<string>(SHEET.w).fill("."));
  const has = (x: number, y: number) => x >= 0 && x < SHEET.w && y < SHEET.h && y >= BANK(x);
  const tone = (x: number, y: number, to: Record<string, string>) => {
    if (has(x, y)) lies[y][x] = to[lies[y][x]] ?? lies[y][x];
  };
  for (let x = 0; x < SHEET.w; x++)
    for (let y = BANK(x); y < SHEET.h; y++) {
      // the fire's light on it: less the further off, its edges as uneven as the ground is
      const round = Math.atan2((y - F + 1) / 15, (x - FIRE) / 148);
      const far = Math.hypot((x - FIRE) / 148, (y - F + 1) / 15) + Math.sin(round * 9) * 0.02 + Math.sin(round * 23 + 1) * 0.014 + Math.sin(y * 2.1) * 0.012;
      lies[y][x] = far < 0.36 ? "y" : far < 0.62 ? "z" : far < 0.92 ? "q" : "k";
    }
  // bare earth and hollows: low flat patches, bigger the nearer they are, never on a line
  for (let i = 0; i < 190; i++) {
    const y = Math.round(F - 6 + chance(i * 3.7 + 1) ** 0.8 * 34);
    const near = (y - F + 8) / 36;
    const [x, rx, ry] = [chance(i * 6.1) * SHEET.w, 5 + near * 13 * chance(i * 2.3) + chance(i * 9.7) * 6, 0.8 + near * 1.9 * chance(i * 4.9 + 3)];
    const to = i % 5 < 3 ? UP : DOWN;
    for (let b = -3; b <= 3; b++)
      for (let a = -Math.ceil(rx); a <= rx; a++) if ((a / rx) ** 2 + ((b + Math.sin(a / 2.7 + i) * 0.35) / ry) ** 2 <= 1 && lies[y + b]?.[Math.round(x + a)] !== undefined) tone(Math.round(x + a), y + b, to);
  }
  // needles and scuffs: short strokes, all nearly level
  for (let i = 0; i < 420; i++) {
    const [x, y] = [Math.floor(chance(i * 1.9 + 4) * SHEET.w), Math.round(F - 7 + chance(i * 8.3) * 35)];
    const long = 2 + Math.floor(chance(i * 5.7) * 5);
    const bends = Math.floor(chance(i * 2.2) * long);
    for (let a = 0; a < long; a++) tone(x + a, y + (a > bends ? 1 : 0), i % 3 ? UP : DOWN);
  }
  lies.forEach((row, y) => row.forEach((l, x) => l !== "." && g.set(x, y, y === BANK(x) ? ({ y: "x", z: "y", q: "z" }[l] ?? (l === "x" ? "w" : "b")) : l)));

  // where the truck came in: two ruts, back off to the left
  for (const [row, dips] of [[F + 9, 0], [F + 16, 1.3]] as const)
    for (let x = 0; x < TRUCK.x + 96; x++) {
      const y = Math.round(row + Math.sin(x / 37 + dips) * 1.4);
      // (worn away here and there)
      if (Math.sin(x / 11 + dips * 3) + Math.sin(x / 4.3) * 0.5 < -0.9) continue;
      g.rect(x, y, 1, 2, "u").set(x, y + 2, "e");
    }
  // stones, each with its light and its shadow
  for (let i = 0; i < 64; i++) {
    const [x, y] = [Math.floor(chance(i * 7.3 + 2) * SHEET.w), Math.round(F - 4 + chance(i * 3.9 + 5) * 30)];
    const w = 2 + Math.floor(chance(i * 5.3) ** 2 * 7);
    if (Math.abs(x - FIRE) < 56 && y < F + 6) continue;
    const h = Math.max(1, Math.round(w * 0.45));
    g.rect(x + 1, y + h, w + 1, 1, "u").rect(x, y, w, h, "c").rect(x + (w > 3 ? 1 : 0), y - (w > 3 ? 1 : 0), Math.max(1, w - (w > 3 ? 2 : 0)), 1, "b");
    if (w > 5) g.rect(x + 1, y, 2, 1, "b").rect(x + w - 2, y + h - 1, 2, 1, "e");
  }
  // and grass: all along the water, and here and there nearer
  for (let i = 0; i < 74; i++) {
    const x = Math.floor(chance(i * 4.1) * SHEET.w);
    if (Math.abs(x - FIRE) > 78) clump(g, x, BANK(x), i);
  }
  for (let i = 0; i < 40; i++) {
    const [x, y] = [Math.floor(chance(i * 9.1 + 6) * SHEET.w), Math.round(F + 3 + chance(i * 2.7 + 8) * 24)];
    if (Math.abs(x - FIRE) > 62) clump(g, x, y, i + 90, ["c", "e"]);
  }
}

/** all of it: what's behind the fire, and in front of that */
export function camp(pages: readonly string[]): { back: Rows; front: Rows; boards: Board[] } {
  const [back, front] = [new Grid(SHEET.w, SHEET.h), new Grid(SHEET.w, SHEET.h)];
  ground(back);
  tent(back.within(TENT.x - 10, TENT.y - 2, 112, 72));
  hearth(back.within(FIRE - 50, F - 30, 100, 34), front.within(FIRE - 50, F - 30, 100, 34));
  const boards = boardsFor(pages);
  truck(front.within(TRUCK.x - 2, TRUCK.y - 6, TRUCK.w + 4, TRUCK.h + 10));
  signpost(front.within(POST - 60, F - 110, 130, 114), boards);
  mailbox(front.within(PLANK.x - 2, BOX.y - 14, PLANK.w + 6, F - BOX.y + 18));
  noticeBoard(front.within(BOARD.x - 10, BOARD.y - 2, BOARD.w + 22, F - BOARD.y + 6));
  const lit = (g: Grid) => firelit(g.rows(), FIRE, F - 26, [["w", 30], ["x", 62], ["y", 100], ["z", 150]], "abm");
  return { back: lit(back), front: lit(front), boards };
}

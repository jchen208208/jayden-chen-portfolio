/** what's at the camp, a letter a pixel (`shapes.ts`), on a sheet of its own as wide as the
 *  land's (`land.ts`), whose foot is level with that one's */
import { firelit, Grid, mirrored, slanted, type Rows } from "../shapes";
import { chance, MID, SHEET as LAND } from "./land";

export const SHEET = { w: LAND.w, h: 112 + LAND.h - LAND.floor, floor: 112 } as const;
/** the land's row its top is on */
export const TOP = LAND.floor - SHEET.floor;
const F = SHEET.floor;
export type Spot = { x: number; y: number; w: number; h: number };
type Point = readonly [x: number, y: number];

/** the middle of the fire's foot */
const FIRE = MID + 38;
/** where the rest of it is */
const POST = MID - 198;
const TENT = { x: MID - 146, y: F - 65 } as const;
const BOX = { x: MID + 80, y: F - 58, w: 56, h: 30 } as const;
const BOARD = { x: MID + 139, y: F - 98, w: 104 } as const;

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
  slanted(g, 0, rise + 9, long, 3, 9, (i, j) => (i < 1 && j !== 1 ? undefined : j === 0 ? "a" : j === 1 ? "b" : i > long - 12 ? undefined : "c"));
  const y = rise + 4;
  return g.set(18, y, "b").set(17, y - 1, "b").put(11, y - 5, ["..ab.", ".aab.", "aabb.", ".bb.."]).rows();
}
const MALLOW = { w: 12, h: 10 } as const;
/** a marshmallow, `done` once it's gold on the side that's to the fire */
function marshmallow(done: boolean): Rows {
  const g = new Grid(MALLOW.w, MALLOW.h);
  g.shape((x, y) => Math.min(x, MALLOW.w - 1 - x) + Math.min(y, MALLOW.h - 1 - y) >= 2, "n", "W", "a");
  if (done) g.put(7, 1, ["..x.", ".xxy", "..xy", ".xyy", "xxyy", ".xyy", "..xy", ".xy."]);
  return g.rows();
}
/** the two of them, with where that goes */
export const TOAST = { x: FIRE - 74, y: F - 62 } as const;
export function toast(done: boolean): Rows {
  const g = new Grid(64, 20);
  return g.put(0, 4, stick(50)).put(42, 1, marshmallow(done)).rows();
}
/** the ghost's head's top left, once it's got hold of that */
export const SITS = { x: TOAST.x - 21, y: TOAST.y + 1 } as const;
export const FLAMES = { x: FIRE, y: F - 7, w: 42, h: 62 } as const;

/* ── the words ─────────────────────────────────────────────────────────────── */

/** a board of the signpost, its point at the right */
const TALL = 15;
function board(w: number, seed: number): Rows {
  const g = new Grid(w, TALL);
  const mid = (TALL - 1) / 2;
  g.shape((x, y) => x <= w - 1 - Math.round(Math.abs(y - mid) * 0.9), "e", "a", "b");
  // its grain, clear of the word
  return g.rect(4 + seed * 5, 2, 15, 1, "c").rect(14 + seed * 3, TALL - 3, 13, 1, "c").rows();
}
export type Board = Spot & { right: boolean };
/** the pages, one to a board, each pointing the other way from the last */
export const boardsFor = (words: readonly string[]): Board[] =>
  words.map((word, i) => {
    const w = Math.round((word.length * 11.2) / 3) + 20;
    const right = i % 2 === 1;
    return { x: right ? POST - 3 : POST + 10 - w, y: F - 90 + i * 18, w, h: TALL, right };
  });
function signpost(g: Grid, all: readonly Board[]) {
  const top = F - 97;
  g.shape((x, y) => x >= POST && x < POST + 7 && y >= top + Math.abs(x - POST - 3) && y <= F, "e").rect(POST + 2, top + 8, 1, F - top - 12, "c");
  all.forEach((b, i) => {
    const rows = board(b.w, i % 3);
    inFront(g, b.x, b.y, b.right ? rows : mirrored(rows));
    g.rect(POST + 3, b.y + 2, 1, 1, "a").rect(POST + 3, b.y + TALL - 3, 1, 1, "a");
  });
  tuft(g, POST - 4, F);
  tuft(g, POST + 9, F);
}

/** a notice board with a roof over it, and room on it for three papers */
export const PAPER = { w: 30, h: 40 } as const;
export const PAPERS: readonly Spot[] = [0, 1, 2].map((i) => ({ x: BOARD.x + 5 + i * 32, y: BOARD.y + 19, ...PAPER }));
function noticeBoard(g: Grid) {
  const { x, y, w } = BOARD;
  for (const at of [x + 8, x + w - 15]) g.box(at, y + 10, 7, F - y - 9, "e").rect(at + 2, y + 64, 1, F - y - 68, "c");
  // the board, and its frame
  g.box(x + 1, y + 15, w - 2, 48, "c").rect(x + 4, y + 18, w - 8, 42, "k");
  // the roof: two rows of shingles, over its edges
  const roof = (i: number, j: number) => j >= y && j < y + 15 && i >= x - 7 + Math.round((y + 14 - j) * 0.9) && i < x + w + 7 - Math.round((y + 14 - j) * 0.9);
  g.over(roof, "e", "a", "b");
  g.tint(roof, (i, j) => {
    const row = Math.floor((j - y) / 5);
    return (j - y) % 5 === 4 ? "k" : (i + row * 5) % 11 === 0 ? "k" : (j - y) % 5 === 0 ? "c" : undefined;
  });
  tuft(g, x + 5, F);
  tuft(g, x + w - 6, F);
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

/** a mailbox from its side: its door's at the left, and its flag's up. The address goes on
 *  it in two rows */
export const ADDRESS: Spot = { x: BOX.x + 11, y: BOX.y + 8, w: BOX.w - 12, h: BOX.h - 11 };
function mailbox(g: Grid) {
  const { x, y, w, h } = BOX;
  const foot = y + h;
  g.box(x + 23, foot, 9, F - foot + 1, "e").rect(x + 26, foot + 5, 1, F - foot - 9, "c");
  // the shelf it's on, and the brace under that
  g.box(x + 6, foot, w - 12, 4, "c");
  // round over the top, all along it
  const body = (i: number, j: number) => {
    if (i < x + 4 || i >= x + w || j < y || j >= foot) return false;
    const cut = [5, 3, 2, 1, 1][j - y] ?? 0;
    return i < x + w - cut;
  };
  g.shape(body, "e");
  g.tint(body, (_, j) => (j - y < 3 ? "b" : j - y < 5 ? "c" : j > foot - 4 ? "c" : undefined));
  // the door on the end of it, that we can only see a bit of
  const door = (i: number, j: number) => j >= y && j < foot && Math.abs(i + 0.5 - x - 5) <= 5 * Math.min(1, ((j - y + 1) / 9) ** 0.5);
  g.shape(door, "c", "a", "b").rect(x + 4, y + 4, 2, 4, "a");
  // and the flag
  g.rect(x + w - 11, y - 11, 2, 16, "a").rect(x + w - 9, y - 11, 9, 7, "x").rect(x + w - 9, y - 11, 9, 1, "v").rect(x + w - 9, y - 5, 9, 1, "y").rect(x + w - 12, y + 4, 4, 2, "b");
  tuft(g, x + 20, F);
  tuft(g, x + 34, F);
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

/** a few blades of grass */
const tuft = (g: Grid, x: number, y: number) => g.put(x - 3, y - 5, ["..b....", "..b..b.", "b.bb.b.", ".bcb.c.", ".ccbcc."]);

/** the row its edge by the water's on */
const BANK = (x: number) => F - 9 + Math.round(Math.sin(x / 41) * 1.6 + Math.sin(x / 17 + 2) * 0.9);

function ground(g: Grid) {
  for (let x = 0; x < SHEET.w; x++)
    for (let y = BANK(x); y < SHEET.h; y++) {
      // the fire's light on it: less the further off, in rings
      const far = Math.hypot((x - FIRE) / 148, (y - F + 1) / 15) + (((x * 3 + y * 5) % 7) - 3) * 0.012;
      const edge = y === BANK(x);
      g.set(x, y, far < 0.36 ? (edge ? "x" : "y") : far < 0.62 ? (edge ? "y" : "z") : far < 0.92 ? (edge ? "z" : "q") : edge ? "b" : "k");
    }
  // stones and grass here and there
  for (const [x, w] of [[MID - 330, 9], [MID - 168, 6], [MID + 292, 8], [MID + 74, 5]] as const) g.rect(x, F + 2, w, 2, "c").rect(x + 1, F + 1, w - 3, 1, "b");
  for (let i = 0; i < 46; i++) {
    const x = Math.floor(chance(i * 4.1) * SHEET.w);
    if (Math.abs(x - FIRE) > 78) tuft(g, x, BANK(x) + 1);
  }
}

/** all of it: what's behind the fire, and in front of that */
export function camp(pages: readonly string[]): { back: Rows; front: Rows; boards: Board[] } {
  const [back, front] = [new Grid(SHEET.w, SHEET.h), new Grid(SHEET.w, SHEET.h)];
  ground(back);
  tent(back.within(TENT.x - 10, TENT.y - 2, 112, 72));
  hearth(back.within(FIRE - 50, F - 30, 100, 34), front.within(FIRE - 50, F - 30, 100, 34));
  const boards = boardsFor(pages);
  signpost(front.within(POST - 50, F - 100, 110, 104), boards);
  mailbox(front.within(BOX.x - 2, BOX.y - 14, BOX.w + 6, F - BOX.y + 18));
  noticeBoard(front.within(BOARD.x - 10, BOARD.y - 2, BOARD.w + 22, F - BOARD.y + 6));
  const lit = (g: Grid) => firelit(g.rows(), FIRE, F - 26, [["w", 30], ["x", 62], ["y", 100], ["z", 150]], "abm");
  return { back: lit(back), front: lit(front), boards };
}

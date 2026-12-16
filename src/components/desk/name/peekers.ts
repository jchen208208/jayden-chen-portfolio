/**
 * The Critters name: the shaded letters (`letters.ts`) with a few of the
 * Experience pictures' creatures (`sections/critters.ts`) hiding behind them.
 * Each hides behind a letter's top — the A's arch, the D's and C's tops, the
 * last N's stems — with only its ears and eyes showing; lit (the letter
 * hovered) it pops up and hooks its paws over the edge. (`side` peeking, round
 * a letter's edge, is there for trying, but the creatures are drawn facing
 * out, so half a face reads as a blob.)
 *
 * A creature shows only outside its letter: above the letter's own outline
 * (so round the A's shoulders too) and above row `edge`, below which it's
 * always hidden — that keeps it from showing through a letter's holes.
 *
 * Imports nothing at runtime, so a plain script can load it to draw the art
 * out for a look.
 */

import { CRITTERS, type Critter } from "../sections/critters";

export type Peek = {
  /** which letter, by its place in "JAYDEN CHEN" */
  index: number;
  critter: Critter;
  /**
   * `top`: it hides below row `edge` and behind its letter, and shows above;
   * its head's left edge is at column `at`. `side`: it hides left of column
   * `edge` and shows to the right; its head's top is at row `at`.
   */
  side: "top" | "side";
  at: number;
  edge: number;
  /** rows (or columns, from the side) of its head showing past `edge` at
   *  rest and when it's up */
  rest: number;
  up: number;
};

export type Sprite = { x: number; y: number; rows: readonly string[] };

/** `rest` and `up` count from `edge`, so each is the Experience creature's
 *  own (ears and eyes at rest; the whole head up) plus the band of letter
 *  it's hiding behind */
export const PEEKS: Peek[] = [
  // the bunny's ears up over the A's arch
  { index: 1, critter: CRITTERS.bunny, side: "top", at: 0, edge: 4, rest: 4 + 11, up: 4 + 14 },
  // the cat over the D's top
  { index: 3, critter: CRITTERS.cat, side: "top", at: 0, edge: 5, rest: 5 + 9, up: 5 + 12 },
  // the hamster over the C's top
  { index: 6, critter: CRITTERS.hamster, side: "top", at: -2, edge: 5, rest: 5 + 7, up: 5 + 10 },
  // the frog over the last N's two stems
  { index: 9, critter: CRITTERS.frog, side: "top", at: 0, edge: 4, rest: 4 + 4, up: 4 + 7 },
];

/** where the head's top-left sits, from the letter's top-left, with `shown`
 *  rows (or columns) of it past its edge */
export function headAt(p: Peek, shown: number): { x: number; y: number } {
  return p.side === "top"
    ? { x: p.at, y: p.edge - shown }
    : { x: p.edge - p.critter.head[0].length + shown, y: p.at };
}

/** the top row of `face` at column `x` (CAP if the column's empty) */
function topOf(face: readonly string[], x: number) {
  const y = face.findIndex((row) => (row[x] ?? ".") !== ".");
  return y < 0 ? face.length : y;
}

/**
 * Where a creature may show, as rectangles in its letter's pixels — for a
 * top peeker every column's stretch above both the letter's outline and
 * `edge` (from `reachUp` rows above the letter), for a side peeker
 * everything right of `edge`.
 */
export function shownArea(p: Peek, face: readonly string[], reachUp: number) {
  const w = face[0].length;
  const h = face.length;
  if (p.side === "side") return [{ x: p.edge, y: -reachUp, w: 40, h: h + reachUp * 2 }];
  const head = p.critter.head[0].length;
  const out: { x: number; y: number; w: number; h: number }[] = [];
  for (let x = Math.min(0, p.at) - 1; x < Math.max(w, p.at + head) + 1; x++) {
    const stop = Math.min(p.edge, x >= 0 && x < w ? topOf(face, x) : p.edge);
    if (stop > -reachUp) out.push({ x, y: -reachUp, w: 1, h: stop + reachUp });
  }
  return out;
}

/** the frog's near hand, hooked round the edge it's peeking past */
const SIDE_HAND = ["pp..", ".ppp", "pp..", ".ppp", "pp.."];

/**
 * Its paws when it's up. A top peeker's two paws are its own, each settled
 * onto the letter's outline where it lands (a curved top puts one lower than
 * the other), the top row a pixel above it. The frog hooks one hand round
 * the N's edge.
 */
export function pawsOf(p: Peek, face: readonly string[]): Sprite[] {
  if (p.side === "side") return [{ x: p.edge - 2, y: p.at + 6, rows: SIDE_HAND }];
  const rows = p.critter.paws;
  const w = rows[0].length;
  const halves = [
    [0, Math.floor(w / 2)],
    [Math.floor(w / 2), w],
  ];
  return halves.map(([a, b]) => {
    const part = rows.map((r) => r.slice(a, b));
    let land = Infinity;
    for (let c = a; c < b; c++) {
      if (rows.every((r) => r[c] === ".")) continue;
      land = Math.min(land, topOf(face, p.at + c));
    }
    return { x: p.at + a, y: land - 1, rows: part };
  });
}

export function peekFor(index: number) {
  return PEEKS.find((p) => p.index === index);
}

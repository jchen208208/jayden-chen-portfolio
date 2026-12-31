/**
 * The room's things as models (`cubes.ts`): what each piece of them (`pixel/solidArt`)
 * is, and how far out from the wall it goes. A cube's one of the desk's art pixels each
 * way, and so's everything here.
 */

import type { DESK_GREYS } from "../pixel/palette";

export type Ink = keyof typeof DESK_GREYS;

/** a side's ink at a cube of it: `i` of `w` from its back to its front, `j` of `h`
 *  down it */
export type Side = (i: number, j: number, w: number, h: number) => Ink;

type Piece = {
  of: string;
  /** the columns and rows of the piece's picture that are it: from, to. All of them,
   *  if it doesn't say */
  cols?: readonly [number, number];
  rows?: readonly [number, number];
  /** what's lit on the desk shows on it (`picture.ts`) */
  lit?: true;
  /** it goes round with the chair's top */
  swivels?: true;
};

/** a piece that's its picture all the way through */
export type Slab = Piece & {
  /** how far out its back and its front are */
  z: readonly [number, number];
  /** its sides: the one in the light, and the other */
  left?: Side;
  right?: Side;
  /** how much further in than its front some of its inks are, */
  sunk?: Partial<Record<Ink, number>>;
  /** and what's inside its frame: how wide that is, and how far in */
  inset?: readonly [frame: number, by: number];
  /** in the dark, behind something */
  dim?: true;
  /** what's on a screen is seen through it (`DeskScene`) */
  glass?: true;
  /** it goes toward you from the chair's post, and not across: or away, for -1 */
  out?: 1 | -1;
};

/** a round one: every row of it's a ring, as wide as its picture is there */
export type Round = Piece & {
  /** how far out its middle is */
  round: number;
  /** it's open at the top: how far down that there's something, and what */
  mouth?: { deep: number; floor: Ink };
};

/** a leaf: how far out its foot is, and how much further its tip */
export type Leaf = Piece & { leaf: readonly [foot: number, tip: number] };

export type Part = Slab | Round | Leaf;

export type Thing = {
  of: string;
  /** how far out it's the size it's drawn: all of it's there while the desk's flat */
  flat: number;
  /** what it stands on: the row its foot's drawn on is that one's */
  on?: { row: number; of: "floor" | "desk" | "printer" };
  /** how far across it goes from where it's drawn, so there's room for it */
  aside?: number;
  parts: readonly Part[];
};

/** a side in the light, with its rims, */
const panel: Side = (i, j, w, h) => (j === 0 || i === 0 ? "a" : j === h - 1 || i === w - 1 ? "b" : "c");
/** and one that isn't */
const shaded: Side = (i, j, w, h) => (j === 0 ? "b" : i === 0 || i === w - 1 || j === h - 1 ? "c" : "k");
export const SIDES = { left: panel, right: shaded };

/** the PC's: a panel let into it, and slots for the air */
const tower: Side = (i, j, w, h) => {
  const edge = panel(i, j, w, h);
  if (edge !== "c") return edge;
  const [x, y, bottom] = [i / w, j - 4, h - 8];
  if (x > 0.12 && x < 0.9 && (y === 0 || y === bottom - 1)) return y ? "a" : "b";
  return y > bottom - 14 && y < bottom - 3 && x > 0.2 && x < 0.62 && (y & 1) === 0 ? "k" : "c";
};
/** and the printer's foot's */
const base: Side = (i, j, w, h) => {
  const edge = panel(i, j, w, h);
  const x = i / w;
  return edge === "c" && x > 0.3 && x < 0.75 && j > 7 && j < 18 && (j & 1) === 0 ? "k" : edge;
};
const leg: Side = (i, _, w) => (i === 0 ? "a" : i === w - 1 ? "b" : "c");

/** the chair's post, which its top's turned about: its column, and how far out */
export const POST = { x: 200, z: 126 } as const;
/** how far out the middle of the plant's pot is, */
const POT = 98;
/** and the printer's back and front: it's beside the desk, a bit nearer than that */
const PRINTER = [16, 60] as const;

const FLOOR = { row: 165, of: "floor" } as const;
const DESK = { row: 99, of: "desk" } as const;

/** a thing's pieces are from the back, as they're painted */
export const THINGS: readonly Thing[] = [
  { of: "toolwall", flat: 4, parts: [
    { of: "all", z: [0, 4], sunk: { k: 2 } },
    { of: "shelf", z: [2, 9] },
    { of: "tools", z: [2, 4] },
  ] },
  { of: "bookshelf", flat: 11, parts: [{ of: "all", z: [0, 11], inset: [2, 2], sunk: { k: 8 } }] },
  { of: "lamp", flat: 9, on: DESK, parts: [
    { of: "base", round: 7 },
    { of: "post", rows: [0, 3], z: [6, 8] },
    { of: "post", rows: [3, 69], cols: [11, 15], round: 7 },
    { of: "elbow", round: 7 },
    { of: "bulb", round: 7, lit: true },
    { of: "head", round: 7 },
    { of: "joint", round: 7 },
  ] },
  { of: "screen1", flat: 20, on: DESK, parts: [{ of: "all", z: [15, 20], glass: true }, { of: "neck", z: [13, 18] }, { of: "foot", z: [8, 28] }] },
  { of: "screen2", flat: 17, on: DESK, parts: [{ of: "all", z: [14, 17], glass: true }, { of: "foot", z: [14, 40] }] },
  { of: "screen3", flat: 17, on: DESK, parts: [{ of: "all", z: [14, 17], glass: true }, { of: "foot", z: [14, 42] }] },
  { of: "screen4", flat: 20, on: DESK, parts: [{ of: "all", z: [15, 20], glass: true }, { of: "neck", z: [13, 18] }, { of: "foot", z: [8, 28] }] },
  { of: "speaker", flat: 24, on: DESK, parts: [{ of: "all", round: 24 }] },
  { of: "cactus", flat: 24, on: DESK, parts: [
    { of: "armLeft", cols: [3, 5], z: [23, 25] },
    { of: "armLeft", cols: [0, 3], round: 24 },
    { of: "armRight", cols: [0, 2], z: [23, 25] },
    { of: "armRight", cols: [2, 5], round: 24 },
    { of: "spines", z: [23, 24] },
    { of: "trunk", round: 24 },
    { of: "flower", round: 24 },
    { of: "pot", round: 24, mouth: { deep: 1, floor: "e" } },
  ] },
  { of: "bin", flat: 28, on: FLOOR, parts: [{ of: "all", round: 28, mouth: { deep: 12, floor: "k" } }] },
  { of: "pc", flat: 46, on: FLOOR, parts: [
    { of: "all", rows: [56, 58], z: [9, 12] },
    { of: "all", rows: [56, 58], z: [40, 43] },
    { of: "all", rows: [0, 56], z: [6, 46], left: tower, sunk: { k: 1 }, lit: true },
  ] },
  { of: "desk", flat: 48, on: FLOOR, parts: [
    { of: "leftFar", z: [8, 12], left: leg },
    { of: "rightFar", z: [8, 12], left: leg },
    { of: "left", z: [44, 48], left: leg },
    { of: "right", z: [44, 48], left: leg },
    { of: "top", z: [4, 50] },
  ] },
  { of: "soldering", flat: 44, on: { row: 99, of: "printer" }, aside: -4, parts: [{ of: "all", z: [34, 44] }] },
  { of: "printer", flat: PRINTER[1], on: FLOOR, aside: -4, parts: [
    { of: "cage", z: [PRINTER[0], PRINTER[0] + 1], dim: true },
    { of: "gantry", z: [PRINTER[0] + 18, PRINTER[0] + 20] },
    { of: "spool", z: [PRINTER[0] + 16, PRINTER[0] + 22] },
    { of: "base", rows: [26, 28], z: [PRINTER[0] + 3, PRINTER[0] + 6] },
    { of: "base", rows: [26, 28], z: [PRINTER[1] - 6, PRINTER[1] - 3] },
    { of: "base", rows: [0, 26], z: PRINTER, left: base, sunk: { k: 1 }, lit: true },
    { of: "bed", z: [PRINTER[0] + 5, PRINTER[1] - 5] },
    { of: "cage", z: [PRINTER[1] - 1, PRINTER[1]] },
    // (and its lid)
    { of: "cage", rows: [0, 2], z: PRINTER },
    { of: "handle", z: [PRINTER[1], PRINTER[1] + 2] },
  ] },
  { of: "plant", flat: POT, on: FLOOR, parts: [
    // (as many of them toward you and away as there are to either side)
    { of: "leaf0", leaf: [POT - 5, -15] },
    { of: "leaf1", leaf: [POT - 4, -14] },
    { of: "leaf2", leaf: [POT - 3, -6] },
    { of: "leaf3", leaf: [POT - 2, -5] },
    { of: "leaf4", leaf: [POT - 1, -8] },
    { of: "leaf5", leaf: [POT, -4] },
    { of: "leaf6", leaf: [POT, 3] },
    { of: "leaf7", leaf: [POT + 1, 6] },
    { of: "leaf8", leaf: [POT + 2, 7] },
    { of: "leaf9", leaf: [POT + 3, 9] },
    { of: "leaf10", leaf: [POT + 4, 14] },
    { of: "leaf11", leaf: [POT + 5, 15] },
    { of: "pot", round: POT, mouth: { deep: 3, floor: "e" } },
  ] },
  { of: "chair", flat: POST.z, on: FLOOR, parts: [
    { of: "legRight", z: [POST.z - 1, POST.z + 2], out: -1 },
    { of: "wheelFront", round: POST.z - 15 },
    { of: "postLeft", z: [POST.z - 5, POST.z - 1], swivels: true },
    { of: "postRight", z: [POST.z - 5, POST.z - 1], swivels: true },
    { of: "padLeft", z: [POST.z - 15, POST.z + 8], swivels: true },
    { of: "padRight", z: [POST.z - 15, POST.z + 8], swivels: true },
    { of: "seat", z: [POST.z - 19, POST.z + 9], swivels: true },
    { of: "back", z: [POST.z + 9, POST.z + 13], swivels: true },
    { of: "works", z: [POST.z - 6, POST.z + 6], swivels: true },
    { of: "post", round: POST.z },
    { of: "spine", z: [POST.z + 13, POST.z + 15], swivels: true },
    { of: "legLeft", z: [POST.z - 1, POST.z + 2] },
    { of: "legRight", z: [POST.z - 1, POST.z + 2] },
    { of: "legRight", z: [POST.z - 1, POST.z + 2], out: 1 },
    { of: "legFront", round: POST.z },
    { of: "hub", round: POST.z },
    { of: "wheelFront", round: POST.z + 15 },
    { of: "wheelLeft", round: POST.z },
    { of: "wheelRight", round: POST.z },
  ] },
];

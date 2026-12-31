/**
 * The room's things as solid ones (`solid.ts`): what each piece of them
 * (`pixel/solidArt`) is, how far out from the wall it goes, and what's on its
 * sides. In art pixels.
 */

/** a side's letter at a pixel: `i` of `w` from its back to its front, `j` of `h`
 *  down it. Nothing there if there isn't one */
export type Side = (i: number, j: number, w: number, h: number) => string | undefined;

/** a piece with a front and sides */
export type Slab = {
  of: string;
  /** the columns and rows of the piece's picture that are it: from, to. All of them,
   *  if it doesn't say */
  cols?: readonly [number, number];
  rows?: readonly [number, number];
  /** how far out its back and its front are */
  z: readonly [number, number];
  /** its sides: the one in the light, the other, and `false` for none */
  left?: Side | false;
  right?: Side | false;
  /** in the dark, behind something */
  dim?: true;
  /** there's a hole in it that what's on a screen is seen through (`DeskScene`) */
  glass?: true;
  /** only its outermost sides, and no front */
  sides?: true;
  /** it goes toward you from the chair's post, and not across: or away, for -1 */
  out?: 1 | -1;
  /** it's in pixels of its own (`gl.ts`), and so's what's after it: so that it stays
   *  as it's drawn, whatever else there is to it goes round it */
  apart?: true;
};

/** a round piece: the same from anywhere, but for what's marked on it */
export type Round = {
  of: string;
  cols?: readonly [number, number];
  rows?: readonly [number, number];
  /** how far out its middle is */
  round: number;
  /** the column that is, if it isn't the middle of its picture */
  x?: number;
  /** it's turned (`lathe.ts`), and doesn't just look the same from anywhere */
  turned?: {
    /** its shading goes round it as you do */
    sun?: true;
    mouth?: { from: "over" | "under"; rim: string; wall: string; deep: number; floor: string };
    /** how far round its ribs are, either way, in degrees: the first are the ones
     *  in its picture */
    ribs?: readonly number[];
  };
  /** a leaf: how much further out its foot is than the middle, and its tip than that */
  leaf?: readonly [foot: number, tip: number];
  apart?: true;
};

export type Thing = {
  of: string;
  /** how far out all of it is while it's still flat */
  flat: number;
  /** …and what it's standing on the floor by */
  stands?: number;
  /** it's on the desk, and none of it's behind the top of that */
  up?: true;
  parts: readonly (Slab | Round)[];
};

/** a side in the light, with its rims, */
const panel: Side = (i, j, w, h) => (j === 0 || i === 0 ? "a" : j === h - 1 || i === w - 1 ? "b" : "c");
/** and one that isn't */
const shaded: Side = (i, j, w, h) => (j === 0 ? "b" : i === 0 || i === w - 1 || j === h - 1 ? "c" : "k");
export const SIDES = { left: panel, right: shaded };

/** the PC's: a panel let into it, and slots for the air */
const tower: Side = (i, j, w, h) => {
  if (j >= h - 2) return (i > 2 && i < 5) || (i > w - 6 && i < w - 3) ? "b" : undefined;
  const edge = panel(i, j, w, h - 2);
  if (edge !== "c") return edge;
  const [x, y, bottom] = [i / w, j - 4, h - 8];
  if (x > 0.12 && x < 0.9 && (y === 0 || y === bottom - 1)) return y ? "a" : "b";
  return y > bottom - 14 && y < bottom - 3 && x > 0.2 && x < 0.62 && (y & 1) === 0 ? "k" : "c";
};
/** the printer's foot, */
const base: Side = (i, j, w, h) => {
  if (j >= h - 2) return (i > 2 && i < 5) || (i > w - 6 && i < w - 3) ? "b" : undefined;
  const edge = panel(i, j, w, h - 2);
  const x = i / w;
  return edge === "c" && x > 0.3 && x < 0.75 && j > 7 && j < 18 && (j & 1) === 0 ? "k" : edge;
};
/** and the rails of the open frame over it */
const cage: Side = (_, j, __, h) => (j === 0 ? "a" : j === 2 || j === h - 1 ? "b" : undefined);
const leg: Side = (i, _, w) => (i === 0 ? "a" : i === w - 1 ? "b" : "c");

/** the chair's post, which its top's turned about: its column, and how far out */
export const POST = { x: 200, z: 126 } as const;
/** how far out the middle of the plant's pot is */
const POT = 98;

/** from the furthest to the nearest while they're flat, and a thing's pieces from the
 *  back, as they're painted */
export const THINGS: readonly Thing[] = [
  { of: "toolwall", flat: 3, parts: [{ of: "all", z: [0, 3] }, { of: "shelf", z: [2, 13] }, { of: "tools", z: [3, 5] }] },
  { of: "bookshelf", flat: 11, parts: [{ of: "all", z: [0, 11] }] },
  { of: "lamp", flat: 12, up: true, parts: [
    { of: "base", round: 12 },
    { of: "post", rows: [0, 3], z: [11, 13] },
    { of: "post", rows: [3, 69], cols: [11, 15], round: 12 },
    { of: "elbow", round: 12 },
    { of: "bulb", round: 12, apart: true },
    { of: "head", round: 12, turned: { sun: true, mouth: { from: "under", rim: "b", wall: "k", deep: 7, floor: "k" } } },
    { of: "joint", round: 12 },
  ] },
  { of: "screen1", flat: 20, up: true, parts: [{ of: "all", z: [16, 20], glass: true }, { of: "neck", z: [14, 18] }, { of: "foot", z: [8, 28] }] },
  { of: "screen2", flat: 20.6, up: true, parts: [{ of: "all", z: [14, 17], glass: true }, { of: "foot", z: [14, 40] }] },
  { of: "screen3", flat: 21.2, up: true, parts: [{ of: "all", z: [14, 17], glass: true }, { of: "foot", z: [14, 42] }] },
  { of: "screen4", flat: 21.8, up: true, parts: [{ of: "all", z: [16, 20], glass: true }, { of: "neck", z: [14, 18] }, { of: "foot", z: [8, 28] }] },
  { of: "speaker", flat: 24, up: true, parts: [{ of: "all", round: 24, turned: {} }] },
  { of: "cactus", flat: 24, up: true, parts: [
    { of: "armLeft", cols: [3, 5], z: [23, 25] },
    { of: "armLeft", cols: [0, 3], round: 24 },
    { of: "armRight", cols: [0, 2], z: [23, 25] },
    { of: "armRight", cols: [2, 5], round: 24 },
    { of: "trunk", round: 24, apart: true },
    { of: "spines", z: [24, 24], left: false, right: false },
    { of: "flower", round: 24 },
    { of: "pot", round: 24 },
  ] },
  { of: "bin", flat: 28, stands: 28, parts: [
    { of: "all", round: 28, turned: { sun: true, mouth: { from: "over", rim: "a", wall: "k", deep: 10, floor: "k" }, ribs: [47, 78, 108, 138, 168] } },
  ] },
  { of: "pc", flat: 46, stands: 46, parts: [{ of: "all", z: [6, 46], left: tower }] },
  { of: "desk", flat: 48, parts: [
    { of: "leftFar", z: [8, 12], left: leg },
    { of: "left", z: [44, 48], left: leg, apart: true },
    { of: "rightFar", z: [8, 12], left: leg, apart: true },
    { of: "right", z: [44, 48], left: leg, apart: true },
    { of: "top", z: [4, 50], apart: true },
  ] },
  { of: "soldering", flat: 64, stands: 84, parts: [{ of: "all", z: [58, 64] }] },
  { of: "printer", flat: 82, stands: 84, parts: [
    { of: "cage", z: [36, 37], dim: true },
    { of: "gantry", z: [55, 56] },
    { of: "spool", z: [58, 62] },
    { of: "base", z: [36, 84], left: base },
    { of: "bed", z: [42, 78] },
    { of: "cage", z: [37, 83], left: cage, right: cage, sides: true },
    { of: "cage", z: [83, 84] },
    { of: "handle", z: [84, 86] },
  ] },
  { of: "plant", flat: POT, stands: POT, parts: [
    // (as many of them toward you and away as there are to either side)
    { of: "leaf0", round: POT, x: 355, leaf: [-5, -15] },
    { of: "leaf1", round: POT, x: 355, leaf: [-4, -14] },
    { of: "leaf2", round: POT, x: 355, leaf: [-3, -6] },
    { of: "leaf3", round: POT, x: 355, leaf: [-2, -5] },
    { of: "leaf4", round: POT, x: 355, leaf: [-1, -8] },
    { of: "leaf5", round: POT, x: 355, leaf: [0, -4] },
    { of: "leaf6", round: POT, x: 355, leaf: [0, 3] },
    { of: "leaf7", round: POT, x: 355, leaf: [1, 6] },
    { of: "leaf8", round: POT, x: 355, leaf: [2, 7] },
    { of: "leaf9", round: POT, x: 355, leaf: [3, 9] },
    { of: "leaf10", round: POT, x: 355, leaf: [4, 14] },
    { of: "leaf11", round: POT, x: 355, leaf: [5, 15] },
    { of: "pot", round: POT, apart: true, turned: { sun: true, mouth: { from: "over", rim: "a", wall: "k", deep: 2.5, floor: "e" } } },
  ] },
  { of: "chair", flat: POST.z, stands: POST.z, parts: [
    { of: "legRight", z: [POST.z - 1.5, POST.z + 1.5], out: -1 },
    { of: "legRight", z: [POST.z - 1.5, POST.z + 1.5], out: 1 },
    { of: "wheelFront", round: POST.z - 15, x: POST.x },
    { of: "postLeft", z: [POST.z - 3, POST.z + 1] },
    { of: "postRight", z: [POST.z - 3, POST.z + 1] },
    { of: "padLeft", z: [POST.z - 15, POST.z + 8] },
    { of: "padRight", z: [POST.z - 15, POST.z + 8] },
    { of: "seat", z: [POST.z - 19, POST.z + 9] },
    { of: "back", z: [POST.z + 10, POST.z + 14] },
    { of: "works", z: [POST.z - 6, POST.z + 5] },
    { of: "post", round: POST.z },
    { of: "spine", z: [POST.z + 14, POST.z + 16] },
    { of: "legLeft", z: [POST.z - 1.5, POST.z + 1.5] },
    { of: "legRight", z: [POST.z - 1.5, POST.z + 1.5] },
    { of: "legFront", round: POST.z },
    { of: "hub", round: POST.z },
    { of: "wheelFront", round: POST.z + 15, x: POST.x },
    { of: "wheelLeft", round: POST.z },
    { of: "wheelRight", round: POST.z },
  ] },
];
/** what of the chair turns when it's swivelled */
export const SWIVELS = ["postLeft", "postRight", "padLeft", "padRight", "seat", "back", "works", "spine"] as const;

import type { CHAIR_PIECES } from "../../pixel/chairArt";
import type { DESK_GREYS } from "../../pixel/palette";

/**
 * The chair as a model (`cubes.ts`): how far toward you or away each piece of it goes
 * (`pixel/chairArt`), from the middle of its post. A cube's one of the desk's art
 * pixels each way, and so's everything here.
 */

type Piece = {
  of: keyof typeof CHAIR_PIECES;
  /** it goes round with the chair's top */
  swivels?: true;
};
/** a piece that's its picture all the way through */
export type Slab = Piece & {
  /** where its back and its front are */
  z: readonly [number, number];
  /** it goes toward you from the post, and not across: or away, for -1 */
  out?: 1 | -1;
};
/** a round one: every row of it's a ring, as wide as its picture is there */
export type Round = Piece & {
  /** where its middle is */
  round: number;
};
export type Part = Slab | Round;

/** the post's column, and how far off it is at the top of the page */
export const POST = 200;
export const AWAY = 620;

/** from the back, as they're painted */
export const PARTS: readonly Part[] = [
  { of: "legRight", z: [-1, 2], out: -1 },
  { of: "wheelFront", round: -15 },
  { of: "postLeft", z: [-5, -1], swivels: true },
  { of: "postRight", z: [-5, -1], swivels: true },
  { of: "padLeft", z: [-15, 8], swivels: true },
  { of: "padRight", z: [-15, 8], swivels: true },
  { of: "seat", z: [-19, 9], swivels: true },
  { of: "back", z: [9, 13], swivels: true },
  { of: "works", z: [-6, 6], swivels: true },
  { of: "post", round: 0 },
  { of: "spine", z: [13, 15], swivels: true },
  { of: "legLeft", z: [-1, 2] },
  { of: "legRight", z: [-1, 2] },
  { of: "legRight", z: [-1, 2], out: 1 },
  { of: "legFront", round: 0 },
  { of: "hub", round: 0 },
  { of: "wheelFront", round: 15 },
  { of: "wheelLeft", round: 0 },
  { of: "wheelRight", round: 0 },
];

type Ink = keyof typeof DESK_GREYS;
/** the ink of a piece's side at a cube of it, `i` of `w` from its back to its front and
 *  `j` of `h` down it: the side in the light, with its rims, */
export const lightSide = (i: number, j: number, w: number, h: number): Ink => (j === 0 || i === 0 ? "a" : j === h - 1 || i === w - 1 ? "b" : "c");
/** and the other */
export const darkSide = (i: number, j: number, w: number, h: number): Ink => (j === 0 ? "b" : i === 0 || i === w - 1 || j === h - 1 ? "c" : "k");

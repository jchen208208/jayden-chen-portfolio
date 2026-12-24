/**
 * Lights out's lamp: the desk's (`scripts/desk-pixels.mjs`), as a floor lamp
 * tall enough to stand under. The same post and foot, its shade a bigger one
 * hanging straight, and the same chain of beads with a lit end.
 */

import { Grid } from "@/components/desk/pixel/grid";
import { CORNER_W, STAND } from "./Corner";

/** from the floor to its top */
export const LAMP_H = 112;
const POST = 91;
/** the shade: its middle, its top and rim, and half its width at the rim */
const SHADE = { x: STAND, top: 8, rim: 26, half: 19 } as const;
/** the chain, and the row its lit end is at: over everybody's head */
export const CHAIN = { x: SHADE.x + 9, top: SHADE.rim + 1, end: 39 } as const;
/** the light it throws, from its rim down to the floor: half its width there */
export const BEAM = { top: SHADE.rim + 2, half: SHADE.half - 1, foot: 36 } as const;

const half = (y: number) => 5 + (SHADE.half - 5) * Math.sqrt(1 - (1 - (y - SHADE.top) / (SHADE.rim - SHADE.top)) ** 2);

export const LAMP = new Grid(CORNER_W, LAMP_H)
  // the arm, from the post's cap out to the shade
  .rect(SHADE.x, 2, POST - SHADE.x, 1, "a")
  .rect(SHADE.x, 3, POST - SHADE.x, 1, "e")
  .rect(SHADE.x, 4, POST - SHADE.x, 1, "b")
  .box(SHADE.x - 2, 1, 5, 7, "e")
  // the post, with a collar halfway up
  .rect(POST, 0, 1, LAMP_H - 3, "a")
  .rect(POST + 1, 0, 2, LAMP_H - 3, "e")
  .rect(POST + 3, 0, 1, LAMP_H - 3, "b")
  .rect(POST, 0, 4, 1, "a")
  .box(POST - 1, 58, 6, 4, "e")
  // its foot
  .box(POST - 9, LAMP_H - 4, 22, 4, "e", { cut: 1 })
  // the shade
  .shape((x, y) => y >= SHADE.top && y <= SHADE.rim && Math.abs(x - SHADE.x) <= half(y), "e")
  .rect(SHADE.x - SHADE.half, SHADE.rim, SHADE.half * 2 + 1, 1, "b")
  .put(SHADE.x - 11, SHADE.top + 5, ["..mm", ".mm.", "mm..", "m..."])
  .rows();

const bulb = (hot: string, mid: string, low: string) => ({
  x: SHADE.x - 5,
  y: SHADE.rim + 1,
  rows: [`${mid.repeat(3)}${hot.repeat(5)}${mid.repeat(3)}`, `.${mid.repeat(2)}${hot.repeat(5)}${mid.repeat(2)}.`, `..${low.repeat(7)}..`],
});
export const BULB = { on: bulb("n", "v", "x"), off: bulb("c", "c", "b") } as const;

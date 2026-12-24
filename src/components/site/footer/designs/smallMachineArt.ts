/**
 * Random pick's capsule machine: a small one, standing on the line over the
 * footer's words, in the desk's greys.
 */

import { Grid } from "@/components/desk/pixel/grid";

export const SMALL_W = 60;
export const SMALL_H = 84;
/** a capsule, `R` across from its middle */
export const R = 5;
const MID = 29;
/** the glass: its middle and radius */
export const GLASS = { x: MID, y: 31, r: 22 } as const;
export const DIAL = { x: MID + 9, y: 66, r: 7 } as const;
/** the hatch they come out of, at its foot */
const HATCH = { x: 7, y: 64, w: 15, h: 16 } as const;
/** …and where a capsule sits in it, from the machine's left */
export const OUT = HATCH.x + 7;

const inBall = (x: number, y: number) => (x - R) ** 2 + (y - R) ** 2 <= R * R + 1;
/** a coloured half and a clear one */
const capsule = (hi: string, mid: string, lo: string) =>
  new Grid(R * 2 + 1, R * 2 + 1)
    .shape(inBall, "c", "a", "b")
    .shape((x, y) => y < R && inBall(x, y), mid, hi, lo)
    .rect(0, R, R * 2 + 1, 1, "k")
    .put(2, 2, ["n"])
    .rows();
export const BALLS = [capsule("v", "x", "y"), capsule("w", "y", "z"), capsule("n", "v", "x"), capsule("x", "z", "q")];

const inGlass = (r: number) => (x: number, y: number) => (x - GLASS.x) ** 2 + (y - GLASS.y) ** 2 <= r * r;

/** behind the capsules: the inside of the glass, and of the hatch */
export const BEHIND = new Grid(SMALL_W, SMALL_H).shape(inGlass(GLASS.r - 1), "k", "k", "k").rect(HATCH.x, HATCH.y, HATCH.w, HATCH.h, "k").rows();

const front = () => {
  const g = new Grid(SMALL_W, SMALL_H);
  // the glass's edge, and its shine
  g.shape(inGlass(GLASS.r), "e").clear(inGlass(GLASS.r - 1.6));
  for (let a = 2.8; a < 3.6; a += 0.03) g.rect(Math.round(GLASS.x + Math.cos(a) * 18), Math.round(GLASS.y + Math.sin(a) * 18), 1, 1, "m");
  for (let a = 3.8; a < 4.2; a += 0.03) g.rect(Math.round(GLASS.x + Math.cos(a) * 18), Math.round(GLASS.y + Math.sin(a) * 18), 2, 1, "a");
  // the lid
  g.box(MID - 3, 0, 7, 5, "e", { cut: 1 }).rect(MID - 1, 5, 3, 1, "b");
  g.shape((x, y) => y >= 6 && y <= 13 && ((x - MID) / 18) ** 2 + ((y - 14) / 8.4) ** 2 <= 1, "e");
  g.box(MID - 20, 13, 41, 4, "e", { cut: 1 });
  // the collar the glass sits in, and the body
  g.box(MID - 20, 50, 41, 6, "e", { cut: 1 }).rect(MID - 17, 52, 35, 2, "k");
  g.box(MID - 25, 55, 51, 27, "e", { cut: 1 });
  g.box(MID - 27, 80, 55, 4, "e", { cut: 1 });
  // the hatch: a frame round the hole
  g.box(HATCH.x - 2, HATCH.y - 3, HATCH.w + 4, HATCH.h + 3, "c", { cut: 1 });
  g.clear((x, y) => x >= HATCH.x && x < HATCH.x + HATCH.w && y >= HATCH.y && y < HATCH.y + HATCH.h);
  // the plate the dial's on, and the slot over it
  g.disc(DIAL.x, DIAL.y, DIAL.r + 2, "c", "b", "a");
  g.box(DIAL.x + 11, 60, 5, 9, "c").rect(DIAL.x + 13, 62, 1, 5, "k");
  return g.rows();
};
export const FRONT = front();

const dial = (grip: (x: number, y: number) => boolean) => {
  const { r } = DIAL;
  const g = new Grid(r * 2 + 1, r * 2 + 1).disc(r, r, r, "y", "x", "z");
  return g.shape((x, y) => (x - r) ** 2 + (y - r) ** 2 <= (r - 1) ** 2 && grip(x - r, y - r), "a", "n", "m").rows();
};
export const DIALS = [
  dial((x) => Math.abs(x) <= 1),
  dial((x, y) => Math.abs(x + y) <= 1.6),
  dial((_, y) => Math.abs(y) <= 1),
  dial((x, y) => Math.abs(x - y) <= 1.6),
];

/** where they lie in the glass, from its middle, the bottom ones first */
export const LIE = [[-9, 14], [0, 16], [9, 14], [-14, 5], [-5, 6], [5, 6], [14, 5], [-10, -4], [0, -4], [9, -4]] as const;

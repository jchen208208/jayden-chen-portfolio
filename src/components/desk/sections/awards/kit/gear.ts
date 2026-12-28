/**
 * The tennis gear in the trophy case: a can of balls. Drawn as the awards are
 * (`awardArt.ts`), in the desk's greys, with only the balls in the light. What it
 * does when it's hovered is in `moves.ts`, and what it takes here is how far into
 * that it is. No React in here, so Node can draw it out.
 */

import { Grid } from "../../../pixel/grid";
import { box, oval } from "../../awardShapes";
import { ball } from "../../tennisArt";

/** a ball in the light, brighter than an award's is */
const LIT_BALL: Record<string, string> = { A: "n", M: "x", C: "y", B: "y" };
function litBall(g: Grid, cx: number, cy: number, r: number, spin = 0) {
  const own = new Grid(g.w, g.h, g.top, g.side);
  ball(own, cx, cy, r, spin);
  return g.put(-g.side, -g.top, own.rows().map((row) => [...row].map((l) => LIT_BALL[l] ?? l).join("")));
}

/** a can of balls with its lid off, and the top one `up` out of it */
export function ballCan(up = 0, g = new Grid(19, 48)) {
  g.over(box(1, 2, 17, 46), "k", "a", "b");
  // (the back of its mouth's behind that)
  if (up) g.over(oval(9.5, 2.5, 9.5, 2.6), "k", "c", "c");
  litBall(g, 9.5, 12 - up, 7, 0.4 + up * 0.1);
  litBall(g, 9.5, 26, 7, 2);
  // the label round it
  g.over(box(1, 33, 17, 13), "e").rect(4, 36, 11, 2, "m").rect(4, 40, 8, 1, "b").rect(4, 42, 10, 1, "b");
  g.over(box(0, 45, 19, 3), "c");
  // its mouth, open
  if (!up) g.over(oval(9.5, 2.5, 9.5, 2.6), "c").shape(oval(9.5, 2.5, 7.6, 1.5), "k", "k", "k");
  else if (up > 9) g.rect(1, 3, 17, 1, "a").rect(2, 4, 15, 1, "b");
  // the light down its side
  return g.rect(3, 6, 1, 26, "a");
}

/** all of it, as it is at rest */
export const GEAR = { ballCan: ballCan() };
export type GearId = keyof typeof GEAR;

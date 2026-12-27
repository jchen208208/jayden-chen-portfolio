import { Grid } from "../../../pixel/grid";
import { toPaths } from "../../pixelArt";
import { box } from "../../awardShapes";
import { DESK_GREYS } from "../../../pixel/palette";
import { WALL_FILL } from "../ink";

/**
 * An open planner: the rings its pages are bound by, and the pencil what's in
 * it is drawn with. (Its pages are CSS's: they're as
 * big as the window.) No React in here, so Node can draw it out.
 */

/** pencil: only what's an edge, and the balls in highlighter */
export const PENCIL: Record<string, string> = {
  a: WALL_FILL.a,
  m: WALL_FILL.m,
  b: WALL_FILL.m,
  d: WALL_FILL.b,
  n: WALL_FILL.n,
  v: WALL_FILL.v,
  x: WALL_FILL.x,
  y: WALL_FILL.y,
};

/** one ring, from a hole in the left page to one in the right, and the room to
 *  the next */
export const RING = { w: 26, h: 16 };
function ring() {
  const g = new Grid(RING.w, RING.h);
  for (const x of [1, RING.w - 6]) g.rect(x, 5, 5, 6, "k");
  return g.over((i, j) => box(3, 5, RING.w - 6, 5)(i, j) && !((i === 3 || i === RING.w - 4) && (j === 5 || j === 9)), "b", "a", "c").rect(6, 6, RING.w - 14, 1, "m");
}

/** it as a picture for CSS to repeat (greys only: it can't follow the theme) */
export const RINGS = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${RING.w * 3}" height="${RING.h * 3}" viewBox="0 0 ${RING.w} ${RING.h}" shape-rendering="crispEdges">${toPaths(ring().rows(), DESK_GREYS)
    .map(({ letter, d }) => `<path d="${d}" fill="${DESK_GREYS[letter as keyof typeof DESK_GREYS]}"/>`)
    .join("")}</svg>`,
)}")`;

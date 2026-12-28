import { Grid } from "../../../pixel/grid";
import { box, type Inside } from "../../awardShapes";

/**
 * What's on the front of the trophy case: the plate its title's on, and its
 * doors' handles and the light on their glass. (Its frame's straight edges are
 * CSS's: it's as big as the window.) No React in here, so Node can draw it.
 */

/** a screwed-on plate, for the title to go on */
export function plate(w: number, h: number) {
  const g = new Grid(w, h);
  const corner: Inside = (i, j) => Math.min(i, w - 1 - i) + Math.min(j, h - 1 - j) < 3;
  g.over((i, j) => !corner(i, j), "k", "b", "c");
  for (const x of [5, w - 7]) g.rect(x, Math.floor(h / 2) - 1, 2, 2, "m").set(x, Math.floor(h / 2) - 1, "a");
  return g;
}

/** a door's handle: a bar on two feet */
export function handle() {
  const g = new Grid(5, 26);
  g.over(box(1, 2, 3, 3), "c").over(box(1, 21, 3, 3), "c");
  return g.over(box(0, 0, 5, 26), "c", "a", "b").rect(1, 2, 1, 21, "m");
}

/** light across a pane: two slanted bands of it */
export function gleam() {
  const [w, h] = [260, 440];
  const g = new Grid(w, h);
  const band = (from: number, wide: number): Inside => (i, j) => {
    const at = i + Math.floor(j / 2) - from;
    return at >= 0 && at < wide;
  };
  return g.shape(band(210, 26), "a", "a", "a").shape(band(244, 8), "a", "a", "a");
}

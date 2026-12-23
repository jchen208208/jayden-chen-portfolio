/**
 * An instant camera, leaning to its left, and the edges of the prints in a
 * pile. They're turned as they're drawn, not after, so every pixel's still
 * on the grid. In the desk's letters (`desk/pixel/palette`).
 */

import { DESK_FILL } from "@/components/desk/pixel/palette";
import { toPaths, type Stroke } from "@/components/desk/sections/pixelArt";
import { Grid } from "../../footer/cast/grid";

type Inside = (u: number, v: number) => boolean;

const box =
  (x: number, y: number, w: number, h: number, r = 0): Inside =>
  (u, v) => {
    const dx = Math.max(x + r - u, u - (x + w - r), 0);
    const dy = Math.max(y + r - v, v - (y + h - r), 0);
    return r ? dx * dx + dy * dy <= r * r : dx + dy === 0;
  };
const disc =
  (x: number, y: number, r: number): Inside =>
  (u, v) =>
    (u - x) ** 2 + (v - y) ** 2 <= r * r;

/** something `w` × `h` turned `deg` clockwise about the middle of a grid:
 *  `part` draws a shape given in its own, unturned, pixels */
function turned(grid: Grid, w: number, h: number, deg: number) {
  const [sin, cos] = [Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180)];
  const [cx, cy] = [grid.w / 2, grid.h / 2];
  return {
    /** filled, with a lit rim along its top and left, and a dimmer one along
     *  the rest; no rims, no edge */
    part(inside: Inside, fill: string, lit = fill, dim = lit) {
      const at = (x: number, y: number) => {
        const [dx, dy] = [x + 0.5 - cx, y + 0.5 - cy];
        return [dx * cos + dy * sin + w / 2, dy * cos - dx * sin + h / 2] as const;
      };
      const on = (x: number, y: number) => inside(...at(x, y));
      for (let y = 0; y < grid.h; y++)
        for (let x = 0; x < grid.w; x++) {
          if (!on(x, y)) continue;
          const [u, v] = at(x, y);
          const edge = !on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1);
          grid.set(x, y, !edge ? fill : !inside(u - 1, v) || !inside(u, v - 1) ? lit : dim);
        }
      return this;
    },
    /** where one of its pixels is on the grid */
    spot(u: number, v: number) {
      const [dx, dy] = [u - w / 2, v - h / 2];
      return { x: cx + dx * cos - dy * sin, y: cy + dx * sin + dy * cos };
    },
  };
}

const paths = (g: Grid): Stroke[] => toPaths(g.rows(), DESK_FILL);

/* ── the camera ────────────────────────────────────────────────────────────── */

/** how far it leans, degrees clockwise, and its size stood straight */
export const LEAN = -12;
const [W, H] = [68, 58];
const FLASH = box(9, 7, 14, 8, 1);
const SHUTTER = [11.5, 27] as const;

const body = new Grid(80, 73);
const camera = turned(body, W, H, LEAN);
camera
  .part(box(5, 1, 58, 44, 6), "e", "a", "b")
  .part(box(0, 38, W, 19, 4), "e", "a", "b")
  .part(box(8, 47, 52, 4), "k", "k", "b");
// down from the lens to where the prints come out
["v", "x", "y", "z", "b"].forEach((l, i) => camera.part(box(26.5 + i * 3, 30, 3, 17), l));
camera
  .part(disc(34, 21, 14.5), "c", "a", "b")
  .part(disc(34, 21, 11), "k", "d", "b")
  .part(disc(34, 21, 7.5), "e", "k", "d")
  .part(disc(34, 21, 4), "k")
  .part(box(29, 15, 3, 3), "v")
  .part(box(37, 24, 2, 2), "z")
  .part(FLASH, "m", "a", "b")
  .part(box(11, 9, 10, 1.2), "a")
  .part(box(11, 12, 10, 1.2), "a")
  .part(box(47, 7, 12, 8, 1), "k", "b", "a")
  .part(box(49, 9, 4, 1.2), "m")
  .part(disc(...SHUTTER, 5.5), "k", "k", "b")
  .part(disc(...SHUTTER, 4), "x", "v", "y");

/** over it while it's pointed at, and as it goes off: the flash lit and the
 *  button down */
const going = new Grid(body.w, body.h);
turned(going, W, H, LEAN).part(FLASH, "n", "v", "v").part(disc(...SHUTTER, 4), "y", "z", "x");

export const CAMERA = { w: body.w, h: body.h, paths: paths(body), on: paths(going), slot: camera.spot(34, 49) };

/* ── the pile ──────────────────────────────────────────────────────────────── */

/** a print, and how far round it the pile's drawn */
export const PRINT = { w: 46, h: 62 } as const;
export const ROUND = 10;

/** the prints under the top one, by how many there are to show: a little
 *  darker the further down they are */
const UNDER = [
  { deg: -8, x: -2, y: 1, fill: "m", lit: "a" },
  { deg: 9, x: 2, y: 0, fill: "b", lit: "m" },
  { deg: -16, x: 0, y: 1, fill: "b", lit: "m" },
] as const;
export const PILES = Array.from({ length: UNDER.length + 1 }, (_, n) => {
  const g = new Grid(PRINT.w + ROUND * 2, PRINT.h + ROUND * 2);
  UNDER.slice(0, n)
    .reverse()
    .forEach(({ deg, x, y, fill, lit }) => turned(g, PRINT.w, PRINT.h, deg).part(box(x, y, PRINT.w, PRINT.h), fill, lit, "k"));
  return paths(g);
});

/**
 * How the collage's things are drawn, and the one there always is: an instant
 * camera, leaning to its left. What's turned is turned as it's drawn, not
 * after, so every pixel's still on the grid. In the desk's letters
 * (`desk/pixel/palette`).
 */

import { DESK_FILL } from "@/components/desk/pixel/palette";
import { toPaths, type Stroke } from "@/components/desk/sections/pixelArt";
import { Grid } from "../footer/cast/grid";

/** screen px per art pixel: the footer's machine, just under it, is drawn at
 *  this too (`footer/capsule/MachineCanvas`) */
export const PX = 2;

/** something drawn, in art pixels */
export type Drawn = { w: number; h: number; paths: Stroke[] };

type Inside = (u: number, v: number) => boolean;

export const box =
  (x: number, y: number, w: number, h: number, r = 0): Inside =>
  (u, v) => {
    const dx = Math.max(x + r - u, u - (x + w - r), 0);
    const dy = Math.max(y + r - v, v - (y + h - r), 0);
    return r ? dx * dx + dy * dy <= r * r : dx + dy === 0;
  };
export const disc =
  (x: number, y: number, r: number): Inside =>
  (u, v) =>
    (u - x) ** 2 + (v - y) ** 2 <= r * r;

/** from one point to another, as thick (either side) as `r`, going to `s` */
export const bar =
  (x1: number, y1: number, x2: number, y2: number, r: number, s = r): Inside =>
  (u, v) => {
    const [dx, dy] = [x2 - x1, y2 - y1];
    const t = Math.max(0, Math.min(1, ((u - x1) * dx + (v - y1) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(u - x1 - t * dx, v - y1 - t * dy) <= r + (s - r) * t;
  };

/** something `w` × `h` turned `deg` clockwise about the middle of a grid:
 *  `part` draws a shape given in its own, unturned, pixels */
export function turned(grid: Grid, w: number, h: number, deg: number) {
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

export const paths = (g: Grid): Stroke[] => toPaths(g.rows(), DESK_FILL);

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

/** a band `wide` across, along a curve through `points`, in the letters given:
 *  its fill, and its lit and dim edges */
export function band(grid: Grid, points: readonly (readonly [number, number])[], wide: number, [fill, lit, dim]: string) {
  const at = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))];
  const line: [number, number][] = [];
  for (let i = 0; i < points.length - 1; i++)
    for (let t = 0; t < 1; t += 0.02) {
      const [p, q, r, s] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      const on = (k: 0 | 1) =>
        0.5 * (2 * q[k] + (r[k] - p[k]) * t + (2 * p[k] - 5 * q[k] + 4 * r[k] - s[k]) * t * t + (3 * q[k] - p[k] - 3 * r[k] + s[k]) * t ** 3);
      line.push([on(0), on(1)]);
    }
  const r = wide / 2;
  const covered = new Set<number>();
  for (const [u, v] of line)
    for (let y = Math.floor(v - r); y <= v + r; y++)
      for (let x = Math.floor(u - r); x <= u + r; x++) if (Math.hypot(x + 0.5 - u, y + 0.5 - v) <= r) covered.add(y * grid.w + x);
  grid.shape((x, y) => covered.has(y * grid.w + x), fill, lit, dim);
}

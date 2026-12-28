/**
 * What the awards on About's shelves are drawn out of (`awardArt.ts`,
 * `tennisArt.ts`): which pixels are in a shape, for `Grid` to fill and light.
 */

export type Inside = (x: number, y: number) => boolean;

export const box =
  (x: number, y: number, w: number, h: number): Inside =>
  (i, j) =>
    i >= x && i < x + w && j >= y && j < y + h;

/** round (`cx`, `cy`), measured to the middle of each pixel */
export const oval =
  (cx: number, cy: number, rx: number, ry = rx): Inside =>
  (i, j) =>
    ((i + 0.5 - cx) / rx) ** 2 + ((j + 0.5 - cy) / ry) ** 2 <= 1;

/** something turned on a lathe: how far it reaches either side of `cx`, row by
 *  row from `y` */
export const turned =
  (cx: number, y: number, h: number, half: (row: number) => number): Inside =>
  (i, j) =>
    j >= y && j < y + h && Math.abs(i + 0.5 - cx) < half(j - y);

export const without =
  (a: Inside, b: Inside): Inside =>
  (i, j) =>
    a(i, j) && !b(i, j);

/** polished metal round `cx`, `half` wide either side: a bright streak in a
 *  pale band on the side toward the light, the far side in shadow */
export const metal = (cx: number, half: (y: number) => number) => (x: number, y: number) => {
  const t = (x + 0.5 - cx) / half(y);
  return t < -0.72 ? "c" : t < -0.42 ? "m" : t < 0.08 ? "c" : t > 0.62 ? "k" : "e";
};

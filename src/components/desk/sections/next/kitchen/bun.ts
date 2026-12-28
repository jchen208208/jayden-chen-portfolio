import { Easel } from "../easel";

/** A pineapple bun: a ball of dough that rises, and as it browns its crust
 *  cracks into the lattice it's named for. */

const RAW = ["c", "b", "m", "a"];
const BAKED = ["z", "y", "x", "v"];

/** how far through a row of anything crossing it a line is, 0 on it to 0.5 */
const off = (n: number) => Math.abs(n - Math.round(n));

/** `r` across from its middle at `cx`, sat on `foot`. `risen` and `brown`: 0 to 1 */
export function bun(easel: Easel, cx: number, foot: number, r: number, risen: number, brown: number) {
  const wide = r * (0.86 + 0.14 * risen);
  const tall = r * (0.5 + 0.56 * risen);
  easel.shape(cx - wide - 1, foot - tall - 1, wide * 2 + 3, tall + 2, (i, j) => {
    const u = (i + 0.5 - cx) / wide;
    const v = (foot - j - 0.5) / tall;
    if (v < 0) return;
    // (a dome that's a bit fuller than round, and tucked in at its foot)
    const edge = v < 0.16 ? 0.9 + v * 0.6 : Math.sqrt(Math.max(0, 1 - ((v - 0.16) / 0.84) ** 2.3));
    if (Math.abs(u) > edge) return;
    const deep = Math.sqrt(Math.max(0, 1 - u * u - (v * 0.9) ** 2));
    // lit from the upper left
    let light = 0.34 + 0.5 * v - 0.3 * u + 0.12 * deep;
    // its crust: over all but its foot, in a lattice that goes round it
    const rim = 0.2 + 0.05 * Math.sin(u * 9 + cx);
    if (v > rim) {
      const [across, up] = [Math.asin(Math.max(-1, Math.min(1, u / Math.max(edge, 0.05)))) * 1.75, v * 2.9 + deep * 0.5];
      const crack = Math.min(off(across + up), off(across - up)) / (1 + 0.3 * Math.sin(i * 1.7 + j));
      if (crack < 0.045 + 0.075 * risen * (0.4 + brown * 0.6)) light -= 0.42;
    } else if (v > rim - 1.6 / tall) light -= 0.3;
    else light += 0.1;
    const shades = Easel.dots(i, j, brown * (1.25 - 0.35 * (1 - v))) ? BAKED : RAW;
    const step = Math.max(0, Math.min(3, light * 3.6));
    return shades[Math.min(3, Math.floor(step) + (Easel.dots(i + 1, j + 2, step % 1) ? 1 : 0))];
  });
}

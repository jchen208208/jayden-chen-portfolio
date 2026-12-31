/**
 * Where you're standing in the desk's room, once it's a solid one (`solid.ts`).
 * Everything there is in it gets its place on the page from here, drawn or real,
 * so nothing can move against anything else.
 *
 * The room's in the art pixels it's drawn in: across it, down it, and out from the
 * desk's wall. Your eye's always level with the same row of it.
 */

/** the row that's level with your eye, */
export const EYE = 85;
/** the column you're in front of at the top of the page, */
export const MIDDLE = 200;
/** and how far you are then from what's the size it's drawn at: the front of the
 *  desk, `FRONT` out from the wall */
export const AWAY = 620;
export const FRONT = 50;

export type Eye = {
  /** where you are: across, and out from the wall */
  x: number;
  z: number;
  /** which way you're facing: 0's square on to the desk's wall, and a quarter turn
   *  the wall on its right */
  yaw: number;
  /** px of the frame that what's right in front of you, level with your eye, is at */
  at: { x: number; y: number };
  /** px an art pixel would be if it were one of them away */
  lens: number;
};

export type Spot = readonly [across: number, down: number, out: number];

/** how much smaller something `z` out from the wall is than it's drawn, so that
 *  from the top of the page it looks just as it is */
export const small = (z: number) => 1 - (z - FRONT) / AWAY;
/** where in the room a thing drawn at `x` or `y` is, if it's `z` out */
export const across = (x: number, z: number) => MIDDLE + (x - MIDDLE) * small(z);
export const down = (y: number, z: number) => EYE + (y - EYE) * small(z);

/** where on the page something is, and how far off */
export function seen({ x, z, yaw, at, lens }: Eye, [a, d, o]: Spot) {
  const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)];
  const far = (a - x) * sin - (o - z) * cos;
  return { x: at.x + (lens * ((a - x) * cos + (o - z) * sin)) / far, y: at.y + (lens * (d - EYE)) / far, far };
}

/** the transform that puts something flat in the room: `from` is where its corner
 *  goes, and `right` and `under` are how far a px along it and down it are. `laid` is
 *  where in the frame it's laid out. For a `transform-origin` of 0 0 */
export function put({ x, z, yaw, at, lens }: Eye, from: Spot, right: Spot, under: Spot, laid: { x: number; y: number }) {
  const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)];
  // each as its place on the page times how far off it is, and that
  const of = ([a, d, o]: Spot, is: 0 | 1) => {
    const [da, dd, dz] = [a - x * is, d - EYE * is, o - z * is];
    const far = da * sin - dz * cos;
    const px = at.x - laid.x;
    const py = at.y - laid.y;
    return [px * far + lens * (da * cos + dz * sin), py * far + lens * dd, far];
  };
  const [o, r, u] = [of(from, 1), of(right, 0), of(under, 0)];
  const n = (v: number) => (v / o[2]).toFixed(8);
  // square on, it's only bigger or smaller, and as sharp as anything else is
  if (Math.abs(r[2]) < 1e-9 && Math.abs(u[2]) < 1e-9) return `translate(${(o[0] / o[2]).toFixed(3)}px, ${(o[1] / o[2]).toFixed(3)}px) scale(${n(r[0])}, ${n(u[1])})`;
  return `matrix3d(${n(r[0])}, ${n(r[1])}, 0, ${n(r[2])}, ${n(u[0])}, ${n(u[1])}, 0, ${n(u[2])}, 0, 0, 1, 0, ${(o[0] / o[2]).toFixed(3)}, ${(o[1] / o[2]).toFixed(3)}, 0, 1)`;
}

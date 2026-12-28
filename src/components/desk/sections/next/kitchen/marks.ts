import type { Drawing } from "../../hand/pen";

/**
 * What's drawn by hand on the kitchen's paper (`hand/pen.ts`), each in art pixels
 * from its own top left. No React in here, so Node can draw it out.
 */

const LIGHT = "var(--glow)";

/** a box to tick, 12 across */
export const tickBox: Drawing = (pen) => {
  pen.box(1, 1, 10, 10, { width: 0.8, past: 1.4, shake: 1.3 });
};
/** and the tick, 18 by 16, that goes well past its box */
export const tick: Drawing = (pen) => {
  pen.curve([[1.4, 8.4], [3.6, 10.6], [6, 14.4], [9, 9], [16.4, 0.8]], { width: 1.7, ink: LIGHT, shake: 0.7 });
};

/** a ring round a step's number, 13 across */
export const ring: Drawing = (pen) => {
  pen.oval(6.5, 6.5, 5.8, 5.6, { turns: 1.14, from: -1.2, width: 0.7 });
};

/** steam, 16 high, a wisp of it from each `x` */
const steam =
  (from: readonly number[]): Drawing =>
  (pen) => {
    from.forEach((x, n) => {
      const high = n % 2 ? 11.5 : 15;
      pen.curve([[x, 16], [x - 3, 16 - high * 0.3], [x + 2.4, 16 - high * 0.62], [x - 0.6, 16 - high]], { width: 0.9, ink: "rgb(255 255 255 / 0.72)", shake: 0.6 });
    });
  };

/** and off a tray `w` wide with `many` buns along it, or with what's made instead
 *  of them: off each bun, off each cookie, or off the middle of a flatbread */
export function wisps(slug: string, w: number, many: number) {
  if (slug === "breakfast") return steam([w / 2 - 18, w / 2, w / 2 + 18]);
  const along = (all: number, apart: readonly number[]) => Array.from({ length: all }, (_, n) => apart.map((by) => (w / all) * (n + 0.5) + by)).flat();
  return steam(slug === "pb-cookies" ? along(many + 2, [0]) : along(many, [-11, 0, 11]));
}

/** a bit of tape, 30 by 11, scribbled so it shows as see-through */
export const tape: Drawing = (pen) => {
  pen.scribble({ x: 1, y: 1, w: 28, h: 9 }, { gap: 2.1, slope: 0.5, ink: "color-mix(in srgb, var(--glow-pale) 46%, transparent)", width: 2.6, shake: 0.7 });
  pen.box(0.8, 0.8, 28.4, 9.4, { width: 0.6, ink: "var(--glow-pale)", past: 0.6 });
};

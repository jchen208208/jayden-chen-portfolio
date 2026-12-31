import { DESK_GRID } from "@/lib/desk";
import { along, type Parts } from "./move";
import { DESK_POSE } from "./now";

/**
 * The room as it's looked into, from further in the more it's scrolled: what's
 * nearer than the desk grows faster than it, and what's further off slower. At
 * the top of the page it's all as flat as it's drawn.
 */

/** how far off the layers are, the desk being 1. Not far off that: a pixel of
 *  one's to be about the size of a pixel of the others' */
const OFF = { back: 1.2, near: 0.92, front: 0.86 } as const;
/** the row of the room that's level with the eye: what's nearer spreads out from
 *  there, so what's on the floor goes down it */
export const EYE = 85;

export type View = {
  /** how far in, 0 where it's flat: something's 1 / (1 - `near`) the size it was
   *  if it's as far off as the desk */
  near: number;
  /** px the view's gone down */
  down: number;
};

/** how far in it is where the desk's its framed size */
export const FRAMED = 1 - 1 / DESK_POSE.framed;

/** how big something `off` that far is */
export const sizeAt = (near: number, off: number) => off / (off - near);

/** and how much bigger a layer is than the desk is, for being `near` as far in */
export const besides = (near: number, layer: keyof typeof OFF) => sizeAt(near, OFF[layer]) / sizeAt(near, 1);

/** how far the view's gone down by the framed desk, of the way to being level
 *  with it, */
const LEVEL = 0.84;
/** and how fast it's still going then, px to a window of scrolling, so that
 *  there's no moment where nothing moves */
export const PASSING = 80;

/** the view `p` of the way in to the framed desk, 0 to 1: off at once, and
 *  slowing as it gets there */
export const inTo = (p: number): View => ({
  near: FRAMED * Math.sin((Math.PI / 2) * p),
  down: along(p, DESK_POSE.restY * LEVEL, DESK_POSE.restY * 1.5, PASSING),
});

/** what moves it all: the desk's own box, and the layers over and under it */
export function viewer({ desk }: Pick<Parts, "desk">) {
  const layers = [...desk.querySelectorAll<HTMLElement | SVGElement>("[data-off]")].map((el) => ({ el, off: OFF[el.dataset.off as keyof typeof OFF] }));
  /** what's nearer or further off than the desk, for being `near` as far in.
   *  `flat`: how far they've gone back to being one picture, 0 to 1 */
  const spread = (near: number, flat = 0) => {
    for (const { el, off } of layers) {
      const k = 1 + (sizeAt(near, off) / sizeAt(near, 1) - 1) * (1 - flat);
      el.style.transformOrigin = `50% ${(EYE / DESK_GRID.rows) * 100}%`;
      el.style.transform = near && k !== 1 ? `scale(${k.toFixed(5)})` : "";
    }
  };
  return {
    look({ near, down }: View) {
      const size = sizeAt(near, 1);
      const drop = (DESK_POSE.restY - down) * size;
      desk.style.transform = `translate3d(0, ${drop.toFixed(2)}px, 0) scale(${size.toFixed(5)})`;
      spread(near);
      return { size, drop };
    },
    layers: spread,
    moving(is: boolean) {
      for (const { el } of layers) el.style.willChange = is ? "transform" : "";
    },
    remove() {
      for (const { el } of layers) el.style.transform = el.style.willChange = "";
    },
  };
}

import { clamp } from "@/lib/svg";
import { placeIn } from "../sections/passage/stage";
import type { Parts } from "./move";
import { sizeAt } from "./view";

/**
 * In to the desk under the name, as if that hung over a door: it's nearest, so
 * it grows fastest, and goes out over the top. What's under it is a bit further
 * off, and has faded by the time it'd be in the way.
 */

/** how far off each piece of the title is, the desk being 1, in the order
 *  they're in there (`Hero`): the pill, the name, the subtitle, the buttons and
 *  the word at the bottom. And where it fades, as how big it is: from, to */
const TITLE = [
  { off: 0.36 },
  { off: 0.38 },
  { off: 0.43, fades: [1.12, 1.62] },
  { off: 0.48, fades: [1.1, 1.5] },
  { off: 0.52, fades: [1, 1.1] },
] as const;

export function overhead({ hero, frame }: Pick<Parts, "hero" | "frame">) {
  const pieces = [...hero.firstElementChild!.children] as HTMLElement[];
  /** px each piece's middle is from the frame's */
  let from: number[] = [];
  return {
    size() {
      from = pieces.map((el) => {
        const { y, h } = placeIn(frame, el);
        return y + h / 2 - frame.clientHeight / 2;
      });
    },
    /** `p` of the way in, 0 to 1, and how far that is (`view`). `turned`: what else
     *  is done to a piece that's `size` as big */
    play(p: number, near: number, turned?: (size: number) => string) {
      hero.style.pointerEvents = p > 0.12 ? "none" : "";
      hero.style.visibility = p >= 0.75 ? "hidden" : "";
      pieces.forEach((el, i) => {
        const { off, ...rest } = TITLE[i];
        const size = near < off ? sizeAt(near, off) : 99;
        el.style.transform = p ? `translate3d(0, ${(from[i] * (size - 1)).toFixed(2)}px, 0) ${turned?.(size) ?? ""} scale(${size.toFixed(4)})` : "";
        if ("fades" in rest) el.style.opacity = p ? String(1 - clamp((size - rest.fades[0]) / (rest.fades[1] - rest.fades[0]), 0, 1)) : "";
      });
    },
    remove() {
      for (const el of pieces) el.style.transform = el.style.opacity = "";
      hero.style.visibility = hero.style.pointerEvents = "";
    },
  };
}

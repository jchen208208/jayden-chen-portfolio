import type { View } from ".";
import { TENNIS } from "@/lib/site";
import { SPACE, written } from "../../hand/letters";
import { DOODLES, type DoodleId } from "../doodles";
import { fit, wordsOf } from "../story";

/**
 * What's further in, as an open planner: how the tennis came about on its left
 * page, written round what's been doodled there, and my week on its right.
 */

export const PAGE = { w: 215, h: 250 };

/** the handwriting, art px: its size, and one line to the next, which is as the
 *  page is ruled: `TOP` to its first line, and `RULE` from the top of a line to
 *  the rule it's written on */
export const PEN = { size: 14.6, leading: 17 };
const TOP = 27;
const RULE = 13;
/** between a doodle and the words beside it */
const CLEAR = 7;

export const DOODLED: readonly { doodle: DoodleId; x: number; y: number; seed: number }[] = [
  { doodle: "racket", x: 160, y: 2, seed: 7 },
  { doodle: "ball", x: 1, y: 97, seed: 4 },
  { doodle: "shoes", x: 126, y: 216, seed: 9 },
];

/** where a line can go, `y` to `y + leading` down: clear of what's either side */
function room(y: number) {
  let [l, r] = [0, PAGE.w];
  for (const { doodle, x, y: top } of DOODLED) {
    const { w, span } = DOODLES[doodle];
    for (let j = y + 3; j < y + PEN.leading - 1; j++) {
      const drawn = span(j - top);
      if (!drawn) continue;
      if (x + w / 2 < PAGE.w / 2) l = Math.max(l, x + drawn[1] + CLEAR);
      else r = Math.min(r, x + drawn[0] - CLEAR);
    }
  }
  return { l, r };
}

const at = (line: number) => TOP + line * PEN.leading;
export const STORY = fit(
  wordsOf(TENNIS.story.join(" "), TENNIS.stressed),
  (line) => {
    const { l, r } = room(at(line));
    return (r - l) / PEN.size;
  },
  { of: written, space: SPACE },
).map((words, line) => ({ words, x: room(at(line)).l, y: at(line) }));

/** how far past itself the page's ruled, so that it's all of the page */
const PAST = 300;
const ruled = {
  w: PAGE.w + PAST * 2,
  h: 1,
  rows: () => ["r".repeat(PAGE.w + PAST * 2)],
};
const FAINT = { r: "#34343a" };
const rules = Array.from({ length: 70 }, (_, n) => ({ art: ruled, x: -PAST, y: TOP + RULE + (n - 28) * PEN.leading, fill: FAINT }));

export const LEFT_PAGE: View = { ...PAGE, things: rules };
export const RIGHT_PAGE: View = { ...PAGE, things: [] };
export const PLANNED_WEEK = { x: 0, y: 19, w: PAGE.w, h: PAGE.h - 19 };

import type { Piece, View } from ".";
import { TENNIS } from "@/lib/site";
import { GEAR } from "../kit/gear";
import { PENCIL } from "../kit/planner";
import { fit, wordsOf } from "../story";

/**
 * What's further in, as an open planner: how the tennis came about on its left
 * page, written round what's been doodled there, and my week on its right.
 */

export const PAGE = { w: 215, h: 250 };

/** the story's type, art px: how wide a letter is, and one line to the next,
 *  which is as the page is ruled: `TOP` to its first line, and `RULE` from the
 *  top of a line to the rule it's written on */
export const PEN = { letter: 4.4, leading: 17 };
const TOP = 27;
const RULE = 13;
/** between a doodle and the words beside it */
const CLEAR = 6;

const DOODLES: readonly Piece[] = [
  { gear: "racket", x: 160, y: 4 },
  { gear: "ball", x: 0, y: 98 },
  { gear: "shoes", x: 134, y: 223 },
];

/** where a line can go, `y` to `y + leading` down: clear of what's either side */
function room(y: number) {
  let [l, r] = [0, PAGE.w];
  for (const { gear, x, y: top } of DOODLES) {
    const left = x + GEAR[gear].w / 2 < PAGE.w / 2;
    GEAR[gear]
      .rows()
      .slice(Math.max(0, y + 3 - top), Math.max(0, y + PEN.leading - 2 - top))
      .forEach((row) => {
        const [from, to] = [row.search(/[^.]/), row.length - [...row].reverse().join("").search(/[^.]/)];
        if (from < 0) return;
        if (left) l = Math.max(l, x + to + CLEAR);
        else r = Math.min(r, x + from - CLEAR);
      });
  }
  return { l, r };
}

const at = (line: number) => TOP + line * PEN.leading;
export const STORY = fit(wordsOf(TENNIS.story.join(" "), TENNIS.stressed), (line) => {
  const { l, r } = room(at(line));
  return Math.floor((r - l) / PEN.letter);
}).map((words, line) => ({ words, x: room(at(line)).l, y: at(line) }));

/** how far past itself the page's ruled, so that it's all of the page */
const PAST = 300;
const ruled = {
  w: PAGE.w + PAST * 2,
  h: 1,
  rows: () => ["r".repeat(PAGE.w + PAST * 2)],
};
const FAINT = { r: "#34343a" };
const rules = Array.from({ length: 70 }, (_, n) => ({ art: ruled, x: -PAST, y: TOP + RULE + (n - 28) * PEN.leading, fill: FAINT }));

export const LEFT_PAGE: View = { ...PAGE, things: rules, gear: DOODLES, fill: PENCIL };
export const RIGHT_PAGE: View = { ...PAGE, things: [], fill: PENCIL };
export const PLANNED_WEEK = { x: 0, y: 19, w: PAGE.w, h: PAGE.h - 19 };

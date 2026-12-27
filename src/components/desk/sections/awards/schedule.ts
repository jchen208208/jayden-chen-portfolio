import type { Slot } from "@/lib/site";
import { Grid } from "../../pixel/grid";
import { box } from "../awardShapes";

/**
 * My week, laid out: a column a day, the hours down its side, and a block for
 * each stretch of it, in marker on a whiteboard or in pencil and highlighter in
 * a planner. Art px, from its top left. No React in here, so Node can draw it.
 */

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

/** how much of it the days' names take up, and the hours */
const HEAD = 13;
const SIDE = 13;

export type Placed = { slot: Slot; x: number; y: number; w: number; h: number };

export function layOut(slots: readonly Slot[], w: number, h: number) {
  // whole hours, two at a time, that all of it's between
  const first = Math.floor(Math.min(...slots.map(({ from }) => from)) / 2) * 2;
  const last = Math.ceil(Math.max(...slots.map(({ to }) => to)));
  const wide = Math.floor((w - SIDE) / DAYS.length);
  const x = (day: number) => SIDE + day * wide;
  const y = (hour: number) => Math.round(HEAD + 4 + ((hour - first) / (last - first)) * (h - HEAD - 4));
  return {
    wide,
    /** as far as its last day goes */
    across: SIDE + wide * DAYS.length,
    days: DAYS.map((name, day) => ({ name, x: x(day) })),
    hours: Array.from({ length: Math.floor((last - first) / 2) + 1 }, (_, n) => ({ hour: first + n * 2, y: y(first + n * 2) })),
    slots: slots.map((slot): Placed => ({ slot, x: x(slot.day) + 1, y: y(slot.from), w: wide - 2, h: y(slot.to) - y(slot.from) - 1 })),
  };
}

/** the lines it's ruled with: one under the days' names, and dots between them */
export function ruling(w: number, h: number) {
  const g = new Grid(w, h);
  const wide = Math.floor((w - SIDE) / DAYS.length);
  g.rect(SIDE, HEAD, wide * DAYS.length, 1, "b");
  for (let n = 1; n < DAYS.length; n++) for (let j = HEAD + 3; j < h; j += 3) g.set(SIDE + n * wide - 1, j, "d");
  return g;
}

/** what a block's drawn with */
export type Pen = "marker" | "pencil";

const chance = (n: number) => {
  const s = Math.sin(n * 91.7 + 4.1) * 43758.5453;
  return s - Math.floor(s);
};

/** one block, `lit` once it's hovered. Tennis's are in the light: in solid
 *  marker, or gone over in highlighter as the story's stressed parts are */
export function block(w: number, h: number, pen: Pen, tennis: boolean, lit: boolean) {
  const g = new Grid(w, h);
  if (pen === "marker") {
    // filled in, in broad strokes across that don't quite line up
    const [ink, edge] = tennis ? (lit ? ["w", "v"] : ["u", "x"]) : lit ? ["b", "a"] : ["d", "b"];
    for (let j = 0; j < h; j++) {
      const stroke = Math.floor(j / 7);
      const [short, late] = [chance(stroke + w) < 0.5 ? 1 : 0, chance(stroke + h + 9) < 0.5 ? 1 : 0];
      g.rect(late, j, w - short - late, 1, j === 0 ? edge : ink);
    }
    return g;
  }
  // boxed, and shaded in
  const on = box(0, 0, w, h);
  if (tennis) return lit ? g.shape(on, "u", "v", "v") : g.shape(on, "q", "u", "u");
  if (lit) g.shape(on, "c", "a", "a");
  else g.shape(on, ".", "b", "b");
  return g.tint(on, (i, j) => ((i + j) % 4 === 0 ? (lit ? "b" : "c") : undefined));
}

const clock = (hour: number) => {
  const past = Math.round((hour % 1) * 60);
  return `${((Math.floor(hour) + 11) % 12) + 1}${past ? `:${String(past).padStart(2, "0")}` : ""}`;
};
const half = (hour: number) => (hour % 24 < 12 ? "am" : "pm");

/** an hour down the side */
export const hourOf = (hour: number) => clock(hour);
/** when it is: "Mon 5–7:30 pm" */
export const whenOf = ({ day, from, to }: Slot) =>
  `${DAYS[day]} ${clock(from)}${half(from) === half(to) ? "" : ` ${half(from)}`}–${clock(to)} ${half(to)}`;

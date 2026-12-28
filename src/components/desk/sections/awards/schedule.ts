import type { Slot } from "@/lib/site";

/**
 * My week, laid out: a column a day, the hours down its side, and a block for
 * each stretch of it, by hand in a planner (`HandWeek.tsx`). Art px, from its
 * top left.
 */

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

/** how much of it the days' names take up, and the hours */
export const HEAD = 13;
export const SIDE = 13;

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

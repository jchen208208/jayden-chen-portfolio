/**
 * What an award does when it's hovered (`awardFigure.tsx`): it rises a little
 * as a slanted band of light crosses it, and it's gold behind that. This is
 * it as frames: how far into it → the letters to draw, some of them still the
 * desk's greys and some the light's. It all moves by whole art pixels. No
 * React in here, so a Node script can draw the frames out for a look.
 */

import type { AwardObject } from "@/lib/site";
import { AWARD_ART } from "./awardArt";

/** each grey in the light: its shades, in the same order */
export const GOLD: Record<string, string> = { a: "v", m: "w", c: "x", e: "y", g: "y", b: "z", k: "q" };
/** and with the band right over it */
const SHEEN: Record<string, string> = { a: "n", m: "n", c: "v", e: "w", g: "w", b: "w", k: "x" };

/** how long it takes, ms, and how much faster it goes back */
export const SHINE_MS = 520;
export const BACK = 1.7;
/** how far the award rises, and how wide the band is, art pixels */
export const RISE = 3;
const BAND = 9;

const REST = Object.fromEntries(
  Object.entries(AWARD_ART).map(([object, art]) => [object, art.rows()]),
) as Record<AwardObject, readonly string[]>;

/** an award `t` ms into it: its letters, and how far up it is */
export function shineAt(object: AwardObject, t: number): { rows: readonly string[]; up: number } {
  const rows = REST[object];
  if (t <= 0) return { rows, up: 0 };
  const done = t >= SHINE_MS;
  const front = (t / SHINE_MS) * (rows[0].length + rows.length / 2 + BAND);
  const lit = (letter: string, x: number, y: number) => {
    // the band leans, a pixel over for every two up, so its edge steps evenly
    const behind = front - x - Math.floor(y / 2);
    if (behind <= 0 && !done) return letter;
    return (behind < BAND && !done ? SHEEN : GOLD)[letter] ?? letter;
  };
  return {
    rows: rows.map((row, y) => [...row].map((letter, x) => lit(letter, x, y)).join("")),
    up: Math.round(RISE * (1 - (1 - Math.min(1, t / 220)) ** 3)),
  };
}

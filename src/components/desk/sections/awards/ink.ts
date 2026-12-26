/**
 * The awards' colours on the wall: the light's own shades all the time, deep
 * enough that eleven of them don't glare, and its brightest while one's
 * hovered or the ball's just hit it, which a slanted band of light brings in
 * (as `awardShine.ts` has it). No React in here, so Node can load it.
 */

import { DESK_FILL } from "../../pixel/palette";
import { GOLD } from "../awardShine";

const deep = (much: number) => `color-mix(in srgb, var(--glow-deep) ${much}%, #000)`;

/** every letter as a CSS colour: the desk's, and the light's deeper ones */
export const WALL_FILL: Record<string, string> = {
  ...DESK_FILL,
  q: deep(60),
  u: "color-mix(in srgb, var(--glow) 55%, var(--glow-deep))",
  j: deep(78),
  o: deep(46),
  p: deep(34),
  r: deep(22),
};

/** each of the desk's greys as it is on the wall */
const REST: Record<string, string> = { a: "x", m: "u", c: "y", b: "j", d: "j", e: "o", g: "p", k: "r" };
/** and with the band of light right over it */
const SHEEN: Record<string, string> = { a: "n", m: "n", c: "v", e: "w", g: "w", b: "w", d: "w", k: "x" };
const LIT: Record<string, string> = { ...GOLD, d: "z" };

/** how many steps the band takes to cross, and how wide it is, art pixels */
export const STEPS = 14;
const BAND = 9;

/** an award's letters in the light, `step` of `STEPS` into its shine */
export function inLight(rows: readonly string[], step: number): readonly string[] {
  const front = (step / STEPS) * (rows[0].length + rows.length / 2 + BAND);
  return rows.map((row, y) => {
    let out = "";
    for (let x = 0; x < row.length; x++) {
      const behind = front - x - Math.floor(y / 2);
      const to = step >= STEPS ? LIT : step <= 0 || behind <= 0 ? REST : behind < BAND ? SHEEN : LIT;
      out += to[row[x]] ?? row[x];
    }
    return out;
  });
}

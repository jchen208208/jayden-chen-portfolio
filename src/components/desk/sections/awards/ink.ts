/**
 * The awards' colours on their shelves: silver, in the desk's greys, and what
 * can be coloured on them (`awardArt.ts`'s capitals) in the light's. While
 * one's hovered a slanted band of light crosses it, and what's coloured is
 * brighter behind that (as `awardShine.ts` has it). No React in here, so Node
 * can load it.
 */

import { DESK_FILL } from "../../pixel/palette";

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

/** what each letter is with no light on it (the rest are as they are) */
const REST: Record<string, string> = { g: "c", A: "x", M: "u", C: "y", B: "j", E: "q", G: "p", K: "p" };
/** with the band right over it: a shade up, for silver */
const SHEEN: Record<string, string> = { a: "n", m: "a", b: "m", d: "b", c: "b", e: "c", k: "e", g: "b", A: "n", M: "n", C: "v", B: "w", E: "w", G: "z", K: "y" };
/** and behind it */
const LIT: Record<string, string> = { g: "c", A: "v", M: "w", C: "x", B: "y", E: "y", G: "q", K: "q" };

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

/** The H of CHEN: a dumbbell, and the arms it grows when it's hovered. */

import { sprite } from "../objects";
import type { Candidate, FxPiece } from "../objects2";

/** a dumbbell side-on, standing on its two big plates, which are the H's
 *  stems: outside each a smaller, duller plate and the nut on the bar's
 *  end. The plates are round, so the light catches them near the top and
 *  they darken towards the floor. The handle is in the light, a ring at
 *  each end and its grip ridged. */
const DUMBBELL_ART = sprite([
  "...HHm......HHm...",
  "...HHS......HHS...",
  "...HHS......HHS...",
  "...HHS......HHS...",
  ".amHHS......HHbam.",
  ".aSHGS......HGbaS.",
  ".aSHGS......HGbaS.",
  ".aSHGS......HGbaS.",
  ".mSHGS......HGbmS.",
  ".mSHGSv....xHGbmS.",
  "HmSHGSxvvvvxHGbmSG",
  "GmSHGSxzxzxyHGbmSm",
  "mmSHGSxzxzxyHGbmSS",
  "SmSHGSyyyyyyHGbmSb",
  ".mSHGSz....zHGbmS.",
  ".SbHGS......HGbSb.",
  ".SbGmS......GmbSb.",
  ".SbGmS......GmbSb.",
  ".SbGmS......GmbSb.",
  ".bdGmS......Gmbbd.",
  "...GmS......Gmb...",
  "...GmS......Gmb...",
  "...mSb......mSb...",
  "...Sbb......Sbb...",
]);

/** the dumbbell's left arm, for its hover: the fist up at the left, the
 *  forearm down to the elbow, the upper arm running right to the shoulder
 *  (left open: it goes on into the dumbbell). `#` is the arm, `-` a crease.
 *  As it pops out, and flexed, the biceps bunched up into a ball against
 *  the forearm. */
const ARM = {
  rest: [
    ".####...",
    "######..",
    "######..",
    "######..",
    ".####...",
    ".###....",
    ".###....",
    "####....",
    "####.##.",
    "####-###",
    "########",
    "########",
    ".#######",
    "...#####",
  ],
  flexed: [
    ".####...",
    "######..",
    "######..",
    "######..",
    ".####...",
    ".###....",
    ".###.##.",
    "###-####",
    "###-####",
    "###-####",
    "####-###",
    "########",
    ".#######",
    "...#####",
  ],
};

/** an arm in white (the light's near-white), its lower and outer edges in
 *  the light's palest, its creases in its deep shade; `open` is the
 *  shoulder's side, which isn't an edge */
function armArt(mask: readonly string[], open: "left" | "right"): string[] {
  const w = mask[0].length;
  const on = (x: number, y: number): boolean =>
    open === "right" && x >= w
      ? on(w - 1, y)
      : open === "left" && x < 0
        ? on(0, y)
        : "#-".includes(mask[y]?.[x] ?? ".");
  return mask.map((row, y) =>
    [...row]
      .map((c, x) => (c === "." ? "." : c === "-" ? "y" : !on(x, y + 1) || !on(x + 1, y) ? "v" : "n"))
      .join(""),
  );
}

/** the dumbbell's hover: an arm out of each side, as if it were the
 *  dumbbell's own, the upper arms going into the nuts on the bar's ends and
 *  the fists up level with its top — flexed (`alt`) as it plays. Turned
 *  round for the right one; `order` says which side, for where each one
 *  grows out from. */
function flexArms(): FxPiece[] {
  const flip = (m: readonly string[]) => m.map((r) => [...r].reverse().join(""));
  const w = ARM.rest[0].length;
  // the arm's underside level with the bottom of the nuts
  const y = 14 - ARM.rest.length;
  return [
    { kind: "arm", rows: [], lit: armArt(ARM.rest, "right"), alt: armArt(ARM.flexed, "right"), x: -w, y, order: 0 },
    {
      kind: "arm",
      rows: [],
      lit: armArt(flip(ARM.rest), "left"),
      alt: armArt(flip(ARM.flexed), "left"),
      x: DUMBBELL_ART.rows[0].length,
      y,
      order: 1,
    },
  ];
}

export const DUMBBELL: Candidate = {
  id: "dumbbell",
  name: "Dumbbell",
  art: DUMBBELL_ART,
  // hovered, it grows arms out of its sides, shoving the C and the E
  // out of the way, flexes them twice and puts them away
  fx: { name: "flex", over: flexArms(), ms: 1150, back: 300 },
};

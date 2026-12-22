import { sprite } from "../objects";
import type { Candidate, Garnish } from "../objects2";

/** half a lemon slice, its cut edge up the left: the rind round the half
 *  circle, a ring of pale pith, and five plump segments fanning out from the
 *  core, a pale line between each. The rind and the segments are in the
 *  light: every segment has a wet glint at its upper left and goes deeper along
 *  its lower edge. */
const SLICE = sprite([
  "xxxxxxx........",
  "HHHHHHHxx......",
  "HHxxxxHHHxx....",
  "HxvvwxxHHHyy...",
  "HxvxxyHxxHHyy..",
  "HxwxxyHxvxxHy..",
  "HxxxyHxvvxxxHy.",
  "HxxxyHxwxxyyHy.",
  "HxxyHxxyyHHHHyy",
  "HxxyHxHHHxxxHHy",
  "HHxyHHxxvvvxxHy",
  "HHHHHxxwxxxxyHy",
  "HHHHHxxxxxxxyHz",
  "HHxxHHyyyxxxyHz",
  "HxxxHxHHHyyyHHz",
  "HxvxHxxxxHHHHyz",
  "HxvxHxxvvwxxHz.",
  "HxvxxHxwxxxyHz.",
  "HxwxxyHxxxyHz..",
  "HxxxxyHyyyHyz..",
  "HxxxxyyHHHyz...",
  "HHyyyyHHHyz....",
  "HHHHHHHzz......",
  "zzzzzzz........",
]);

/** the slice as the martini's garnish: it shrinks to this, a small half
 *  slice turned cut edge down — rind round its top, three segments fanning up
 *  from the core — jammed down over the glass's rim */
const GARNISH: Garnish = {
  name: "garnish",
  piece: {
    kind: "perched",
    ...sprite([
      "...yyyyy...",
      "..yHHHHHz..",
      ".yxHvvxHxz.",
      "yxxHxxxHxxz",
      "yxxxHxHxxxz",
      "zyyyHHHyyyz",
    ]),
    x: 0,
    y: 0,
  },
  lands: 450,
  back: 450,
};

export const LEMON_SLICE: Candidate = { id: "lemon", name: "Lemon slice", art: SLICE, garnish: GARNISH };

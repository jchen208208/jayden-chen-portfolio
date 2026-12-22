/**
 * The exclamation mark of "Hi!": its four candidates. Each is a tall thing
 * for the bar, a gap, and what's under it for the dot.
 */

import type { Candidate } from "../objects2";
import { sprite } from "../objects";

/** a screwdriver standing on its tip: a fluted acetate handle in the light,
 *  domed at the butt, with a gloss line down it, a ferrule, a steel shaft
 *  and its flat blade — the bar — and the head of a slotted screw, seen
 *  from above, the dot */
export const SCREWDRIVER: Candidate = {
  id: "screwdriver",
  name: "Screwdriver",
  art: sprite([
    ".vvxy.",
    "vnvxxy",
    "vzvyxz",
    "vzvyxz",
    "vzvyxz",
    "vzvyxz",
    "vzvyxz",
    "vzvyxz",
    "vwxxyz",
    ".yyyz.",
    ".HGGS.",
    "..HS..",
    "..HS..",
    "..HS..",
    "..HS..",
    ".HGGS.",
    ".HGGS.",
    "......",
    ".HHGG.",
    "HGGGcS",
    "HGGccS",
    "HGccGS",
    "HccGSS",
    ".SSSS.",
  ]),
};

/** a fountain pen, nib down: a dark glossy barrel with one long highlight,
 *  its clip standing off the right side, a pale trim ring, the steel nib
 *  with its breather hole and slit — the bar — and a drop of ink in the
 *  light falling off the point, the dot */
export const FOUNTAIN_PEN: Candidate = {
  id: "pen",
  name: "Fountain pen",
  art: sprite([
    "..mbd..",
    ".mHbbd.",
    ".mHbbd.",
    ".mHGGHG",
    ".mHbbdG",
    ".mHbbdG",
    ".mHbbdG",
    ".mHbbdH",
    ".mHbbd.",
    ".HHGGS.",
    "..mbd..",
    ".HHGGS.",
    ".HGkGS.",
    ".HGkGS.",
    "..HcS..",
    "..HcS..",
    "...H...",
    ".......",
    "...v...",
    "..vwx..",
    ".vnwxx.",
    ".vwxxy.",
    ".xxxyy.",
    "..yyz..",
  ]),
};

/** icicles under a ledge of snow: a long one between two short ones, its
 *  edges bright and its core dark where you see through it, ringed where it
 *  froze in drips — the bar — and a drop of meltwater in the light falling
 *  off its point, the dot */
export const ICICLE: Candidate = {
  id: "icicle",
  name: "Icicle",
  art: sprite([
    ".HHHHHH.",
    "HHHHHHHG",
    "SHHHSHHS",
    "HSHGbGHS",
    "HSHGbGHS",
    "HSHGbGGS",
    "G.HHGG.S",
    "S.HGbS.S",
    "..HGbS..",
    "..HGbS..",
    "..HHS...",
    "..HbS...",
    "..HbS...",
    "...HS...",
    "...H....",
    "...H....",
    "...S....",
    "........",
    "...v....",
    "..vwx...",
    ".vnwxx..",
    ".vwwxy..",
    ".xwxxy..",
    "..xyy...",
  ]),
};

/** a rocket, nose up: a dark nose cone on a pale body, a round porthole
 *  with a glint, a seam above its swept fins, its nozzle — the bar — and a
 *  fireball of exhaust in the light under it, white-hot in the middle, the
 *  dot */
export const ROCKET: Candidate = {
  id: "rocket",
  name: "Rocket",
  art: sprite([
    "....a....",
    "...amb...",
    "...amb...",
    "..ammbd..",
    "..ammbd..",
    ".HHGGGSS.",
    ".HGbbbGS.",
    ".HbHkkbS.",
    ".HbkkkbS.",
    ".HGbbbGS.",
    ".HGGGGSS.",
    "aHGGGGSSd",
    "aHSSSSSbd",
    "amHGGGSbd",
    "am.HGS.bd",
    "m..bbd..d",
    ".........",
    "..xvvx...",
    ".xvnnvxy.",
    ".vnnnvxy.",
    ".vnnvvxy.",
    ".xvvvxyz.",
    "..xxxyz..",
    "...yzz...",
  ]),
};

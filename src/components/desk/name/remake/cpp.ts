/** The C of CHEN: the C++ logo, and the lap its pluses run when it's hovered. */

import { sprite } from "../objects";
import type { Candidate, FxPiece } from "../objects2";

/** the C++ logo without its hexagon, as solid cast letters: a bold C, its
 *  face bevelled bright along the top left and thick and dark along the
 *  bottom right, its ends cut at the logo's slant */
const C = sprite([
  "....HHHHHH....",
  "..HHHGGGGGGS..",
  ".HHGGGGGGGGSb.",
  ".HGGGGGGGGGSb.",
  "HHGGGbbbGGGGSb",
  "HGGSb...bGGGSb",
  "HGGb.....HGGSS",
  "HGGb.....SSS..",
  "HGGb..........",
  "HGGb..........",
  "HGGb..........",
  "HGGb..........",
  "HGGb..........",
  "HGGb..........",
  "HGGb..........",
  "HGGb..........",
  "HGGb.....HHH..",
  "HGGb.....GGGHH",
  "HGGSb...HGGGSb",
  "HGGGGHHHGGGGSb",
  ".HGGGGGGGGGSb.",
  ".SGGGGGGGGSSb.",
  "..bSSSSSSSbb..",
  "....bbbbbb....",
]);

/** a plus, cast the same way in the light; and as it clicks into place, a
 *  flash of the light's palest */
const PLUS = sprite(["..vv..", "..xy..", "vvxxvv", "yyxxyy", "..xy..", "..yy.."]);
const FLASH = ["..nn..", "..nv..", "nnnnnn", "vvnnvv", "..nv..", "..vv.."];

/** the logo's three parts, each a piece so its hover can move it: the C, and
 *  its "++", the first tucked into the C's mouth */
const PARTS: FxPiece[] = [
  { kind: "cpp-c", ...C, x: 0, y: 0 },
  { kind: "cpp-follow", ...PLUS, alt: FLASH, x: 5, y: 9 },
  { kind: "cpp-lead", ...PLUS, alt: FLASH, x: 12, y: 9 },
];

/** nothing drawn on the letter itself, only its size: the parts are all its
 *  effect's */
const BLANK = sprite(Array.from({ length: 24 }, () => ".".repeat(18)));

export const CPP: Candidate = {
  id: "cpp",
  name: "C++",
  art: BLANK,
  // hovered, the pluses run a lap anticlockwise round the C and click back
  // into place, and the whole letter hops
  fx: { name: "plusplus", over: PARTS, ms: 1650, back: 0 },
};

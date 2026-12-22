import type { Candidate } from "../objects2";
import { sprite } from "../objects";

/** the C++ logo without its hexagon, as solid cast letters: a bold C, its
 *  face bevelled bright along the top left and thick and dark along the
 *  bottom right, its ends cut at the logo's slant; and its "++" cast the
 *  same way in the light, the first tucked into the C's mouth */
export const CPP: Candidate = {
  id: "cpp",
  name: "C++",
  art: sprite([
    "....HHHHHH........",
    "..HHHGGGGGGS......",
    ".HHGGGGGGGGSb.....",
    ".HGGGGGGGGGSb.....",
    "HHGGGbbbGGGGSb....",
    "HGGSb...bGGGSb....",
    "HGGb.....HGGSS....",
    "HGGb.....SSS......",
    "HGGb..............",
    "HGGb...vv.....vv..",
    "HGGb...xy.....xy..",
    "HGGb.vvxxvv.vvxxvv",
    "HGGb.yyxxyy.yyxxyy",
    "HGGb...xy.....xy..",
    "HGGb...yy.....yy..",
    "HGGb..............",
    "HGGb.....HHH......",
    "HGGb.....GGGHH....",
    "HGGSb...HGGGSb....",
    "HGGGGHHHGGGGSb....",
    ".HGGGGGGGGGSb.....",
    ".SGGGGGGGGSSb.....",
    "..bSSSSSSSbb......",
    "....bbbbbb........",
  ]),
};

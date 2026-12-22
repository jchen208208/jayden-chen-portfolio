import type { Candidate } from "../objects2";
import { sprite } from "../objects";

/** a bookshelf: the E's back is its upright, its three arms the boards, each
 *  with a pale top and a thick front edge. On the middle one, books: a tall
 *  one in the light with a band round its spine at each end, a dark and a
 *  pale grey one, and one more in the light leaning on them. On the bottom
 *  one, a little cactus in the light, in its pot, and two books lying flat */
export const BOOKSHELF: Candidate = {
  id: "shelf",
  name: "Wall shelf",
  art: sprite([
    "HHHHHHHHHHHHHHHH",
    "HGGGGGGGGGGGGGGS",
    "HGb.............",
    "HGbvxy..........",
    "HGbvxySd..vx....",
    "HGbzzzSdHvxy....",
    "HGbvxyGmHmvzz...",
    "HGbvxySdHmzxy...",
    "HGbvxySdHm.vxy..",
    "HGbzzzSdHm.vxy..",
    "HGbvxySdHm..xy..",
    "HHHHHHHHHHHHHHH.",
    "HGGGGGGGGGGGGGS.",
    "HGb.............",
    "HGb...vx........",
    "HGb...vxy.v.....",
    "HGb.v.vxy.y.....",
    "HGb.x.vxyyy.....",
    "HGb.yyvxy..HHGm.",
    "HGb...vxy..SSSb.",
    "HGb..HHHGS.GGGm.",
    "HGb...GmS..bbbd.",
    "HHHHHHHHHHHHHHHH",
    "HGGGGGGGGGGGGGGS",
  ]),
};

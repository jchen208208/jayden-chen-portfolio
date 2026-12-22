import { sprite } from "../objects";
import type { Candidate } from "../objects2";

/** a bamboo gate, after Jayden's references: two stalks, each cut on a slant
 *  at the top so its hollow shows inside a pale rim, and a cane laid across
 *  the front of them, tied on with a dark cord in an X. Every node is a pale
 *  ridge standing out round the stalk with a dark line under it, and the
 *  stalk's shine widens towards it. All grey but the sprig: a thin twig up
 *  off the left stalk's upper node with three leaves in the light, each off
 *  its own point on the twig, hanging out past the letter's left edge
 *  (`hang`). */
export const BAMBOO_GATE: Candidate = {
  id: "bamboo",
  name: "Bamboo gate",
  hang: 8,
  art: sprite([
    "....v......HH.............",
    "....vx....HkH..........HH.",
    "....vxy..HkkH.........HkH.",
    "..vv.xy.HkkkG........HkkH.",
    ".vvxx.y.HkkGS.......HkkkG.",
    "vvxxymm.HHGmS.......HkkGS.",
    "vxxy..mGHHHGmS......HHGmS.",
    "vxy..vx.ddddc......GHHHGmS",
    "v...vvxyGGmSb.......ddddc.",
    "...vvxy.GHGmS.......GGmSb.",
    "...vxxy.cHGmc.......cHGmc.",
    "..vvxy.HHcHcHHHHHdHHHcHcHH",
    "..vxy..GGcScGGGGHdGGGcScGG",
    "..vx...mmcccmmmmGdmmmcccmm",
    ".vx....SScScSSSSmcSSScScSS",
    ".v......cSSbc.......cSSbc.",
    "........GHGmS.......HHGGm.",
    "........GHGmS......GHHHGmS",
    "........HHGGm.......ddddc.",
    ".......GHHHGmS......GGmSb.",
    "........ddddc.......GHGmS.",
    "........GGmSb.......GHGmS.",
    "........GHGmS.......GHGmS.",
    "........GHGmS.......GHGmS.",
  ]),
};

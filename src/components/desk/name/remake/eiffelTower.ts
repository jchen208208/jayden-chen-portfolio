import { sprite } from "../objects";
import type { Candidate } from "../objects2";

/** the Eiffel Tower at night: the arch between its feet is the A's hole, its
 *  first deck the crossbar. X-bracing runs down both legs, dark between the
 *  pale edges; the beacon on the tip and the lamps along the two decks are in
 *  the light */
export const EIFFEL_TOWER: Candidate = {
  id: "eiffel",
  name: "Eiffel Tower",
  art: sprite([
    // the beacon, and the cabin under it
    "........vw........",
    "........xy........",
    ".......HHGm.......",
    ".......SeeS.......",
    // the spire
    "........Hm........",
    "........Hm........",
    ".......HeeS.......",
    ".......HGmS.......",
    ".......HeeS.......",
    // the second deck, and the legs down from it
    ".....HHHHGGGm.....",
    ".....SxxSSxxb.....",
    "......HG..GS......",
    ".....HeG..GeS.....",
    "....HeG....GeS....",
    // the first deck
    "..HHHHHHHGGGGGGm..",
    "..SxxSxxSSxxSxxb..",
    // the arch and the braced legs
    "...HmHHHHGGGGmS...",
    "..HGeGH....GmemS..",
    ".HeGeH......GemeS.",
    ".HGeGH......GmemS.",
    "HeGeH........GemeS",
    "HGeGH........GmemS",
    // the stone footings
    "HHHHHG......HHHGGm",
    "SSSSSb......SSSSSb",
  ]),
};

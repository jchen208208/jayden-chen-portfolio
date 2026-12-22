import { sprite } from "../objects";
import type { Candidate } from "../objects2";

/** a candy cane turned upside down, its crook the J's hook: a fat glossy tube
 *  of white candy, a shine running along its lit side and on round the crook.
 *  The stripes winding round it are in the light, staying across the tube all
 *  the way round the bend; the shine runs over them too */
export const CANDY_CANE: Candidate = {
  id: "cane",
  name: "Candy cane",
  art: sprite([
    "...........nHG.",
    "..........HnHGy",
    "..........HnHxy",
    "..........Hvxxy",
    "..........xvxxS",
    "..........xvxGS",
    "..........xnHGS",
    "..........HnHGS",
    "..........HnHGy",
    "..........HnHxy",
    "..........Hvxxy",
    "..........xvxxS",
    ".nHG......xvxGS",
    "HnHGS.....xnHGS",
    "HnHGy.....HnHGS",
    "HnHxy.....HnHGy",
    "Hvxxy.....HnHxy",
    "xvxxS.....Hvxxy",
    "xxvHGS...Hvxxxy",
    ".xHnHxxHHnHxGS.",
    ".HHHnvvvnHHHGS.",
    "..HHHxxxHHHGS..",
    "...GHHxxxyGS...",
    ".....GSyyy.....",
  ]),
};

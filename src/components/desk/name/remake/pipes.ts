import type { Critter } from "../../sections/critters";
import { sprite, type ObjectArt } from "../objects";
import type { Candidate } from "../objects2";

/** plumbing: up from a flange bolted to the floor, over the top, down across,
 *  round under and up to an open end with a flared rim. The two bends are
 *  elbow fittings in the light, each with a collar where a pipe goes in, a
 *  pixel wider than it and square across it. One highlight runs along the
 *  whole length, round both bends; a ghost lives in it (`GHOST`) */
function pipes(): ObjectArt {
  return sprite([
    "...vvvv.....HeeeeS",
    "..vnnnnx....HHHGmb",
    ".vnxxxxnx...GGGmSb",
    ".xnxyyxxnx...dddd.",
    ".xnxyzyxnx...GHmb.",
    ".xnxy.yxvnv..GHmb.",
    ".xnxy.vvxxy..GHmb.",
    ".xnxy.xydd...GHmb.",
    "vnvxxyddHG...GHmb.",
    "xvxyyzSmGHG..GHmb.",
    ".dddd.SmGHG..GHmb.",
    ".GHmb.SmGHG..GHmb.",
    ".GHmb..SmGHG.GHmb.",
    ".GHmb..SmGHG.dddd.",
    ".GHmb..SmGHGvvnvxy",
    ".GHmb...Smddxxvxyz",
    ".GHmb...ddvn.yvyz.",
    ".GHmb..vvvxx.xnxy.",
    ".GHmb..xxxyy.xnxy.",
    ".GHmb...yxxnzxnxy.",
    ".dddd...yxxnzxnxy.",
    "HHHHGm...yxxnnxxy.",
    "GeGGem....yxxxxy..",
    "SSSSSb.....yyyz...",
  ]);
}

/** the ghost in the pipes, in white, shaded down its right in the palest of the
 *  light: only its eyes over the rim at rest, up on hover with its fingers
 *  on it */
const GHOST: Critter = {
  head: [
    "..wwww..",
    ".wwwwwp.",
    "wwwwwwwp",
    "wkwwwkwp",
    "wkwwwkwp",
    "wwwwwwwp",
    "wpwkwpwp",
    "wwwwwwpp",
  ],
  blink: { from: 3, rows: ["wwwwwwwp"] },
  // its fingers curled over the rim
  paws: [".w....w.", ".w....w.", ".p....p."],
  rest: 5,
  up: 8,
};

export const PIPES: Candidate = {
  id: "pipes",
  name: "Pipes",
  art: pipes(),
  peek: { critter: GHOST, at: 11, edge: 0, rest: GHOST.rest, up: GHOST.up },
};

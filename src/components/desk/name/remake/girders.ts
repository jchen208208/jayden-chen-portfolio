/**
 * The last N of CHEN, redrawn by hand: steel beams (see `objects2.ts`).
 */

import { sprite } from "../objects";
import type { Candidate } from "../objects2";

/** steel beams bolted into an N, all three painted in the light. Each is an
 *  I-beam seen side-on: a bright flange down each edge, the web sunk in
 *  shade between them. The one across lies over the two uprights, its web
 *  a step brighter, with a dark gap where it crosses them. Bare grey steel
 *  plates hold them: a gusset with a corner cut off over each joint, a
 *  bolt in each of its corners (a lit head, its shadow under it), and a
 *  small plate with two bolts on each loose end. */
const N = [
  "HHHHHHHHH....HHHHH",
  "GGGGGGGGS....GGGGS",
  "GHGGGGGHS....GHGHS",
  "GcGGGGGcS....GcGcS",
  "GHGGGHGS.....SSSSS",
  "GcGGGcSx.....vxzzx",
  "SSSSSSyyx....vxzzx",
  "vxkvxzyyx....vxzzx",
  "vxzkvxzyyx...vxzzx",
  "vxzkvxzyyx...vxzzx",
  "vxzzkvxzyyx..vxzzx",
  "vxzzkvxzyyx..vxzzx",
  "vxzzx.vxzyyx.vxzzx",
  "vxzzx.vxzyyx.vxzzx",
  "vxzzx..vxzyyxkxzzx",
  "vxzzx..vxzyyxkxzzx",
  "vxzzx...vxzyyxkzzx",
  "vxzzx...vxzyHHHHHH",
  "vxzzx....vxHGGGGGS",
  "HHHHH....vHGHGGGHS",
  "GGGGS....GGGcGGGcS",
  "GHGHS....GHGGGGGHS",
  "GcGcS....GcGGGGGcS",
  "SSSSS....SSSSSSSSS",
];

export const GIRDERS: Candidate = { id: "girders", name: "Steel beams", art: sprite(N) };

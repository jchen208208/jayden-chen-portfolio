import { sprite } from "../objects";
import type { Candidate, FxPiece } from "../objects2";

/** an E cut from a thick slab of Swiss cheese, all of it in the light: a
 *  pale edge along its top and left, its cut side deeper down its right and
 *  along its bottom. A round hole goes right through each arm (the big one
 *  in the corner), its lower right rim pale where it faces the light; a
 *  bite out of its top edge and one out of its left; two shallow dents,
 *  their upper left in their own shadow */
const cheese = sprite([
  "vvvvvvvv....vv.",
  "vxy...xxv..vxxy",
  "vy.....xxvvxxxy",
  "vy.....vxxxxxxy",
  "vy.....vxxxxxxy",
  "vxv...vyyyyyyyy",
  "vxxvvvy........",
  "vxxxxxy........",
  "vxxxxxy........",
  "vxzzyxvvvvvvv..",
  "vxzyyvxxy..xxy.",
  "vxxvvxxy....vy.",
  "vxxxxxxy....vy.",
  "vxxxxxxxv..vxy.",
  "vxxxxxyyyyyyyy.",
  ".vxxxxy........",
  "..vxxxy........",
  "..vxxxy........",
  ".vxxxxvvvvvvvv.",
  "vxxxy..xxxxxxxy",
  "vxxy....vxzzyxy",
  "vxxy....vxzyyvy",
  "vxxxv..vxxxvvxy",
  "yyyyyyyyyyyyyyy",
]);

/** a mouse's head, face on, for the cheese's hover, drawn the way the
 *  pipes' ghost is: white, shaded down its right in the light's palest, tall
 *  black eyes. Two round ears with their insides in the light, a blush in
 *  the light on each cheek, its face narrowing to a nose in the light's
 *  deep shade — and outlined, as the ghost isn't, so it shows on the
 *  cheese (the ghost's on the dark). `blink` is drawn over it: the top of
 *  each eye white, so they're shut. */
const MOUSE = {
  head: [
    ".ccc...ccc.",
    "cnxxc.cxxvc",
    "cnxxcccxxvc",
    ".cnnnnnnvc.",
    ".cnknnnkvc.",
    ".cnknnnkvc.",
    ".cxnnnnnxc.",
    "..cnnynvc..",
    "...ccccc...",
  ],
  blink: ["...........", "...........", "...........", "...........", "...n...n..."],
};

/** the cheese's hover: a mouse climbs up out of one of its three holes
 *  (the top arm's, the middle arm's, the bottom arm's) — each a `spot`, one
 *  picked at random each time. It shows only above the hole's bottom edge,
 *  so it comes up out of the hole a row at a time, its chin on that edge
 *  once it's up, its face over the hole. */
function mice(): FxPiece[] {
  const head = sprite(MOUSE.head);
  const h = MOUSE.head.length;
  // each hole's bottom edge, and the head's left edge, its nose (column 5)
  // over the hole's middle
  const at = [
    { x: -1, edge: 6 },
    { x: 4, edge: 14 },
    { x: 0, edge: 23 },
  ];
  return at.map(({ x, edge }, spot) => ({
    kind: "mouse",
    ...head,
    alt: MOUSE.blink,
    x,
    y: edge - h,
    spot,
    clip: { x: x - 2, y: edge - h - 4, w: MOUSE.head[0].length + 4, h: h + 4 },
  }));
}

export const CHEESE: Candidate = {
  id: "cheese",
  name: "Cheese",
  art: cheese,
  // hovered, a mouse climbs up out of one of its holes at random, sniffs,
  // blinks and drops back in
  fx: { name: "mouse", over: mice(), ms: 1250, back: 200 },
};

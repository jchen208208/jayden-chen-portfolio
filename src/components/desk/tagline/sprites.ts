/**
 * What brings the hero's subtitle in: a paper plane, a tennis ball and a cat,
 * as letter grids at the name's scale. `H G S` are the name's greys, `v w x y
 * z` the theme's light from pale to bronze, `n` near-white and `k` near-black.
 *
 * Imports only the drawing kit, so a plain script can draw it out for a look.
 */
import { Grid, poly } from "../name/raster";

/* ── the paper plane ───────────────────────────────────────────────────────── */

/** how many ways it can face; each is drawn afresh from its shape rather than
 *  turned as a picture, so its pixels stay square */
export const HEADINGS = 16;
/** its box, art px — square, and it's centred in it, whichever way it faces */
export const PLANE = 13;

type Pt = readonly [number, number];
const NOSE: Pt = [6.5, 0];
/** a folded dart from above, nose to the right: a wing in the light, a wing in
 *  shade, and the fold between them standing up out of the notch at its tail */
const FACES: { ink: string; pts: Pt[] }[] = [
  { ink: "H", pts: [NOSE, [-5.6, -5.4], [-3.2, 0]] },
  { ink: "S", pts: [NOSE, [-3.2, 0], [-5.6, 5.4]] },
  { ink: "G", pts: [NOSE, [-6.2, -1.3], [-6.2, 1.1]] },
];

/** the plane facing `heading` sixteenths of a turn clockwise from the right */
function plane(heading: number): string[] {
  const a = (heading / HEADINGS) * 2 * Math.PI;
  const turn = ([x, y]: Pt): Pt => [
    PLANE / 2 + x * Math.cos(a) - y * Math.sin(a),
    PLANE / 2 + x * Math.sin(a) + y * Math.cos(a),
  ];
  const g = new Grid(PLANE, PLANE);
  for (const { ink, pts } of FACES) g.fill(poly(pts.map(turn)), ink);
  return g.rows();
}

/* ── the tennis ball ───────────────────────────────────────────────────────── */

export const BALL = 6;
const BALL_UP = [".xxxx.", "nxxxxn", "xnxxnx", "xnxxnx", "nxxxxn", ".yyyy."];
const BALL_SIDE = [".nxxn.", "xxnnxx", "xxxxxx", "xxxxxx", "xxnnxx", ".nyyn."];
/** as it lands: a row shorter, a pixel wider each side */
const BALL_FLAT = ["........", ".xxxxxx.", "xnxxxxnx", "xxnxxnxx", "xnxxxxnx", ".yyyyyy."];

/* ── the cat ───────────────────────────────────────────────────────────────── */

/** its box, art px: every pose is drawn in it, standing on its bottom edge */
export const CAT = { w: 15, h: 9 };

const HEAD_UP = ["..........x...x", "..........xx.xx", "..........xxxxx", "..........xkxkx"];
const cat = (tail: string[], head: string[], body: string[]) => {
  const g = new Grid(CAT.w, CAT.h);
  g.stamp(tail, 0, 0);
  g.stamp(body, 0, CAT.h - body.length);
  g.stamp(head, 0, 0);
  return g.rows();
};
const TAIL_UP = [".y", "xy", "x.", "xx"];
const TAIL_BACK = ["", "", "yy", ".xx"];
const TAIL_TIP = ["y..", "yx.", ".x.", ".xx"];
const TORSO = [".xxxxxxxxxvvkvv", ".xyxxyxxyxxvvv.", ".xxxxxxxxxxx..."];
const LEGS_A = [".x.y....x.y....", ".x..y...x..y..."];
const LEGS_B = [".yx.....yx.....", ".yx.....yx....."];

const CAT_POSES = {
  walkA: cat(TAIL_UP, HEAD_UP, [...TORSO, ...LEGS_A]),
  walkB: cat(TAIL_UP, HEAD_UP, [...TORSO, ...LEGS_B]),
  swishA: cat(TAIL_BACK, HEAD_UP, [...TORSO, ...LEGS_B]),
  swishB: cat(TAIL_TIP, HEAD_UP, [...TORSO, ...LEGS_B]),
  // rump up, front paws out flat
  stretch: [
    "yy.............",
    ".y.............",
    ".xx............",
    ".xxxxx.........",
    ".xxyxxxx..x...x",
    ".xxxxyxxxxxx.xx",
    ".xy..xxxxxxxxxx",
    ".xy....xxxvkvkv",
    ".xy.....vvvvvv.",
  ],
  // napping in a loaf, paws tucked in and eyes shut, its head up: lying down
  // it read as a fish. Breathing out, then in
  sleepA: [
    "...............",
    "...............",
    "..........x...x",
    "..........xx.xx",
    "...xxxxxx.xxxxx",
    "..xxyxxyxxxyxyx",
    ".xxxyxxyxxvvkvv",
    ".xxxxxxxxxxvvv.",
    ".yyyyyyyyyxx...",
  ],
  sleepB: [
    "...............",
    "...............",
    "..........x...x",
    "....xxxx..xx.xx",
    "..xxxxxxxxxxxxx",
    "..xxyxxyxxxyxyx",
    ".xxxyxxyxxvvkvv",
    ".xxxxxxxxxxvvv.",
    ".yyyyyyyyyxx...",
  ],
} satisfies Record<string, string[]>;

/* ── all of them, by name ──────────────────────────────────────────────────── */

export type SpriteId = `plane${number}` | "ballUp" | "ballSide" | "ballFlat" | keyof typeof CAT_POSES;

export const SPRITES: Record<string, string[]> = {
  ...Object.fromEntries(Array.from({ length: HEADINGS }, (_, i) => [`plane${i}`, plane(i)])),
  ballUp: BALL_UP,
  ballSide: BALL_SIDE,
  ballFlat: BALL_FLAT,
  ...CAT_POSES,
};

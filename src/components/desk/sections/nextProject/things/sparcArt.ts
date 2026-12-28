import { Sheet, box, either, limb, oval, rounded } from "./kit";

/** SPARC's box, its eight lights, the sensor that sees the hand,
 *  and the hand. */

export const DEVICE = { w: 110, h: 78 };

/** `lights`: how brightly each of the eight's lit, 0 to 2 */
export function device(lights: readonly number[] = [], g = new Sheet(DEVICE.w, DEVICE.h)) {
  // its switch, on its side, and its side below its front
  g.over(box(0, 34, 6, 13), "c", "m", "b").rect(1, 40, 4, 1, "k");
  g.over(rounded(3, 7, 106, 71, 12), "k", "b", "c");
  const front = rounded(3, 0, 106, 70, 12);
  g.over(front, "e").tint(front, (i, j) => j < 3 && i > 13 && i < 98 && "c");
  // its lights, in their slot, each on a pad of its own
  g.shape(box(14, 11, 84, 22), "k", "k", "b");
  for (let n = 0; n < 8; n++) {
    const lit = lights[n] ?? 0;
    const x = 18 + n * 10;
    g.rect(x + 1, 13, 1, 1, "b").rect(x + 4, 13, 1, 1, "b").rect(x + 1, 31, 1, 1, "b").rect(x + 4, 31, 1, 1, "b");
    if (lit > 1) g.rect(x - 1, 14, 8, 17, "z");
    g.over(box(x, 15, 6, 15), lit ? "x" : "m", lit ? "v" : "a", lit ? "y" : "b");
    if (lit > 1) g.rect(x + 1, 16, 4, 12, "v").rect(x + 1, 18, 4, 8, "n");
    else if (lit) g.rect(x + 2, 18, 2, 8, "w");
    else g.rect(x + 2, 18, 2, 8, "b");
  }
  // the sensor's board, seen through its window
  g.shape(box(37, 41, 38, 21), "k", "k", "b").over(box(40, 44, 32, 15), "c", "b", "k");
  g.over(box(50, 46, 12, 7), "k", "b", "k").rect(53, 48, 3, 3, "a").rect(54, 49, 1, 1, "k").rect(58, 48, 2, 3, "b");
  for (let n = 0; n < 6; n++) g.rect(43 + n * 5, 56, 2, 2, "m").set(43 + n * 5, 56, "a");
  g.rect(42, 46, 3, 3, "k").rect(67, 46, 3, 3, "k").rect(46, 50, 2, 3, "m").rect(65, 51, 2, 2, "m");
  // what holds its front on
  for (const [x, y] of [[9, 9], [101, 9], [9, 58], [101, 58]]) g.shape(oval(x + 0.5, y + 0.5, 2.6), "b", "m", "k").rect(x - 1, y, 3, 1, "k");
  return g;
}

export const HAND = { w: 78 };
/** its fingers, from the first to the little one: each one's knuckle, where its tip is
 *  from there, how fat it is, which way it's bent, and how far that tip goes as it
 *  leans */
const FINGERS = [
  { x: 25, y: 34, to: [-6.5, -18], fat: 6, bend: -1.6, leans: 3 },
  { x: 35, y: 31, to: [-2, -21], fat: 6.2, bend: -1, leans: 6.5 },
  { x: 46, y: 32, to: [3.5, -18], fat: 6, bend: 0.8, leans: 6 },
  { x: 54, y: 38, to: [9, -12], fat: 5.4, bend: 1.4, leans: 4.5 },
] as const;
const LINE = 1.4;
/** a cartoon's hand, in a glove, palm down on what it goes past: it's the back of it
 *  that's seen. `long`: from its fingertips to as far down as its sleeve's seen;
 *  `lean`: how far its fingers are behind it, -1 to 1 (over to the right) */
export function hand(long = 72, lean = 0, g = new Sheet(HAND.w, long)) {
  const fingers = FINGERS.map(({ x, y, to, fat, bend, leans }) => {
    const [dx, dy] = [to[0] + lean * leans, to[1] + Math.abs(lean) * 1.5];
    return [[x, y, fat + 0.4], [x + dx * 0.5 + bend - lean * 1.2, y + dy * 0.52, fat + 0.2], [x + dx, y + dy, fat]] as const;
  });
  const thumb = [[27, 51, 7.4], [15, 47 - lean, 6.4], [8 + lean * 1.5, 38.5 - lean, 5.8]] as const;
  const back = [[31, 42, 13], [47, 43, 12.4], [39, 49, 13], [31, 42, 13]] as const;
  const parts = [thumb, back, ...fingers];
  const fatter = (one: readonly (readonly [number, number, number])[], more: number) => limb(one.map(([x, y, half]) => [x, y, half + more] as const));
  for (const one of parts) g.shape(fatter(one, LINE), "k", "k", "k");
  const glove = either(...parts.map((one) => fatter(one, 0)));
  g.shape(glove, "a", "n", "m");
  // rounder on its right, and at its foot
  const palm = fatter(back, 0);
  g.tint(palm, (i, j) => j > 38 && ((i - 35) / 21) ** 2 + ((j - 39) / 19) ** 2 > 1 && "m");
  // where its fingers part, and the three lines on its back
  for (const [n, y] of [[0, 28], [1, 27], [2, 31]] as const) g.rect((FINGERS[n].x + FINGERS[n + 1].x) / 2 + lean, y, 1, 6, "k");
  for (const [x, y] of [[29, 41], [38, 39], [47, 41]]) g.rect(x + lean * 0.8, y, 2, 8, "k");
  // its sleeve goes off down to the right, and its cuff's fat and round
  const arm = (more: number) => limb([[40, 74, 11 + more], [40 + (long - 66) * 0.22, long + 14, 11 + more]]);
  g.shape(arm(LINE), "k", "k", "k").shape(arm(0), "e", "c", "c");
  return g.shape(rounded(21, 58, 38, 13, 6), "k", "k", "k").shape(rounded(23, 60, 34, 9, 4), "x", "v", "y");
}

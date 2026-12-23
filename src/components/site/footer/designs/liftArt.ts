/** The Lift's lobby (`liftScene.ts`), in the desk's greys. */

import { Grid } from "../cast/grid";

/** the doorway: its frame, and the opening in it */
export const LIFT_W = 66;
export const LIFT_H = 100;
export const OPENING = { x: 8, y: 28, w: 50, h: 72 } as const;
/** the dial over it: the needle's foot, and how long it is */
export const DIAL = { x: 33, y: 18, r: 12 } as const;
export const FLOORS = 4;
/** the needle's angle at a floor: from left, round over the top, to right */
export const needleAt = (n: number) => Math.PI * (1.08 + (0.84 * n) / FLOORS);

export const FRAME = (() => {
  const g = new Grid(LIFT_W, LIFT_H);
  // the dial's half-round plate, a mark at each floor
  g.shape((x, y) => y <= DIAL.y + 3 && (x - DIAL.x) ** 2 + (y - DIAL.y) ** 2 <= 17.4 ** 2, "e");
  g.shape((x, y) => y <= DIAL.y + 1 && (x - DIAL.x) ** 2 + (y - DIAL.y) ** 2 <= 14.4 ** 2, "k", "b", "a");
  for (let n = 0; n <= FLOORS; n++) {
    const a = needleAt(n);
    g.rect(Math.round(DIAL.x + Math.cos(a) * 12), Math.round(DIAL.y + Math.sin(a) * 12), 1, 2, n ? "m" : "x");
  }
  // the frame: a lintel with a keystone, two posts, their feet
  g.box(0, 21, LIFT_W, 7, "e", { cut: 1 }).rect(4, 24, LIFT_W - 8, 1, "c");
  g.box(1, 28, 7, LIFT_H - 28, "e").box(LIFT_W - 8, 28, 7, LIFT_H - 28, "e");
  g.rect(4, 32, 1, LIFT_H - 42, "c").rect(LIFT_W - 5, 32, 1, LIFT_H - 42, "c");
  g.box(0, LIFT_H - 6, 9, 6, "e").box(LIFT_W - 9, LIFT_H - 6, 9, 6, "e");
  return g.rows();
})();

/** the car: a lit ceiling, panelled walls, a rail */
export const CAR = (() => {
  const { w, h } = OPENING;
  const g = new Grid(w, h).rect(0, 0, w, h, "k").rect(3, 3, w - 6, h - 9, "c");
  for (let x = 14; x < w - 6; x += 11) g.rect(x, 3, 1, h - 9, "k");
  g.rect(12, 0, w - 24, 2, "x").rect(14, 0, w - 28, 1, "n").rect(3, 36, w - 6, 1, "a").rect(3, 37, w - 6, 2, "b");
  return g.rect(0, h - 6, w, 6, "e").rect(0, h - 6, w, 1, "b").rows();
})();

/** a door; the other's its mirror image */
export const LEAF_W = OPENING.w / 2;
const leaf = new Grid(LEAF_W, OPENING.h).box(0, 0, LEAF_W, OPENING.h, "e").box(4, 5, 16, 27, "c", { lit: "b", dim: "a" }).box(4, 37, 16, 30, "c", { lit: "b", dim: "a" });
// a fan let into the upper panel, a diamond into the lower
leaf.put(8, 13, ["...aa...", "..a..a..", ".a.aa.a.", "a.a..a.a", "..a..a.."]).put(9, 48, ["..aa..", ".a..a.", "a.mm.a", ".a..a.", "..aa.."]);
export const LEAF_L = leaf.rows();
export const LEAF_R = LEAF_L.map((r) => [...r].reverse().join(""));

/** the call button's plate */
export const PANEL_W = 11;
export const PANEL = new Grid(PANEL_W, 20).box(0, 0, PANEL_W, 20, "e", { cut: 1 }).box(2, 4, 7, 7, "k", { lit: "b", dim: "a" }).put(3, 13, ["..m..", ".mmm.", "mmmmm"]).rows();

/** the directory: a frame, a heading's strip, a line under each entry */
export const BOARD_W = 88;
export const BOARD_H = 62;
export const BOARD_HEAD = 12;
export const BOARD_ROW = 11;
export const BOARD = (() => {
  const g = new Grid(BOARD_W, BOARD_H).box(0, 0, BOARD_W, BOARD_H, "e", { cut: 1 }).box(3, 3, BOARD_W - 6, BOARD_H - 6, "k", { lit: "b", dim: "a" });
  g.rect(4, 4, BOARD_W - 8, BOARD_HEAD - 3, "c");
  for (const [x, y] of [[1, 1], [BOARD_W - 2, 1], [1, BOARD_H - 2], [BOARD_W - 2, BOARD_H - 2]] as const) g.set(x, y, "k");
  return g.rows();
})();

/** something to sit on under it */
export const SEAT_W = 58;
export const SEAT = (() => {
  const g = new Grid(SEAT_W, 30);
  g.box(5, 0, SEAT_W - 10, 18, "e", { cut: 2 });
  for (const x of [20, 37]) g.rect(x, 2, 1, 14, "c").set(x, 6, "k").set(x, 11, "k");
  g.box(3, 14, SEAT_W - 6, 9, "m", { cut: 1 }).rect(28, 15, 1, 7, "b");
  g.box(0, 9, 7, 16, "e", { cut: 1 }).box(SEAT_W - 7, 9, 7, 16, "e", { cut: 1 });
  return g.rect(3, 25, 4, 5, "b").rect(SEAT_W - 7, 25, 4, 5, "b").rect(3, 25, 1, 5, "a").rect(SEAT_W - 7, 25, 1, 5, "a").rows();
})();

/** the plant by it */
export const PLANT = [
  "..........aa......",
  "...aa....aem......",
  "..aeem..aeeb..aa..",
  "..aeeem.aeb..aemb.",
  "...beeemaeb.aeeb..",
  "....bbeemeb.aeb...",
  ".aaa..beeem.eb....",
  "aeeem..beeemb.aaa.",
  ".beeem..meebaaeeem",
  "..bbeem.meeaeeebb.",
  "....beemmeeeebb...",
  "......beeeebb.....",
  ".......meeb.......",
  "........mb........",
  "........mb........",
  "...aaaaaaaaaaaa...",
  "...aeeeeeeeeeeb...",
  "...bbbbbbbbbbbb...",
  "....aeeeeeeeeb....",
  "....aeemeeeeeb....",
  "....aeemeeeeeb....",
  ".....aeemeeeb.....",
  ".....aeemeeeb.....",
  ".....aeeeeeeb.....",
  "......bbbbbb......",
];

/** the lamp hung from the line */
export const LAMP = [
  "........a........",
  "........b........",
  "........a........",
  "........b........",
  "........a........",
  "........b........",
  ".......aab.......",
  "......aeeeb......",
  "....aaeeeeebb....",
  "..aaeemeeeeeebb..",
  ".aeeemeeeeeeeeeb.",
  "abbbbbbbbbbbbbbbb",
  "....yxnnnnnxy....",
  ".....yxnnnxy.....",
  "......zyyyz......",
];

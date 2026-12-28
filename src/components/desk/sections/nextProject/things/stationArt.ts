import { Sheet, box, inside, oval, rounded, without } from "./kit";

/** C-Space's station, and the card that's tapped on it. */

/** (its box is that wide, and then there's the card) */
export const BOX = 108;
export const STATION = { w: 134, h: 71 };

/** `card`: how far it's come from where it stands to where it's tapped, 0 to 1, and
 *  `lit`: whether it's been read */
export function station(card = 0, lit = false, g = new Sheet(STATION.w, STATION.h)) {
  const front = rounded(0, 0, BOX, STATION.h, 5);
  g.over(front, "e").tint(front, (i, j) => j < 3 && i > 6 && i < 102 && "c");
  for (const [x, y] of [[6, 6], [101, 6], [6, 64], [101, 64]]) g.shape(oval(x + 0.5, y + 0.5, 2.6), "b", "m", "k").rect(x - 1, y, 3, 1, "k");
  // its screen: what's next, or that it's been read
  g.shape(box(30, 8, 48, 22), "k", "k", "b").rect(33, 11, 42, 16, lit ? "y" : "s");
  if (lit) g.put(48, 12, TICK);
  else {
    for (const [x, y, w, ink] of [[36, 13, 11, "x"], [49, 13, 7, "x"], [58, 13, 13, "x"], [36, 18, 6, "y"], [44, 18, 15, "y"], [36, 23, 22, "z"]] as const) g.rect(x, y, w, 2, ink);
    g.rect(70, 22, 2, 3, "x");
  }
  // two little ones, for the time and the sets
  for (const x of [12, 83]) g.shape(box(x, 11, 14, 12), "k", "k", "b").rect(x + 3, 14, 8, 1, "m").rect(x + 3, 17, 5, 1, "b").rect(x + 3, 20, 7, 1, "b");
  // back, how many, and ok
  g.over(oval(15, 50, 5.6), "m", "a", "b").over(oval(60, 50, 5.6), "m", "a", "b");
  g.over(oval(37.5, 48, 13), "k", "c", "b").over(oval(37.5, 47, 11.4), "c", "m", "k").over(oval(37.5, 47, 8.4), "m", "a", "b").rect(37, 40, 2, 5, "k");
  for (const [x, y] of [[23, 55], [26, 38], [50, 38], [53, 55]]) g.set(x, y, "m");
  // where it's tapped
  const pad = rounded(72, 34, 31, 28, 4);
  g.shape(without(pad, rounded(74, 36, 27, 24, 3)), lit ? "x" : "m", lit ? "v" : "a", lit ? "y" : "m");
  for (const [n, r] of [4.5, 9, 13.5].entries()) g.shape(inside(without(oval(79, 56, r + 1), oval(79, 56, r - 1)), (i, j) => i >= 79 && j < 56), lit ? "x" : n ? "m" : "a", lit ? "x" : "a", lit ? "x" : "m");
  g.rect(78, 55, 3, 3, lit ? "x" : "a");
  // the card: it stands against its side till it's wanted
  const [x, y] = [Math.round(109 - card * 32), Math.round(29 + card * 4 - Math.sin(Math.PI * Math.min(1, card)) * 7)];
  const own = rounded(x, y, 24, card > 0.02 ? 34 : 42, 3);
  g.over(own, "x", "v", "y").rect(x + 4, y + 5, 7, 6, "n").rect(x + 6, y + 5, 1, 6, "y").rect(x + 4, y + 8, 7, 1, "y");
  return g.rect(x + 4, y + 16, 15, 2, "y").rect(x + 4, y + 21, 10, 2, "y").rect(x + 4, y + 26, 13, 1, "z").rect(x + 16, y + 6, 3, 3, "w");
}
const TICK = ["............", ".........nn.", "........nnn.", ".......nnn..", ".nn...nnn...", ".nnn.nnn....", "..nnnnn.....", "...nnn......", "....n......."];

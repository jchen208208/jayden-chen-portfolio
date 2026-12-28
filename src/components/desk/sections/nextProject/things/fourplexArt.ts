import { Sheet, box, chipped, oval } from "./kit";

/** Suplex's little fourplex, and a plan of it. */

export const FOURPLEX = { w: 92, h: 99 };
const DOOR = { x: 38, y: 71, w: 16, h: 28 };

/** `lit`: how many of its windows are */
export function fourplex(lit = 2, g = new Sheet(FOURPLEX.w, FOURPLEX.h)) {
  const [x, w, y, foot] = [8, 76, 9, FOURPLEX.h];
  // its chimney, its walls, and the boards down them
  g.over(box(60, 0, 12, 10), "c", "m", "b").rect(58, 0, 16, 3, "c").rect(58, 0, 16, 1, "a");
  const walls = box(x, y, w, foot - y);
  g.over(walls, "e").tint(walls, (i) => (i - x) % 5 === 0 && "k");
  // its middle's brick, and stands out a little
  const middle = box(33, y, 26, foot - y);
  g.over(middle, "c", "b", "k").tint(middle, (i, j) => ((j - y) % 4 === 0 || (i + (Math.floor((j - y) / 4) % 2) * 4) % 8 === 0) && "e");
  // its roof's edge, and what's between its floors
  g.over(box(x - 4, y, w + 8, 6), "c").rect(x - 3, y + 4, w + 6, 1, "e").over(box(x - 1, 54, w + 2, 4), "c", "m", "b");
  // two homes on each floor, and the stairs between them
  ([[13, 22], [63, 22], [63, 66], [13, 66]] as const).forEach(([a, b], n) => {
    const on = n < lit;
    g.over(box(a - 1, b - 1, 18, 25), "c", "m", "b").rect(a, b, 16, 23, on ? "x" : "k");
    if (on) g.rect(a, b, 16, 4, "v").rect(a, b + 4, 2, 19, "w").rect(a + 10, b + 14, 5, 9, "y").rect(a + 11, b + 12, 3, 2, "y");
    else g.rect(a + 2, b + 2, 3, 6, "e");
    g.rect(a + 7, b, 2, 23, on ? "z" : "c").rect(a, b + 11, 16, 1, on ? "z" : "c");
    g.over(box(a - 2, b + 23, 20, 3), "m", "a", "b");
  });
  g.over(box(39, 23, 14, 23), "c", "m", "b").rect(40, 24, 12, 21, lit > 3 ? "x" : "k").rect(45, 24, 2, 21, lit > 3 ? "z" : "c").rect(40, 34, 12, 1, lit > 3 ? "z" : "c");
  if (lit > 3) g.rect(40, 24, 5, 2, "v").rect(47, 24, 5, 2, "v");
  // its door, and a light over it
  const d = DOOR;
  g.over(box(d.x - 2, d.y - 2, d.w + 4, d.h + 2), "m", "a", "b").shape(box(d.x, d.y, d.w, d.h), "e", "b", "k");
  for (const b of [3, 15]) g.shape(box(d.x + 3, d.y + b, d.w - 6, 9), "k", "k", "b");
  g.rect(d.x + d.w - 3, d.y + 15, 1, 3, "x");
  return g.over(chipped(32, 63, 28, 6, 1), "c", "a", "b").over(oval(46, 70, 2.6), "x", "v", "y");
}

export const ROLL = { w: 13, h: 66 };
/** a plan, rolled up and stood on end */
export function roll(g = new Sheet(ROLL.w, ROLL.h, 2)) {
  g.over(box(1, 3, 11, 61), "y", "v", "z").rect(2, 4, 2, 59, "x").rect(4, 4, 1, 59, "w").rect(9, 4, 2, 59, "z");
  // its ends, wound round
  g.over(oval(6.5, 3.5, 6, 3.4), "x", "v", "y").shape(oval(6.5, 3.5, 3.4, 1.8), "z", "z", "z").rect(6, 3, 2, 1, "k");
  g.shape(oval(6.5, 63, 5.5, 2.6), "z", "y", "z").rect(2, 60, 8, 2, "y");
  // what it's held with
  return g.rect(1, 30, 11, 4, "e").rect(1, 30, 11, 1, "a").rect(1, 33, 11, 1, "k");
}

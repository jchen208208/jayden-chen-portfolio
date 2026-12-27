/**
 * The tennis gear: a racket and a cap to hang up, shoes, a can of balls and a
 * bottle for a shelf, and a ball. Drawn as the awards are (`awardArt.ts`), in
 * the desk's greys, so the awards are what's lit; of all this only the balls
 * are in the light. What each does when it's hovered is in `moves.ts`, and what
 * it takes here is how far into that it is. No React in here, so Node can draw
 * it out.
 */

import { Grid } from "../../../pixel/grid";
import { box, oval, turned, without, type Inside } from "../../awardShapes";
import { ball } from "../../tennisArt";

const and =
  (a: Inside, b: Inside): Inside =>
  (i, j) =>
    a(i, j) && b(i, j);
const or =
  (...all: Inside[]): Inside =>
  (i, j) =>
    all.some((on) => on(i, j));

type Point = readonly [x: number, y: number];

/** the shape between corners */
const poly =
  (...points: readonly Point[]): Inside =>
  (i, j) => {
    const [x, y] = [i + 0.5, j + 0.5];
    let inside = false;
    points.forEach(([px, py], k) => {
      const [qx, qy] = points[(k + 1) % points.length];
      if (py > y !== qy > y && x < ((qx - px) * (y - py)) / (qy - py) + px) inside = !inside;
    });
    return inside;
  };

/** a ball in the light, brighter than an award's is */
const LIT_BALL: Record<string, string> = { A: "n", M: "x", C: "y", B: "y" };
function litBall(g: Grid, cx: number, cy: number, r: number, spin = 0) {
  const own = new Grid(g.w, g.h, g.top, g.side);
  ball(own, cx, cy, r, spin);
  return g.put(-g.side, -g.top, own.rows().map((row) => [...row].map((l) => LIT_BALL[l] ?? l).join("")));
}

/* ── hung up ───────────────────────────────────────────────────────────────── */

/** a racket, drawn where `at` says a pixel is on it: across from the line down
 *  its middle, and down from its top */
function drawRacket(g: Grid, at: (x: number, y: number) => Point, strings: Inside) {
  const on = (part: (a: number, b: number) => boolean): Inside => (i, j) => part(...at(i + 0.5, j + 0.5));
  const head = (by: number) => on((a, b) => (a / (26.5 - by)) ** 2 + ((b - 33) / (33 - by)) ** 2 <= 1);
  g.shape(and(head(3), strings), "d", "d", "d");
  /** how far out its arms are, closing from the head's sides onto the shaft */
  const out = (b: number) => {
    const t = Math.min(1, Math.max(0, (b - 53) / 35));
    return 21 * (2 * t ** 3 - 3 * t ** 2 + 1) - 23 * (t ** 3 - 2 * t ** 2 + t) + 3.9 * (3 * t ** 2 - 2 * t ** 3);
  };
  const arms = on((a, b) => b > 53 && b < 97 && Math.abs(a) < out(b) && Math.abs(a) > out(b) - 4.9);
  const frame = or(without(head(0), head(4.4)), without(arms, head(2)));
  g.over(frame, "e").tint(frame, (i, j) => {
    const [a, b] = at(i + 0.5, j + 0.5);
    // a mark at each shoulder, and the light down the shaft
    if (b < 33 && Math.abs(Math.atan2(33 - b, Math.abs(a)) - 0.95) < 0.13) return "m";
    return b > 84 && Math.abs(a) < 1 ? "c" : undefined;
  });
  // the grip, wrapped, the collar over its end, and its butt
  const wrap = on((a, b) => b > 95 && b < 132 && Math.abs(a) < 5);
  g.over(wrap, "c").tint(wrap, (i, j) => {
    const [a, b] = at(i + 0.5, j + 0.5);
    return (((b + a * 0.55) % 6) + 6) % 6 < 1.5 ? "k" : undefined;
  });
  g.over(on((a, b) => b > 93 && b < 97 && Math.abs(a) < 6), "e");
  return g.over(on((a, b) => b > 130 && b < 136 && Math.abs(a) < 6 + Math.min(1, (b - 130) / 3)), "e");
}

/** the racket, head up. Hit, its strings ripple out from the middle: `ring` is
 *  how far that's got, and `off` how far it's knocked to one side */
export function racket(ring = 0, off = 0, g = new Grid(54, 136)) {
  const strings: Inside = (i, j) => (i - off + 1) % 4 === 0 || (j + 1) % 4 === 0;
  drawRacket(g, (x, y) => [x - off - 27, y], strings);
  if (!ring) return g;
  const far = (i: number, j: number) => Math.hypot(i + 0.5 - off - 27, (j + 0.5 - 33) * 0.8);
  const inHead: Inside = (i, j) => ((i + 0.5 - off - 27) / 22) ** 2 + ((j + 0.5 - 33) / 28.6) ** 2 <= 1;
  const at = (from: number, to: number): Inside => (i, j) => strings(i, j) && inHead(i, j) && far(i, j) >= from && far(i, j) < to;
  return g.shape(at(ring - 7, ring - 3), "y", "y", "y").shape(at(ring - 3, ring), "x", "x", "x");
}

/** the cap, its peak to the right, tipped `up` */
export function cap(up = 0, onto = new Grid(48, 28)) {
  const g = new Grid(48, 28);
  // the crown: round at the back, up tall at the front
  const crown = poly([1, 23], [0.6, 17], [2, 12], [5, 7.4], [9, 4.2], [14, 2.2], [20, 1.4], [25, 2], [28.4, 4.4], [30.6, 8.4], [32, 14], [32.6, 23]);
  /** its seams, curving out from the button on top: how far across it one is, `j` down */
  const seam = (far: number, j: number) => 19 + far * Math.sin((Math.min(1, (j - 1) / 21) * Math.PI) / 2) ** 0.8;
  g.over(crown, "e").tint(crown, (i, j) => {
    if (i === Math.floor(seam(-11, j)) || i === Math.floor(seam(5, j))) return "k";
    // the front panel, and the holes for air at the back
    if (i > seam(5, j)) return "c";
    return (i === 13 || i === 20) && j === 8 ? "k" : undefined;
  });
  // the gap at the back, over its strap
  g.shape(and(oval(4.5, 20, 5, 5), (i, j) => i > 0 && j < 20), "k", "k", "k").rect(1, 20, 9, 2, "c");
  // a ball on its front
  g.shape(oval(27.5, 11.5, 2.6), "m", "m", "b");
  // the peak, out in front and curving down, its underside dark
  const top = (i: number) => 18.6 + 5.6 * Math.max(0, (i - 26) / 21) ** 1.9;
  const peak: Inside = (i, j) => i >= 24 && i < 48 && j + 0.5 > top(i) && j + 0.5 < top(i) + (i < 46 ? 4.8 : 3);
  g.over(peak, "c").tint(peak, (i, j) => (j + 0.5 > top(i) + 2.6 ? "k" : undefined)).over(box(17, 0, 5, 2), "c");
  return onto.put(0, -up, g.rows());
}

/* ── stood on a shelf ──────────────────────────────────────────────────────── */

/** one of the shoes, side on, its toe to the right */
function shoe(g: Grid, x: number, y: number) {
  const to = (...points: readonly Point[]) => poly(...points.map(([a, b]): Point => [a + x, b + y]));
  // its tongue, up behind the laces
  g.over(to([10, 7], [12, 0], [16, 0], [19, 5], [19, 8]), "c");
  const upper = to([1, 16], [0, 8], [0, 2], [3, 1], [5, 4], [9, 5.4], [13, 3], [16, 3], [24, 8], [29, 8], [33, 9.6], [35.4, 12], [36, 16]);
  g.over(upper, "e").tint(upper, (i, j) => {
    const [a, b] = [i - x, j - y];
    // the pad at its heel, its toecap, and the panel down its side
    if (a < 5 && b > 5) return a === 4 ? "k" : "c";
    if (a > 25 && b > 11 - (a - 26) * 0.4) return b < 12 - (a - 26) * 0.4 ? "k" : "c";
    const t = a + b * 0.8;
    return t > 17 && t < 24 && b > 6 ? "c" : (t > 16 && t <= 17) || (t >= 24 && t < 25) ? "k" : undefined;
  });
  // the laces, across the dark down its front
  for (let n = 0; n < 5; n++) {
    const [a, b] = [x + 13 + Math.round(n * 1.7), y + 3 + n];
    g.rect(a, b, 5, 1, n % 2 ? "k" : "a");
  }
  // the sole, thick, its tread under it
  const sole = to([0, 15], [36, 15], [37, 17], [36, 19], [35, 20], [1, 20], [0, 19]);
  g.over(sole, "b", "a", "c").tint(sole, (i, j) => (j - y === 18 ? "c" : j - y === 16 ? "m" : undefined));
}

/** the pair, side by side on one level, each `up` off it */
export function shoes(up: readonly [number, number] = [0, 0], g = new Grid(80, 21)) {
  shoe(g, 0, -up[0]);
  shoe(g, 41, -up[1]);
  return g;
}

/** a can of balls with its lid off, and the top one `up` out of it */
export function ballCan(up = 0, g = new Grid(19, 48)) {
  g.over(box(1, 2, 17, 46), "k", "a", "b");
  // (the back of its mouth's behind that)
  if (up) g.over(oval(9.5, 2.5, 9.5, 2.6), "k", "c", "c");
  litBall(g, 9.5, 12 - up, 7, 0.4 + up * 0.1);
  litBall(g, 9.5, 26, 7, 2);
  // the label round it
  g.over(box(1, 33, 17, 13), "e").rect(4, 36, 11, 2, "m").rect(4, 40, 8, 1, "b").rect(4, 42, 10, 1, "b");
  g.over(box(0, 45, 19, 3), "c");
  // its mouth, open
  if (!up) g.over(oval(9.5, 2.5, 9.5, 2.6), "c").shape(oval(9.5, 2.5, 7.6, 1.5), "k", "k", "k");
  else if (up > 9) g.rect(1, 3, 17, 1, "a").rect(2, 4, 15, 1, "b");
  // the light down its side
  return g.rect(3, 6, 1, 26, "a");
}

/** a sports bottle, and what's squeezed out of it: `out` of the way through that */
export function bottle(out = 0, g = new Grid(20, 42)) {
  for (let n = 0; out && n < 9; n++) {
    const t = out * 1.5 - n * 0.06;
    if (t <= 0 || t >= 1) continue;
    const [x, y] = [10 + (n % 2 ? 1 : -1) * (2 + (n % 5)) * 1.6 * t, 1 - 52 * t * (0.9 - t)];
    if (y < 11) g.rect(Math.round(x) - 1, Math.round(y) - 1, n % 3 ? 1 : 2, 2, n % 3 ? "x" : "v");
  }
  g.over(box(8, 0, 4, 4), "m").over(box(7, 3, 6, 4), "c");
  g.over(turned(10, 6, 6, (row) => 5 + 3.6 * Math.sqrt(row / 5)), "e");
  const body = turned(10, 13, 29, (row) => (row > 27 ? 8.6 : row > 8 && row < 15 ? 7.6 : row === 8 || row === 15 ? 8.6 : 9.6));
  g.over(body, "e").tint(body, (i, j) => {
    if (j > 21 && j < 28) return j % 2 ? "k" : undefined;
    return i === 4 ? "m" : i > 15 ? "k" : j > 30 && j < 37 ? "c" : undefined;
  });
  return g.over(box(0, 11, 20, 3), "c");
}

/** a ball by itself */
export const looseBall = (spin = 0.5, g = new Grid(45, 45)) => litBall(g, 22.5, 22.5, 22, spin);

/** all of it, as it is at rest */
export const GEAR = { racket: racket(), cap: cap(), shoes: shoes(), ballCan: ballCan(), bottle: bottle(), ball: looseBall() };
export type GearId = keyof typeof GEAR;

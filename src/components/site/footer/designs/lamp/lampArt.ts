/**
 * Lamplight's lamp: an anglepoise on the footer's shelf, in art pixels. Its
 * two arms never change length — where they go is worked out from where its
 * head has to be — and everything's drawn a whole pixel at a time.
 */

import { Grid } from "@/components/desk/pixel/grid";

/** screen px per art pixel: the souvenirs' shelf's, just over it */
export const PX = 2;
/** rows over the words for it to reach about in — and some over those, for its
 *  elbow while it's turned the other way — the rows the words have down to
 *  the shelf, and the shelf's own */
export const SPILL = 14;
export const OVER = 90;
export const WORDS = 115;
export const BOARD = 13;
/** the shelf's top edge */
export const FLOOR = OVER + WORDS;

/** the rows the post's top joint, and the head's, are at */
const SHOULDER = OVER - 4;
const HEAD = OVER - 74;
/** the lower one so much the shorter that its elbow stays down under the head,
 *  and it's the shade that's seen first */
const [LOWER, FORE] = [86, 142];
const DROP = SHOULDER - HEAD;
/** as far out as it goes, just short of straight */
const MOST = Math.sqrt((LOWER + FORE - 1.5) ** 2 - DROP ** 2);
/** any nearer its post than this and it's turning round to face the other
 *  way, on its foot, so it's seen more and more end on */
const TURN = 68;

type Point = { x: number; y: number };
export type Pose = { shoulder: Point; elbow: Point; head: Point };

/** how it stands with its head at `x`, for a post at `post` */
export function pose(post: number, x: number): Pose {
  const off = x - post;
  const out = Math.min(Math.max(Math.abs(off), TURN), MOST);
  const facing = Math.max(-1, Math.min(1, off / out));
  // two arms and the line between their ends: a triangle, its elbow up and back
  const far = Math.hypot(out, DROP);
  const along = (LOWER ** 2 - FORE ** 2 + far ** 2) / (2 * far);
  const up = Math.sqrt(Math.max(0, LOWER ** 2 - along ** 2));
  const [ux, uy] = [out / far, -DROP / far];
  return {
    shoulder: { x: post, y: SHOULDER },
    elbow: { x: Math.round(post + facing * (ux * along + uy * up)), y: Math.round(SHOULDER + uy * along - ux * up) },
    head: { x: Math.round(post + facing * out), y: HEAD },
  };
}

/* ── the shade ── */

/** its rim: rows under its joint, and half its width */
export const RIM = { y: 24, half: 26 } as const;
/** the light's half as wide again a row down, by this */
export const SPREAD = 0.4;
/** the chain hangs from its rim, this far along it */
export const CHAIN = { x: 15, long: 15 } as const;

const SHADE = { w: 76, h: 38, x: 38, y: 5 } as const;
const half = (v: number) => 6 + (RIM.half - 6) * Math.sqrt(1 - (1 - Math.max(0, Math.min(1, (v - 6) / (RIM.y - 6)))) ** 2);

/** the shade hanging `lean` degrees off straight (its rim to the left, if
 *  more than none), as it's drawn, so there's no turned pixel in it */
function shade(lean: number, lit: boolean): readonly string[] {
  const [sin, cos] = [Math.sin((lean * Math.PI) / 180), Math.cos((lean * Math.PI) / 180)];
  /** a pixel's place on the shade: along from its middle, down from its joint */
  const on = (inside: (u: number, v: number) => boolean) => (x: number, y: number) => {
    const [dx, dy] = [x - SHADE.x, y - SHADE.y];
    return inside(dx * cos + dy * sin, dy * cos - dx * sin);
  };
  const [hot, mid, low] = lit ? ["n", "v", "x"] : ["c", "c", "k"];
  return new Grid(SHADE.w, SHADE.h)
    .shape(on((u, v) => v > RIM.y && v <= RIM.y + 3 && Math.abs(u) <= 9 - (v - RIM.y)), mid, mid, low)
    .shape(on((u, v) => v > RIM.y && v <= RIM.y + 2 && Math.abs(u) <= 4), hot, hot, hot)
    .shape(on((u, v) => v >= -1 && v <= 8 && Math.abs(u) <= 3), "e")
    .shape(on((u, v) => v >= 6 && v <= RIM.y && Math.abs(u) <= half(v)), "e")
    // the rim turned up, and a gleam where the room's light catches it
    .shape(on((u, v) => v > RIM.y - 1 && v <= RIM.y && Math.abs(u) <= RIM.half), "b", "b", "b")
    .shape(on((u, v) => Math.abs(Math.hypot(u, (v - RIM.y) * 1.25) - RIM.half + 7) < 1 && u > -17 && u < -9 && v < RIM.y - 2), "m", "m", "m")
    .rows();
}
const shades = new Map<string, readonly string[]>();
export function shadeAt(lean: number, lit: boolean) {
  const l = Math.round(lean / 2) * 2;
  const key = `${l}${lit}`;
  if (!shades.has(key)) shades.set(key, shade(l, lit));
  return { rows: shades.get(key)!, x: SHADE.x, y: SHADE.y };
}

/* ── its post, arms and foot ── */

type Dot = (x: number, y: number, letter: string) => void;

/** an arm: a pair of rods, the upper in the light and the lower out of it */
function arm(dot: Dot, a: Point, b: Point) {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const steep = Math.abs(dy) > Math.abs(dx);
  const long = Math.max(Math.abs(dx), Math.abs(dy), 1);
  // as far apart across the arm however it leans
  const apart = Math.max(3, Math.round((3 * Math.hypot(dx, dy)) / long));
  for (let i = 0; i <= long; i++) {
    const x = Math.round(a.x + (dx * i) / long);
    const y = Math.round(a.y + (dy * i) / long);
    const from = -Math.floor(apart / 2);
    for (let k = 0; k <= apart; k++) {
      const letter = k === 0 ? "a" : k === apart ? "b" : "k";
      if (steep) dot(x + from + k, y, letter);
      else dot(x, y + from + k, letter);
    }
  }
}

const joint = (r: number) =>
  new Grid(r * 2 + 1, r * 2 + 1)
    .disc(r, r, r + 0.3, "e")
    .rect(r, r, 1, 1, "a")
    .rows();
const KNOB = joint(4);
const SMALL = joint(3);
/** the foot, and the collar the post stands in */
const FOOT = new Grid(27, 6).box(0, 2, 27, 4, "e", { cut: 1 }).box(9, 0, 9, 3, "e", { cut: 1 }).rows();

function put(dot: Dot, rows: readonly string[], x: number, y: number) {
  rows.forEach((row, j) => [...row].forEach((l, i) => l !== "." && dot(x + i, y + j, l)));
}

/** all of it but its light, its chain and what it stands on */
export function drawLamp(dot: Dot, { shoulder, elbow, head }: Pose, lean: number, lit: boolean) {
  for (let y = shoulder.y; y < FLOOR - 4; y++) ["a", "e", "e", "b"].forEach((l, i) => dot(shoulder.x - 2 + i, y, l));
  put(dot, FOOT, shoulder.x - 13, FLOOR - 6);
  arm(dot, shoulder, elbow);
  arm(dot, elbow, head);
  const s = shadeAt(lean, lit);
  put(dot, s.rows, head.x - s.x, head.y - s.y);
  put(dot, KNOB, shoulder.x - 4, shoulder.y - 4);
  put(dot, KNOB, elbow.x - 4, elbow.y - 4);
  put(dot, SMALL, head.x - 3, head.y - 3);
}

/** where its rim's middle is, for the light and the chain to come from */
export function rimAt(head: Point, lean: number) {
  const r = (lean * Math.PI) / 180;
  return { x: head.x - Math.sin(r) * RIM.y, y: head.y + Math.cos(r) * RIM.y };
}

/** how far off the middle its light's gone by `down` rows under the rim, and
 *  half how wide it is there */
export const lightAt = (lean: number, down: number) => ({
  x: -Math.tan((lean * Math.PI) / 180) * down,
  half: Math.round(RIM.half - 1 + SPREAD * down),
});

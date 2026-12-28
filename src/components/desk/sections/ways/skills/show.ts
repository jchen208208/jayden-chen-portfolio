import { clamp, easeInOut, share } from "../../passage/stage";
import type { Cut } from "./cuts";

/**
 * How the stickers get to their places in Skills. Whichever way it is, it's all
 * known beforehand (`Show`): where every sticker is, `t` ms in. So it can play by
 * itself or be scrolled through, and backwards too.
 */

/** a sticker, and where it ends up: its middle, px from the window's top left,
 *  how big, and how far it's turned, degrees */
export type Sticker = { group: number; x: number; y: number; w: number; h: number; turn: number };

export type Stage = {
  /** the window */
  w: number;
  h: number;
  /** how big everything is: 1's a big window */
  scale: number;
  stickers: readonly Sticker[];
  /** the page's own, and pictures of each */
  els: readonly HTMLElement[];
  cuts: readonly Cut[];
  /** what they look like till they've been peeled off, if they've a choice */
  look: Look;
  /** the groups' names' middles */
  names: readonly { x: number; y: number; w: number; h: number }[];
};

/** drawn in pixels, as the stickers round them are, or as they are on the page */
export type Look = "pixels" | "logos";

/** a corner that's come up and folded over: how much of the sticker has, 0 to 1,
 *  and which way that corner is from its middle, degrees round the sticker */
export type Curl = { by: number; corner: number };

/** where one is on the way: its middle, px, how far it's turned, how big, as a
 *  share of its own size, which of the others it's in front of (2's all of them),
 *  and how far off what's under it: 0's printed on it, 1 stuck to it and 2 as high
 *  up as they go */
export type Spot = {
  x: number;
  y: number;
  turn: number;
  size: number;
  over: 0 | 1 | 2;
  lift: number;
  curl?: Curl;
  /** how much of it's still part of the picture of what they come on, 0 to 1,
   *  and how much it still looks as it did there (`Show.there`) */
  flat?: number;
  before?: number;
};

/** what they look like where they start: one as it's stuck there, others lying
 *  over its edges and all, and its middle on that, px; and by itself */
export type There = { patch: HTMLCanvasElement; x: number; y: number; cut: Cut };

export type Show = {
  /** ms, till what they come on has arrived: scrolling takes it on from there */
  opens: number;
  lasts: number;
  /** where each of them is, or nothing once it's where it goes */
  at(t: number): readonly (Spot | null)[];
  /** when each group's name comes up */
  named: readonly number[];
  /** if they look any different there */
  there?: readonly There[];
  /** what they come on, and how far that's moved, px */
  thing: { el: HTMLElement; at(t: number): { x: number; y: number } };
};

export type SkillsWay = (stage: Stage) => Promise<Show>;

/** the groups from left to right */
export const leftToRight = ({ names }: Stage) => names.map((_, g) => g).sort((a, b) => names[a].x - names[b].x);

/* ── movement ── */

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** the shortest way round from one turn to another, degrees */
const nearest = (from: number, to: number) => from + ((((to - from + 180) % 360) + 360) % 360) - 180;

/** in quickly, and slowing to a stop */
export const arriving = (t: number) => 1 - (1 - t) ** 3;

/** when whatever's leaving to the right, whose left edge is at `edge(t)`, is past
 *  `x`: ms, between those two */
export function pastBy(edge: (t: number) => number, x: number, from: number, to: number) {
  if (edge(from) >= x) return from;
  for (let n = 0; n < 24; n++) {
    const mid = (from + to) / 2;
    if (edge(mid) >= x) to = mid;
    else from = mid;
  }
  return to;
}

/** one sticker's way home: got hold of by a corner at `go`, off by `off`, and
 *  down where it belongs by `land`, ms, `high` px up on the way */
export type Trip = { go: number; off: number; land: number; corner: number; high: number };

/** how much of it's folded over by the time it comes off */
const FOLDED = 0.6;
/** how much bigger it is at its nearest, and nothing's ever bigger than this */
const NEAREST = 1.2;
export const BIGGEST = 1.5;

/** as high as it can go from one height to another without going over the page's
 *  title, px */
export const underTitle = ({ h, scale }: Stage, ...heights: number[]) => clamp(Math.min(...heights) - h * 0.2, 8, 80 * scale);

export function along(trip: Trip, from: (t: number) => Spot, home: Sticker, t: number): Spot | null {
  const { go, off, land, corner, high } = trip;
  if (t >= land) return null;
  if (t <= go) return from(t);
  if (t < off) {
    const by = FOLDED * easeInOut(share(t, go, off));
    return { ...from(t), over: 1, curl: { by, corner } };
  }
  const start = from(off);
  const p = share(t, off, land);
  // quick off the mark, over the top, and slapped down
  const k = 1 - (1 - p) ** 1.8;
  const top = Math.min(start.y, home.y) - high;
  const y = (1 - k) ** 2 * start.y + 2 * k * (1 - k) * (2 * top - (start.y + home.y) / 2) + k * k * home.y;
  const size = p < 0.75 ? lerp(start.size, NEAREST, easeInOut(p / 0.75)) : lerp(NEAREST, 1, ((p - 0.75) / 0.25) ** 2);
  return {
    x: lerp(start.x, home.x, k),
    y,
    turn: lerp(start.turn, nearest(start.turn, home.turn), easeInOut(p)),
    size,
    over: 2,
    lift: p < 0.75 ? lerp(start.lift, 2, easeInOut(clamp(p / 0.35, 0, 1))) : lerp(2, 1, ((p - 0.75) / 0.25) ** 2),
    curl: { by: FOLDED * (1 - easeInOut(clamp(p / 0.72, 0, 1))), corner },
  };
}

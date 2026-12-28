import type { Raster } from "../../passage/stage";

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
  /** the mat's ruled area in it */
  mat: { left: number; right: number; top: number; bottom: number };
  /** px to a pixel of the drawn things */
  px: number;
  /** how big everything is: 1's a big window */
  scale: number;
  stickers: readonly Sticker[];
  /** the groups' names' middles */
  names: readonly { x: number; y: number; w: number; h: number }[];
};

/** where one is on the way: `size`'s a share of its own, and `over`, how far in
 *  front of the others (0's where it always is) */
export type Spot = { x: number; y: number; turn: number; size: number; over?: number; seen?: number; /** peeling off: how far its corner's come up, degrees */ peel?: number };

export type Show = {
  /** ms */
  lasts: number;
  at(t: number): readonly Spot[];
  /** when each group's name comes up */
  named: readonly number[];
  /** what's drawn under the stickers, and over them, in art pixels */
  under?(t: number, raster: Raster): void;
  over?(t: number, raster: Raster): void;
  /** where the shapes they were cut out of are, if they leave any */
  shapes?(t: number): readonly Spot[] | null;
};

export type SkillsWay = (stage: Stage) => Promise<Show>;

/** the groups in the order they're best seen off in: the one on the left, the
 *  one on the right, and then the one in the middle, where what they come from
 *  is */
export function outsideFirst({ names }: Stage) {
  const across = names.map((_, g) => g).sort((a, b) => names[a].x - names[b].x);
  return [across[0], ...across.slice(2), across[1]];
}

/* ── movement ── */

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const still = (at: Sticker): Spot => ({ x: at.x, y: at.y, turn: at.turn, size: 1 });

/** the shortest way round from one turn to another, degrees */
export const nearest = (from: number, to: number) => from + ((((to - from + 180) % 360) + 360) % 360) - 180;

/** tossed from one spot to where it goes, `t` of the way (0 to 1): up and over,
 *  coming nearer, and slapped down */
export function tossed(from: Spot, to: Sticker, t: number, high: number): Spot {
  if (t >= 1) return still(to);
  // quick off the mark, and slowing as it comes over the top
  const k = 1 - (1 - t) ** 1.7;
  const top = Math.min(from.y, to.y) - high;
  const y = (1 - k) ** 2 * from.y + 2 * k * (1 - k) * (2 * top - (from.y + to.y) / 2) + k * k * to.y;
  // it's nearest just before it's down
  const near = t < 0.78 ? lerp(from.size, 1.16, (1 - Math.cos((Math.PI * t) / 0.78)) / 2) : lerp(1.16, 1, ((t - 0.78) / 0.22) ** 2);
  return { x: lerp(from.x, to.x, k), y, turn: lerp(from.turn, nearest(from.turn, to.turn), (1 - Math.cos(Math.PI * t)) / 2), size: near, over: 2 };
}

/** peeled off where it is and then tossed: `t` ms since it was got hold of */
export function peeled(from: Spot, to: Sticker, t: number, { peel, toss }: { peel: number; toss: number }, high: number): Spot {
  if (t >= peel) return tossed({ ...from, size: from.size * 1.12 }, to, (t - peel) / toss, high);
  const k = Math.max(0, t / peel);
  return { ...from, size: from.size * (1 + 0.12 * k * k), peel: 46 * Math.sin(k * Math.PI * 0.5) * (1 - k * 0.35), over: 2 };
}

/**
 * The ball's way across the wall: hops from one place to the next, each as
 * high as it takes to come down there, under one gravity so it always looks
 * like the same ball. Pure functions, in px from the wall's top left; the
 * ball's place is where it touches down.
 */

export type Pt = { x: number; y: number };
/** somewhere it lands, and whatever that lands on */
export type Stop = Pt & { hit?: string };
export type Flight = {
  ms: number;
  at: (t: number) => Pt & { flat: boolean; turn: number };
  hits: { ms: number; hit: string }[];
};

/** px a millisecond, every millisecond */
const GRAVITY = 0.0021;
/** the least it clears the higher end of a hop by, and how much more for each
 *  px across */
const CLEAR = 38;
const REACH = 0.09;
/** how long it's squashed for on either side of landing, ms */
const FLAT = 34;

export function flight(from: Pt, stops: readonly Stop[]): Flight {
  let start = 0;
  const legs = stops.map((to, i) => {
    const a = i ? stops[i - 1] : from;
    const top = Math.min(a.y, to.y) - CLEAR - Math.abs(to.x - a.x) * REACH;
    const rise = Math.sqrt((2 * (a.y - top)) / GRAVITY);
    const ms = rise + Math.sqrt((2 * (to.y - top)) / GRAVITY);
    const leg = { a, to, top, rise, ms, start };
    start += ms;
    return leg;
  });
  const total = start;
  return {
    ms: total,
    hits: legs.flatMap(({ to, start: s, ms }) => (to.hit ? [{ ms: s + ms, hit: to.hit }] : [])),
    at(time) {
      const t = Math.min(Math.max(time, 0), total);
      const n = legs.findIndex((leg) => t <= leg.start + leg.ms);
      const { a, to, top, rise, ms, start: s } = legs[n < 0 ? legs.length - 1 : n];
      const u = t - s;
      const x = a.x + ((to.x - a.x) * u) / ms;
      return { x, y: top + (GRAVITY / 2) * (u - rise) ** 2, flat: (u < FLAT && n > 0) || ms - u < FLAT, turn: x / 26 };
    },
  };
}

/** places along it, `every` px apart, for a dotted line */
export function dotsOf({ ms, at }: Flight, every: number): Pt[] {
  const dots: Pt[] = [];
  let was = at(0);
  let gone = 0;
  for (let t = 4; t <= ms; t += 4) {
    const now = at(t);
    gone += Math.hypot(now.x - was.x, now.y - was.y);
    was = now;
    if (gone < every) continue;
    gone -= every;
    dots.push({ x: now.x, y: now.y });
  }
  return dots;
}

/**
 * The tennis ball that brings the hero's subtitle in: its pictures, as letter
 * grids at the name's scale (`x y` the theme's light, `n` near-white), and
 * where it is moment by moment. It bounces along the words where he studies,
 * lands on the line after them, which gives under it like a spring, and is
 * thrown back over the last word into the gap where the "@" would be. Pure
 * functions, in px from the subtitle's top left.
 */

/** screen px per art px — the name's scale */
export const PX = 4;
/** the ball's size, art px */
export const BALL = 6;

export const SPRITES = {
  up: [".xxxx.", "nxxxxn", "xnxxnx", "xnxxnx", "nxxxxn", ".yyyy."],
  side: [".nxxn.", "xxnnxx", "xxxxxx", "xxxxxx", "xxnnxx", ".nyyn."],
  /** as it lands: a row shorter, a pixel wider each side */
  flat: ["........", ".xxxxxx.", "xnxxxxnx", "xxnxxnxx", "xnxxxxnx", ".yyyyyy."],
} satisfies Record<string, string[]>;

export type Pt = { x: number; y: number };
export type Frame = Pt & { sprite: keyof typeof SPRITES };

/** a bounce: where it lands, how long it takes, how high it goes. `drop`
 *  gets it across early, so it comes down nearly straight; `flat` keeps it
 *  squashed all the way */
type Hop = { to: Pt; ms: number; up: number; drop?: boolean; flat?: boolean };

export type Bounce = {
  ms: number;
  at: (t: number) => Frame;
  /** when it lands on each word, ms */
  hits: number[];
  /** when it lands where it turns back, ms */
  turn: number;
};

/** how long it's flat for as it lands, ms */
const FLAT_MS = 45;
/** how far the line gives under it, px, and how long that takes each way —
 *  the start of `hsub-spring` in tagline.css */
const GIVE = 2 * PX;
const GIVE_MS = 65;

/** its way in, over `words` (their left and right edges; `cap` their
 *  capitals' top), off the top of the line after them (`post`), to `home`, its
 *  place among them. With no line there, it turns back off the ground past
 *  the last word. */
export function bounceIn(
  words: { l: number; r: number }[],
  cap: number,
  post: Pt | null,
  home: Pt,
): Bounce {
  const size = BALL * PX;
  const on = words.map(({ l, r }) => ({ x: (l + r) / 2 - size / 2, y: cap - size }));

  const start = { x: -150, y: cap - 60 };
  const turnAt = post
    ? { x: post.x - size / 2, y: post.y - size }
    : { x: words[words.length - 1].r + 30, y: home.y };
  const hops: Hop[] = [
    ...on.map((to, i) => ({ to, ms: i ? 280 : 330, up: i ? 24 : 14 })),
    { to: turnAt, ms: 280, up: 24 },
    ...(post
      ? [
          { to: { x: turnAt.x, y: turnAt.y + GIVE }, ms: GIVE_MS, up: 0, flat: true },
          { to: turnAt, ms: GIVE_MS, up: 0, flat: true },
        ]
      : []),
    { to: home, ms: 520, up: 58, drop: true },
    { to: home, ms: 170, up: 12 },
    { to: home, ms: 110, up: 5 },
  ];
  const ends: number[] = [];
  for (const { ms } of hops) ends.push((ends.at(-1) ?? 0) + ms);
  const ms = ends[ends.length - 1];

  /** whole art pixels, counted from its place in the line, so it ends there */
  const snap = (v: number, from: number) => from + Math.round((v - from) / PX) * PX;
  const frame = (sprite: Frame["sprite"], x: number, y: number): Frame => ({
    sprite,
    x: snap(x, home.x),
    y: snap(y, home.y),
  });

  return {
    ms,
    hits: ends.slice(0, words.length),
    turn: ends[words.length],
    at: (t) => {
      const i = ends.findIndex((e) => t < e);
      if (i < 0) return frame("up", home.x, home.y);
      const since = i ? t - ends[i - 1] : Infinity;
      const a = i ? hops[i - 1].to : start;
      const { to, up, drop, flat } = hops[i];
      const p = 1 - (ends[i] - t) / hops[i].ms;
      if (flat) return frame("flat", a.x - PX, a.y + (to.y - a.y) * p);
      if (since < FLAT_MS && hops[i - 1].up > 10) return frame("flat", a.x - PX, a.y);
      const across = drop ? 1 - (1 - p) ** 1.8 : p;
      return frame(
        Math.floor(t / 90) % 2 ? "side" : "up",
        a.x + (to.x - a.x) * across,
        a.y + (to.y - a.y) * p - up * 4 * p * (1 - p),
      );
    },
  };
}

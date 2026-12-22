/**
 * The tennis ball that brings the hero's subtitle in: its pictures, as letter
 * grids at the name's scale (`x y` the theme's light, `n` near-white), and
 * where it is moment by moment. It bounces along the top line's words, off
 * the last one to the right, and springs back over it to drop into the gap
 * where the "@" would be. Pure functions, in px from the line's top left.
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
 *  gets it across early, so it comes down nearly straight */
type Hop = { to: Pt; ms: number; up: number; drop?: boolean };

export type Bounce = {
  ms: number;
  at: (t: number) => Frame;
  /** when it lands on each word, ms */
  hits: number[];
};

/** how long it's flat for as it lands, ms */
const FLAT_MS = 45;

/** its way in, over `words` (their left and right edges; `cap` their
 *  capitals' top), to `home`, its place in the line */
export function bounceIn(words: { l: number; r: number }[], cap: number, home: Pt): Bounce {
  const size = BALL * PX;
  const on = words.map(({ l, r }) => ({ x: (l + r) / 2 - size / 2, y: cap - size }));
  const end = words[words.length - 1].r;

  const start = { x: -150, y: cap - 60 };
  const hops: Hop[] = [
    ...on.map((to, i) => ({ to, ms: i ? 280 : 330, up: i ? 24 : 14 })),
    { to: { x: end + 30, y: home.y }, ms: 300, up: 20 },
    { to: home, ms: 480, up: 58, drop: true },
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
    at: (t) => {
      const i = ends.findIndex((e) => t < e);
      if (i < 0) return frame("up", home.x, home.y);
      const since = i ? t - ends[i - 1] : Infinity;
      const a = i ? hops[i - 1].to : start;
      if (since < FLAT_MS && hops[i - 1].up > 10) return frame("flat", a.x - PX, a.y);
      const { to, up, drop } = hops[i];
      const p = 1 - (ends[i] - t) / hops[i].ms;
      const across = drop ? 1 - (1 - p) ** 1.8 : p;
      return frame(
        Math.floor(t / 90) % 2 ? "side" : "up",
        a.x + (to.x - a.x) * across,
        a.y + (to.y - a.y) * p - up * 4 * p * (1 - p),
      );
    },
  };
}

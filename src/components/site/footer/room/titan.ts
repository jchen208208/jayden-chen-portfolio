/**
 * What's on the TV: the wall, and a giant that looks over it. Its hand comes over the top
 * first, then its head comes up; it looks about, and goes in a cloud of its own steam.
 * Drawn fresh each time from how long it's been on, a letter a pixel. Imports nothing.
 */

/** the picture's size: its pixels are as fine as the cast's, two to three of the room's */
export const TV = { w: 144, h: 84 } as const;
/** seconds to all of it, and the moment there's most of it to see */
export const SHOW = { all: 15, best: 7 } as const;
/** the row the top of the wall's on, and the middle of its head */
const WALL = 48;
const HEAD = { x: 95, tall: 66, over: 1 } as const;

type Put = (x: number, y: number, l: string) => void;
type Point = readonly [x: number, y: number];

const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const inside = (c: readonly Point[], x: number, y: number) => {
  let is = false;
  for (let i = 0, j = c.length - 1; i < c.length; j = i++) {
    const [[x1, y1], [x2, y2]] = [c[i], c[j]];
    if (y1 <= y !== y2 <= y && x < x1 + ((y - y1) / (y2 - y1)) * (x2 - x1)) is = !is;
  }
  return is;
};

/* ── its head ──────────────────────────────────────────────────────────────── */

/* half of each part of it, out from the middle: the other half's the same */
const SKULL: readonly Point[] = [[0, 0], [8, 0.8], [15, 3.4], [20, 8], [22.6, 14], [23, 20], [21.4, 25], [22.6, 29], [22.8, 35], [20.6, 43], [18.4, 52], [14, 60], [8, 64], [0, 65]];
const SOCKET: readonly Point[] = [[3.6, 26.4], [8, 24.4], [13, 22.4], [17, 21.8], [18, 24], [16.6, 27.6], [12, 29.8], [7, 30], [4, 28.8]];
/** the brow hangs over that, low in the middle */
const BROW: readonly Point[] = [[0, 21], [5, 20.6], [12, 17.6], [18, 17], [20.6, 19], [18.4, 22.2], [13, 22.6], [8, 24.6], [3.6, 26.8], [0, 27]];
const NOSE: readonly Point[] = [[0.9, 31.6], [2.4, 32.6], [3.2, 36.2], [1, 36.8]];
const MOUTH: readonly Point[] = [[0, 40.4], [8, 40.6], [14, 41.6], [16.4, 43], [15.6, 47], [13.4, 50], [7, 50.6], [0, 50.6]];
/** the muscle of it, band by band: where each starts up at the top, and ends */
const STRANDS: readonly (readonly Point[])[] = [
  [[2.6, 2], [3.4, 10], [3, 19]],
  [[7.4, 2.4], [9.4, 9], [9, 16.6]],
  [[13, 4.4], [15.6, 11], [15, 16]],
  [[18.4, 8], [20, 14], [19.4, 17]],
  [[20.4, 26], [18.6, 33], [18.8, 43], [15.4, 55]],
  [[16.6, 29.6], [15.4, 35], [17, 41]],
  [[12.6, 31.4], [11.4, 35], [12.4, 40]],
  [[8, 31.6], [6.6, 35], [7.4, 39]],
  [[4, 53.4], [9, 53.6], [13, 52.4]],
  [[3, 58.6], [6.6, 58.2], [10, 57]],
];

/** how near a point is to a line through a few of them */
const near = (line: readonly Point[], x: number, y: number) => {
  let least = 99;
  for (let i = 1; i < line.length; i++) {
    const [[x1, y1], [x2, y2]] = [line[i - 1], line[i]];
    const t = Math.min(1, Math.max(0, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2)));
    least = Math.min(least, Math.hypot(x - x1 - t * (x2 - x1), y - y1 - t * (y2 - y1)));
  }
  return least;
};

/** a pixel of it, `i` across from its middle and `j` down from its top, or nothing */
function face(i: number, j: number): string | undefined {
  const [x, y] = [Math.abs(i + 0.5), j + 0.5];
  if (!inside(SKULL, x, y)) return;
  // the light's from the left, and low
  const away = i >= 0;
  if (inside(BROW, x, y)) return !inside(BROW, x, y - 1.1) ? (away ? "y" : "w") : !inside(BROW, x, y + 1.1) ? "q" : away ? "z" : "x";
  if (inside(SOCKET, x, y) || inside(NOSE, x, y)) return "s";
  if (inside(MOUTH, x, y)) {
    // two rows of long teeth, and what's between them
    if (Math.abs(y - 45.6 - x * 0.05) < 0.55 || !inside(MOUTH, x, y - 1)) return "s";
    return Math.floor(x + (y < 45.6 ? 0 : 1.6)) % 4 === 3 ? "q" : x > 12 ? "y" : away ? "x" : "v";
  }
  if (!inside(SKULL, x + 1.1, y) || !inside(SKULL, x, y - 1.1)) return away ? "z" : "w";
  if (STRANDS.some((s) => near(s, x, y) < 0.6)) return away ? "s" : "o";
  // it's rounder than it's flat: darker to its far side, and under its cheeks
  const turn = i + (y > 36 ? 3 : 0);
  return turn < -13 ? "y" : turn < -4 ? "x" : turn < 7 ? "y" : turn < 16 ? "z" : "q";
}
const HALF = 24;
const FACE: string[][] = Array.from({ length: HEAD.tall }, (_, j) => Array.from({ length: HALF * 2 }, (_, i) => face(i - HALF, j) ?? "."));

/* ── the rest of it ────────────────────────────────────────────────────────── */

/** the sky's bands, from the top down: the sun's not long gone behind the wall */
const SKY = [
  [10, "s"],
  [20, "o"],
  [31, "q"],
  [99, "z"],
] as const;
/** the clouds in it, each a few flat rows: where, and how long those are */
const CLOUDS = [
  { x: 6, y: 13, rows: [18, 34, 26], l: "q" },
  { x: 66, y: 7, rows: [14, 30], l: "o" },
  { x: 24, y: 29, rows: [20, 44, 30], l: "y" },
  { x: 104, y: 24, rows: [26, 38], l: "y" },
] as const;

/** steam off it `t` seconds in, `much` of it, from nothing to 1: a bank of cloud along the
 *  top of the wall, and up over it, its top going round in slow billows */
function steam(t: number, much: number, put: Put, [light, shade]: readonly [string, string]) {
  if (much <= 0) return;
  const puffs = Array.from({ length: 17 }, (_, n) => {
    const u = (n - 8) / 8;
    return {
      r: (5 + ((n * 5) % 7)) * (0.35 + much * 0.9),
      x: HEAD.x + u * 44 + Math.sin(t * 0.5 + n * 2.1) * 2.5,
      y: WALL + 3 - much * 44 * (1 - u * u) * (0.5 + ((n * 3) % 5) * 0.12) + Math.sin(t * 0.8 + n * 1.7) * 2,
    };
  });
  // all of it, down to the wall; and then the light on the top of each, the highest first
  for (const { r, x, y } of puffs) for (let i = Math.ceil(-r); i <= r; i++) for (let Y = Math.round(y - Math.sqrt(r * r - i * i)); Y < WALL; Y++) if (Y >= 0) put(Math.round(x + i), Y, shade);
  for (const { r, x, y } of puffs.toSorted((a, b) => a.y - b.y))
    for (let j = Math.ceil(-r); j <= r * 0.5; j++)
      for (let i = Math.ceil(-r); i <= r; i++) {
        const [X, Y, far] = [Math.round(x + i), Math.round(y + j), Math.hypot(i, j)];
        if (far <= r && Y < WALL && Y >= 0) put(X, Y, far > r - 2.2 && i * 0.6 + j < -r * 0.25 ? light : shade);
      }
}

/** its fingers over the edge, `up` of the way */
const FINGERS = [
  { x: 119, w: 6, high: 3, long: 11 },
  { x: 126, w: 6, high: 5, long: 16 },
  { x: 133, w: 6, high: 5, long: 15 },
  { x: 140, w: 6, high: 3, long: 11 },
] as const;
function hand(up: number, put: Put) {
  if (up <= 0) return;
  for (const { x, w, high, long } of FINGERS) {
    // over the top, and down the front of the wall
    const top = Math.round(WALL - high * Math.min(1, up * 2));
    const foot = Math.max(WALL - 1, Math.round(WALL + long * Math.max(0, up * 2 - 1)));
    for (let y = top; y <= foot + 2; y++)
      for (let i = 0; i <= w; i++) {
        const off = y - top + Math.min(i, w - 1 - i) < 1 || foot - y + Math.min(i, w - 1 - i) < 1;
        if (i === w || y > foot || off) {
          // its shadow on the wall
          if (y > WALL && i > 0) put(x + i, y, "s");
          continue;
        }
        const joint = y === WALL + 2 || y === WALL + 9;
        put(x + i, y, joint ? "q" : i === 0 || y === top ? "w" : i < 3 ? "x" : i < 5 ? "y" : "z");
      }
  }
}

/** the whole picture, `t` seconds in */
export function titan(t: number, put: Put) {
  t %= SHOW.all;
  const { w, h } = TV;
  for (let y = 0; y < WALL; y++) for (let x = 0; x < w; x++) put(x, y, SKY.find(([to]) => y < to)![1]);
  for (const { x, y, rows, l } of CLOUDS)
    rows.forEach((long, j) => {
      const from = Math.round(x + t * 0.35 + (j % 2 ? -5 : 0));
      for (let i = 0; i < long; i++) if (from + i >= 0 && from + i < w) put(from + i, y + j, l);
    });
  // it comes up, and goes down again once there's steam enough to hide it
  const up = ease((t - 1.9) / 2.6) - ease((t - 12.6) / 1.2);
  steam(t, ease(t / 1.8) * 0.34 - ease((t - 13) / 1.8) * 0.34, put, ["y", "z"]);
  const top = Math.round(WALL - (WALL - HEAD.over) * up);
  // (it breathes)
  const breath = up === 1 && t % 3 > 1.5 ? 1 : 0;
  // where it's looking: at him, mostly
  const looks = t > 8 && t < 9.4 ? 1 : -1;
  for (let j = 0; j < HEAD.tall; j++) {
    const y = top + j + breath;
    if (y >= WALL) break;
    FACE[j].forEach((l, i) => l !== "." && y >= 0 && put(HEAD.x - HALF + i, y, l));
  }
  for (const side of [-1, 1])
    for (let n = 0; n < 4; n++) {
      const y = top + 26 + (n >> 1) + breath;
      if (y < WALL && y >= 0) put(HEAD.x + side * 11 + looks - (side > 0 ? 1 : 0) + (n & 1), y, "n");
    }
  steam(t * 1.3 + 4, ease((t - 11) / 1.5) * 1.15 - ease((t - 13) / 1.8) * 1.15, put, ["v", "w"]);

  // the wall: its walk along the top, and great blocks
  for (let y = WALL; y < h; y++)
    for (let x = 0; x < w; x++) {
      const down = y - WALL;
      const course = Math.floor((down - 5) / 11);
      const seam = down > 5 && ((down - 5) % 11 === 0 || (x + course * 13) % 27 === 0);
      put(x, y, down === 0 ? "w" : down < 4 ? "y" : down === 4 ? "s" : down === 5 ? "o" : seam ? "s" : (down - 5) % 11 === 1 ? "z" : "q");
    }
  hand(ease((t - 1) / 0.7) - ease((t - 12.4) / 0.6), put);
}

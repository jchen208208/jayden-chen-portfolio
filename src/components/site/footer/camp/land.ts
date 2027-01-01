/** the land round the camp: the sky, the mountains, the lake, and the woods either side,
 *  a letter a pixel (`shapes.ts`). Every face of a mountain's been put where it is by hand */
import { Grid, type Rows } from "../shapes";

/** the sheet: wider and taller than any window, which shows the middle of its foot */
export const SHEET = { w: 860, h: 445, floor: 417 } as const;
export const MID = SHEET.w / 2;
/** the far shore's row */
const SHORE = SHEET.floor - 84;
export const MOON = { x: MID - 6, y: SHEET.floor - 186, r: 18 } as const;

/** always the same number, 0 to 1, for the same seed */
export const chance = (seed: number) => {
  const n = Math.sin(seed * 127.1 + 11.7) * 43758.5453;
  return n - Math.floor(n);
};

type Point = readonly [x: number, y: number];

/** what's inside some corners joined up, `l` */
function fill(g: Grid, corners: readonly Point[], l: string) {
  const ys = corners.map(([, y]) => y);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
    const cuts: number[] = [];
    corners.forEach(([x1, y1], i) => {
      const [x2, y2] = corners[(i + 1) % corners.length];
      if (y1 <= y + 0.5 !== y2 <= y + 0.5) cuts.push(x1 + ((y + 0.5 - y1) / (y2 - y1)) * (x2 - x1));
    });
    cuts.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i += 2) for (let x = Math.round(cuts[i]); x < Math.round(cuts[i + 1]); x++) g.set(x, y, l);
  }
}

/* ── the sky ───────────────────────────────────────────────────────────────── */

/** the stars: where, and what each is. They go on up over the sheet, for a tall window */
export const STARS: readonly { x: number; y: number; l: string; big: boolean }[] = Array.from({ length: 330 }, (_, i) => ({
  x: Math.floor(chance(i * 3.3) * SHEET.w),
  y: Math.floor(290 - chance(i * 5.9 + 2) * 980),
  l: i % 13 ? (i % 4 ? "c" : "m") : "a",
  big: i % 13 === 0,
})).filter(({ x, y }) => Math.hypot(x - MOON.x, y - MOON.y) > MOON.r + 14);

/** the moon, `MOON.r` either side of its middle */
export function moon(): Rows {
  const { r } = MOON;
  const g = new Grid(r * 2, r * 2);
  g.disc(r - 0.5, r - 0.5, r, "v", "n", "w");
  for (const [dx, dy, of] of [[-6, -5, 4], [5, 2, 4], [-4, 8, 2.6], [8, -8, 2]] as const) g.disc(r + dx, r + dy, of, "w", "w", "v");
  return g.rows();
}

/* ── the mountains ─────────────────────────────────────────────────────────── */

/** one of them, in px from under its top, up from the far shore: its outline from its
 *  left foot over the top to its right one; the edge its light side ends at, from the top
 *  down; and the corners of the snow on either side of that, and of the faces in the rock */
type Peak = {
  at: number;
  side: 1 | -1;
  outline: readonly Point[];
  edge: readonly Point[];
  snow: { light: readonly Point[]; dark: readonly Point[] };
  light: readonly (readonly Point[])[];
  dark: readonly (readonly Point[])[];
  inks: { light: string; dark: string; snow: string; shade: string; cut: string; deep: string };
};

const NEAR = { light: "c", dark: "e", snow: "a", shade: "d", cut: "e", deep: "k" } as const;
const FAR = { light: "e", dark: "k", snow: "b", shade: "c", cut: "k", deep: "k" } as const;

const MATTER: Peak = {
  at: MID + 128,
  side: 1,
  outline: [[-176, 0], [-150, 12], [-128, 20], [-100, 42], [-78, 62], [-62, 72], [-40, 104], [-26, 120], [-12, 144], [0, 156], [9, 146], [20, 138], [38, 110], [50, 98], [74, 64], [92, 52], [118, 26], [150, 12], [176, 0]],
  edge: [[0, 156], [-3, 140], [6, 126], [2, 108], [14, 88], [9, 68], [24, 46], [20, 26], [34, 0]],
  snow: {
    light: [[0, 156], [-12, 144], [-26, 120], [-40, 104], [-47, 94], [-38, 98], [-34, 88], [-27, 100], [-17, 76], [-13, 96], [-4, 66], [-1, 92], [7, 80], [10, 96], [2, 108], [6, 126], [-3, 140]],
    dark: [[0, 156], [-3, 140], [6, 126], [2, 108], [10, 96], [17, 104], [22, 92], [29, 108], [38, 100], [44, 104], [38, 110], [20, 138], [9, 146]],
  },
  light: [
    [[-47, 94], [-52, 72], [-46, 52], [-62, 26], [-66, 0], [-112, 0], [-92, 34], [-72, 58]],
    [[-17, 76], [-14, 54], [-22, 34], [-20, 12], [-30, 0], [-52, 0], [-40, 22], [-30, 44]],
  ],
  dark: [
    [[38, 110], [40, 88], [54, 64], [60, 38], [84, 0], [150, 0], [118, 26], [92, 52], [74, 64], [50, 98]],
  ],
  inks: NEAR,
};
const SHOULDER: Peak = {
  at: MID - 196,
  side: -1,
  outline: [[-170, 0], [-140, 14], [-112, 34], [-90, 44], [-62, 76], [-48, 86], [-24, 110], [-10, 116], [0, 124], [12, 112], [28, 102], [50, 74], [68, 62], [96, 34], [124, 20], [160, 6], [180, 0]],
  edge: [[0, 124], [-4, 110], [4, 96], [-6, 78], [2, 60], [-10, 40], [-4, 20], [-18, 0]],
  snow: {
    light: [[0, 124], [12, 112], [28, 102], [36, 91], [29, 92], [25, 80], [19, 92], [12, 70], [7, 84], [1, 64], [-3, 82], [4, 96], [-4, 110]],
    dark: [[0, 124], [-4, 110], [4, 96], [-3, 82], [-10, 94], [-16, 82], [-22, 98], [-32, 94], [-36, 98], [-24, 110], [-10, 116]],
  },
  light: [[[36, 91], [38, 70], [32, 52], [44, 26], [46, 0], [94, 0], [70, 34], [52, 58]]],
  dark: [[[-36, 98], [-38, 76], [-52, 54], [-58, 30], [-78, 0], [-140, 0], [-112, 34], [-90, 44], [-62, 76]]],
  inks: { ...NEAR, snow: "m" },
};
/** further off, in between them and past them */
const BEHIND: readonly { at: number; side: 1 | -1; outline: readonly Point[]; edge: readonly Point[] }[] = [
  { at: MID - 58, side: -1, outline: [[-130, 0], [-92, 26], [-60, 40], [-34, 62], [-18, 68], [0, 80], [16, 66], [34, 58], [58, 34], [88, 20], [120, 0]], edge: [[0, 80], [-4, 62], [6, 44], [-4, 24], [4, 0]] },
  { at: MID + 268, side: 1, outline: [[-130, 0], [-96, 34], [-70, 50], [-42, 86], [-24, 96], [0, 120], [14, 106], [34, 94], [62, 58], [90, 40], [130, 0]], edge: [[0, 120], [4, 98], [-4, 78], [8, 54], [0, 30], [12, 0]] },
  { at: MID - 352, side: -1, outline: [[-100, 0], [-60, 50], [-34, 70], [0, 104], [18, 86], [40, 74], [70, 40], [110, 0]], edge: [[0, 104], [-6, 82], [4, 60], [-6, 34], [2, 0]] },
  { at: MID + 404, side: 1, outline: [[-110, 0], [-70, 36], [-38, 60], [0, 92], [20, 74], [60, 30], [100, 0]], edge: [[0, 92], [5, 70], [-3, 50], [8, 24], [2, 0]] },
];

/** how far down its foot goes, behind the woods on the shore */
const FOOT = 24;

function peak(g: Grid, { at, side, outline, edge, inks, snow, light = [], dark = [] }: Omit<Peak, "snow" | "light" | "dark"> & Partial<Peak>) {
  const put = (corners: readonly Point[], l: string) => fill(g, corners.map(([x, up]) => [at + x, SHORE - up] as const), l);
  const down = (corners: readonly Point[]): Point[] => [...corners, [corners[corners.length - 1][0], -FOOT], [corners[0][0], -FOOT]];
  put(down(outline), inks.dark);
  // the side that's to the moon: from its foot on that side, over the top, and down the edge
  const tip = outline.findIndex(([x]) => x === 0);
  const half = side > 0 ? outline.slice(0, tip + 1) : outline.slice(tip).toReversed();
  put([...half, ...edge.slice(1), [edge[edge.length - 1][0], -FOOT], [half[0][0], -FOOT]], inks.light);
  light.forEach((face) => put(face, inks.cut));
  dark.forEach((face) => put(face, inks.deep));
  if (snow) {
    put(snow.dark, inks.shade);
    put(snow.light, inks.snow);
  }
}

export function mountains(): Rows {
  const g = new Grid(SHEET.w, SHORE + FOOT);
  BEHIND.forEach((b) => peak(g, { ...b, inks: FAR }));
  peak(g, SHOULDER);
  peak(g, MATTER);
  return g.rows();
}

/* ── the lake, and the woods along the far side of it ──────────────────────── */

/** a fir a long way off, `h` tall, its foot at `y`: three boughs, one over the other */
function speck(g: Grid, x: number, y: number, h: number, l: string) {
  const wide = h * 0.3;
  for (let j = 0; j < h; j++) {
    const t = (j / h) * 2.99;
    const half = Math.round(wide * ((Math.floor(t) + 1.1) / 3.2) * (0.3 + 0.8 * (t % 1)));
    g.rect(x - half, y - h + j, half * 2 + 1, 1, l);
  }
}

/** rows over the shore there's room for, for the tallest of those */
const OVER = 34;
/** the sheets that aren't at the top of the picture: the row each starts on */
export const TOPS = { lake: SHORE - OVER, woods: 0 } as const;

export function lake(): Rows {
  const g = new Grid(SHEET.w, SHEET.h - TOPS.lake);
  const y0 = OVER;
  // the woods: lower in the middle, where there's most to see over them
  for (const [ink, more, seed] of [["e", 6, 3], ["k", 0, 8]] as const)
    for (let x = -4, i = 0; x < SHEET.w + 6; i++) {
      const out = Math.min(1, Math.abs(x - MID) / 330);
      const h = Math.round(8 + more + out * out * 13 + (chance(seed + i * 1.9) ** 1.6) * 11);
      speck(g, x, y0, h, ink);
      x += 2 + Math.round(h * 0.24 + chance(seed + i * 4.3) * 3);
    }
  g.rect(0, y0 - 3, SHEET.w, 3, "k").rect(0, y0, SHEET.w, g.h, "u");
  // and them in the water, just under the shore, longer where they're taller
  for (let x = 0; x < SHEET.w; x += 1) {
    const out = Math.min(1, Math.abs(x - MID) / 330);
    const deep = 5 + out * 7 + Math.sin(x / 7) * 1.5 + Math.sin(x / 3.1 + 1) * 1.5;
    for (let j = 0; j < deep; j++) if (j < 3 || j % 3) g.set(x + (j % 2), y0 + j, "k");
  }
  // it's nearly flat: a few long ripples, further apart the nearer they are
  for (let j = 17, n = 0; j < SHEET.floor - SHORE; j += 3 + Math.round(n / 5), n++)
    for (let i = 0; i < 7; i++) {
      const long = 10 + Math.round(chance(n * 5.3 + i) * (16 + n * 3));
      g.rect(Math.round(chance(n * 7.9 + i * 3.1) * SHEET.w), y0 + j, long, 1, chance(n + i * 1.7) > 0.75 ? "c" : "e");
    }
  // the moon's on it, in pieces
  for (const [j, wide, off, l] of [[1, 15, 0, "x"], [3, 9, 1, "v"], [5, 19, -1, "x"], [7, 8, 2, "x"], [9, 13, -2, "v"], [11, 6, 3, "x"], [13, 16, 0, "x"], [16, 9, -3, "x"], [19, 5, 2, "y"]] as const) g.rect(MOON.x - Math.floor(wide / 2) + off, y0 + j, wide, 1, l);
  return g.rows();
}

/* ── the trees on this side ────────────────────────────────────────────────── */

/** a fir `h` tall: tiers of boughs that hang, each over the one under it, with its shade
 *  on that. `lit`, which side of it the light's on */
function fir(h: number, seed: number, lit: 1 | -1, [body, under, rim]: readonly [string, string, string]): Rows {
  const half = Math.round(h * 0.17) + 6;
  const g = new Grid(half * 2 + 1, h);
  const trunk = Math.round(h * 0.05) + 3;
  g.rect(half - 1, h - trunk - 8, 3, trunk + 8, "k");
  const tiers = Math.round(h / 26) + 3;
  const crown = h - trunk;
  for (let i = tiers - 1; i >= 0; i--) {
    const t = i / (tiers - 1);
    // (they're closer together up at the top)
    const hangs = crown * ((i + 1.4) / (tiers + 0.4)) ** 1.25 + (i ? (chance(seed + i * 5.1) - 0.5) * 5 : 0);
    const tall = Math.min(hangs, (crown / tiers) * (1 + 1.15 * t));
    const top = Math.round(hangs - tall);
    for (const way of [-1, 1] as const) {
      const out = Math.round((half - 1) * (0.2 + 0.8 * t ** 0.85) * (0.86 + chance(seed + i * 2.3 + way) * 0.14));
      // the underside of it, by how far out: lowest at its tips, in clumps of needles
      const hem = (x: number) => {
        const u = x / out;
        const clump = 5 + Math.round(t * 3);
        const at = ((x + i * 2) % clump) / clump;
        return Math.round(tall * (0.74 + 0.26 * u) - Math.abs(at - 0.5) * (3 + t * 3));
      };
      const edge = (x: number) => Math.round(tall * (x / out) ** 1.25 * 0.96);
      for (let x = 0; x <= out; x++) {
        const [a, b] = [edge(x), Math.max(edge(x), hem(x))];
        // its shade on the next one down: a crescent, on most of them
        const shade = i < tiers - 1 && chance(seed * 5 + i * 3 + way) > 0.22 ? Math.round((1.6 + t * 2.4) * Math.sin(Math.PI * Math.min(1, Math.max(0, (x / out - 0.12) / 0.66)))) : 0;
        for (let j = a; j <= b + shade; j++) {
          const at = top + j;
          if (at >= h) break;
          if (j > b) g.set(half + way * x, at, under);
          else g.set(half + way * x, at, way === lit && x > out * 0.55 && j < a + 2 ? rim : body);
        }
      }
    }
  }
  return g.rows();
}

const NEARBY = ["k", "u", "e"] as const;
const SECOND = ["e", "k", "c"] as const;

/** a few either side, none of them alike, the nearest dark */
export function woods(): Rows {
  const g = new Grid(SHEET.w, SHEET.h);
  const F = SHEET.floor;
  for (const [x, h, seed, side, inks] of [
    [18, 250, 4, 1, SECOND], [112, 206, 9, 1, SECOND], [158, 128, 12, 1, SECOND], [838, 262, 5, -1, SECOND], [742, 214, 8, -1, SECOND], [700, 138, 3, -1, SECOND],
    [62, 318, 2, 1, NEARBY], [-10, 380, 7, 1, NEARBY], [800, 344, 6, -1, NEARBY], [872, 392, 11, -1, NEARBY],
  ] as const) {
    const rows = fir(h, seed, side, inks);
    g.put(x - Math.floor(rows[0].length / 2), F - h - 4, rows);
  }
  return g.rows();
}

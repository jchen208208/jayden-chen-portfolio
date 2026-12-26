import { packed, type Inks, type Raster } from "./stage";

/**
 * A laurel wreath, seen by a camera flying in through the middle of it
 * (`laurels.ts`). Every leaf's drawn afresh for wherever that is, so its
 * pixels stay the desk's as it goes by, and the nearer it comes the more
 * there is to see on it. They're lit as the desk's things are, from the upper
 * left: a pale rim that way, a dim one away from it, and of a leaf's two
 * halves the one that faces the light the paler.
 */

/** where the camera is, and how big a unit of the wreath is from `AWAY`, which
 *  is where it starts */
export type View = { x: number; y: number; off: number; unit: number };
export const AWAY = 240;

/* ── its shape, in units: it's 100 from its middle to its branches ─────────── */

/** how far it reaches from its middle, as it's seen from `AWAY`: up to its
 *  topmost leaves, down to its lowest, and in to the space it goes round */
export const REACH = { up: 104, down: 126, in: 72 };

const NODES = 17;
/** from how far round the branches go, up from the bottom (degrees from the top) */
const [FROM, TO] = [173, 33];
const TURN = Math.PI / 180;

/** one side's: the other's its mirror. `z` is how much nearer than the wreath's
 *  middle it is */
type Leaf = { x: number; y: number; turn: number; long: number; wide: number; z: number; inner: boolean };
const LEAVES: Leaf[] = Array.from({ length: NODES }, (_, i) => {
  const t = i / (NODES - 1);
  const round = FROM + (TO - FROM) * t;
  const [x, y] = [100 * Math.sin(round * TURN), -100 * Math.cos(round * TURN)];
  const size = 1 - 0.3 * t;
  const leaf = (turn: number, long: number, wide: number, z: number, inner: boolean) => ({ x, y, turn: (round - 90 + turn) * TURN, long: long * size, wide: wide * size, z: z - 30 * t, inner });
  return [leaf(-54, 33, 16, 10, true), leaf(33, 42, 18, 16, false), ...(i === NODES - 1 ? [leaf(-3, 44, 18, 12, false)] : [])];
})
  .flat()
  .sort((a, b) => a.z - b.z);

/** the branches themselves, from their cut ends, crossed under the wreath, to
 *  their tips: where they are, how thick, and `z` as the leaves have it */
const BRANCH = Array.from({ length: NODES + 2 }, (_, i) => {
  const t = (i - 2) / (NODES - 1);
  const round = (FROM + (TO - FROM) * t) * TURN;
  const out = 100 + (i < 2 ? 4.5 * (2 - i) ** 2 : 0);
  return { x: out * Math.sin(round), y: -out * Math.cos(round), half: 2.1 - 1.1 * t, z: 8 - 30 * t };
});
/** what ties them, where they cross */
const TIE = { y: 103, wide: 5, tall: 4.2, z: 9 };

/** half a leaf's outline: how wide it is on its way from its stalk to its tip */
const BLADE = Array.from({ length: 13 }, (_, i) => {
  const u = i / 12;
  return { u, half: 0.5 * Math.sin(Math.PI * u ** 0.82) ** 0.9 };
});
/** how wide across a leaf is, art px, before its veins show */
const VEINED = 15;

/* ── its colours ───────────────────────────────────────────────────────────── */

/** a leaf's rim, its lit half, its other half, its rib and dim rim, and the
 *  veins on either half */
type Tones = readonly number[];
export type Greens = { outer: Tones; inner: Tones; stem: Tones; tie: Tones };
export function greensOf(inks: Inks): Greens {
  const tones = (letters: string) => [...letters].map((letter) => packed(inks[letter]));
  return { outer: tones("ambebd"), inner: tones("xbckdc"), stem: tones("mbckbc"), tie: tones("vxyzyy") };
}

/* ── drawing it ────────────────────────────────────────────────────────────── */

/** nearer the camera than this is behind it */
const NEAR = 8;

export function drawWreath({ w, h, pixels }: Raster, { x: midX, y: midY, off, unit }: View, { outer, inner, stem, tie }: Greens) {
  pixels.fill(0);
  // the first and last pixel of a shape on each row, from one above the window
  // to one below it
  const first = new Int32Array(h + 2);
  const last = new Int32Array(h + 2);

  /** fills a shape that's one run of pixels wide on every row, rimmed, and in
   *  two halves either side of the line through (`px`, `py`) that `ux`, `uy`
   *  runs along */
  const fill = (points: readonly (readonly [number, number])[], px: number, py: number, ux: number, uy: number, rib: number, tones: Tones) => {
    const top = Math.max(-1, Math.ceil(Math.min(...points.map(([, y]) => y)) - 0.5));
    const bottom = Math.min(h, Math.ceil(Math.max(...points.map(([, y]) => y)) - 0.5) - 1);
    if (bottom < top) return;
    const [lo, hi] = [new Float32Array(bottom - top + 1).fill(Infinity), new Float32Array(bottom - top + 1).fill(-Infinity)];
    points.forEach(([ax, ay], i) => {
      const [bx, by] = points[(i + 1) % points.length];
      if (ay === by) return;
      const [x0, y0, x1, y1] = ay < by ? [ax, ay, bx, by] : [bx, by, ax, ay];
      const slope = (x1 - x0) / (y1 - y0);
      for (let row = Math.max(top, Math.ceil(y0 - 0.5)); row <= Math.min(bottom, Math.ceil(y1 - 0.5) - 1); row++) {
        const x = x0 + (row + 0.5 - y0) * slope;
        if (x < lo[row - top]) lo[row - top] = x;
        if (x > hi[row - top]) hi[row - top] = x;
      }
    });
    for (let row = top; row <= bottom; row++) {
      first[row + 1] = Math.ceil(lo[row - top] - 0.5);
      last[row + 1] = Math.ceil(hi[row - top] - 0.5) - 1;
    }
    /** paints the part of a row that the next row over (`to`) doesn't cover */
    const bare = (row: number, to: number, ink: number) => {
      const [a, b] = [first[row + 1], last[row + 1]];
      const covered = to >= top && to <= bottom && last[to + 1] >= first[to + 1];
      // (past the window's edge there's no saying)
      if (!covered && (to < 0 || to >= h)) return;
      for (let x = Math.max(0, a), end = Math.min(w - 1, covered ? Math.min(b, first[to + 1] - 1) : b); x <= end; x++) pixels[row * w + x] = ink;
      if (covered) for (let x = Math.max(0, a, last[to + 1] + 1), end = Math.min(w - 1, b); x <= end; x++) pixels[row * w + x] = ink;
    };
    // across the line, and which way round its two halves are
    const nx = Math.abs(uy) < 1e-3 ? 1e-3 : -uy;
    const pale = (nx > 0) === nx + ux >= 0;
    for (let row = Math.max(0, top); row <= Math.min(h - 1, bottom); row++) {
      const [a, b] = [Math.max(0, first[row + 1]), Math.min(w - 1, last[row + 1])];
      if (b < a) continue;
      const middle = px - 0.5 - ((row + 0.5 - py) * ux) / nx;
      const line = rib / Math.abs(nx);
      for (let x = a; x <= b; x++) {
        const d = x - middle;
        pixels[row * w + x] = d < line && d > -line ? tones[3] : d < 0 === pale ? tones[1] : tones[2];
      }
    }
    for (let row = Math.max(0, top); row <= Math.min(h - 1, bottom); row++) {
      const [a, b] = [first[row + 1], last[row + 1]];
      if (b < a) continue;
      bare(row, row + 1, tones[3]);
      if (b >= 0 && b < w) pixels[row * w + b] = tones[3];
      bare(row, row - 1, tones[0]);
      if (a >= 0 && a < w) pixels[row * w + a] = tones[0];
    }
  };

  /** a hair of a line, for a vein */
  const hair = (ax: number, ay: number, bx: number, by: number, ink: number) => {
    const steps = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)));
    for (let i = 0; i <= steps; i++) {
      const [x, y] = [Math.floor(ax + ((bx - ax) * i) / steps), Math.floor(ay + ((by - ay) * i) / steps)];
      if (x >= 0 && y >= 0 && x < w && y < h) pixels[y * w + x] = ink;
    }
  };

  const seen = (x0: number, y0: number, x1: number, y1: number, past: number) => Math.max(x0, x1) + past > 0 && Math.min(x0, x1) - past < w && Math.max(y0, y1) + past > 0 && Math.min(y0, y1) - past < h;

  for (const side of [1, -1]) {
    // the branch, a length of it at a time
    BRANCH.slice(1).forEach((to, i) => {
      const [a, b] = [BRANCH[i], to].map(({ x, y, half, z }) => {
        const k = (unit * AWAY) / Math.max(NEAR, off - z);
        return { x: midX + side * x * k, y: midY + y * k, half: half * k };
      });
      if (off - to.z < NEAR || !seen(a.x, a.y, b.x, b.y, a.half)) return;
      const long = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const [ux, uy] = [(b.x - a.x) / long, (b.y - a.y) / long];
      const at = ({ x, y, half }: typeof a, s: number, more: number) => [x - uy * half * s + ux * more, y + ux * half * s + uy * more] as const;
      fill([at(a, 1, -0.5), at(b, 1, 0.5), at(b, -1, 0.5), at(a, -1, -0.5)], a.x, a.y, ux, uy, 0, stem);
    });
  }
  for (const { x, y, turn, long, wide, z, inner: facing } of LEAVES) {
    const near = off - z;
    if (near < NEAR) continue;
    const k = (unit * AWAY) / near;
    const [length, width] = [long * k, wide * k];
    const tones = facing ? inner : outer;
    for (const side of [1, -1]) {
      const [sx, sy, ux, uy] = [midX + side * x * k, midY + y * k, side * Math.sin(turn), -Math.cos(turn)];
      if (!seen(sx, sy, sx + ux * length, sy + uy * length, width / 2)) continue;
      const at = (u: number, across: number) => [sx + ux * length * u - uy * width * across, sy + uy * length * u + ux * width * across] as const;
      fill([...BLADE.map(({ u, half }) => at(u, half)), ...BLADE.slice(1, -1).reverse().map(({ u, half }) => at(u, -half))], sx, sy, ux, uy, Math.max(0.55, width * 0.03), tones);
      if (width < VEINED) continue;
      // which half's the paler one: the one across from here is, if it's up or left
      const pale = -uy + ux < 0 ? 1 : -1;
      const veins = width > VEINED * 2.5 ? 6 : 4;
      for (let i = 0; i < veins; i++) {
        const u = 0.12 + (0.6 * i) / (veins - 1);
        const reach = BLADE[Math.min(12, Math.round((u + 0.17) * 12))].half * 0.78;
        for (const half of [1, -1]) hair(...at(u, half * 0.03), ...at(u + 0.17, half * reach), half === pale ? tones[4] : tones[5]);
      }
    }
  }
  if (off - TIE.z >= NEAR) {
    const k = (unit * AWAY) / (off - TIE.z);
    const [x, y, wide, tall] = [midX, midY + TIE.y * k, TIE.wide * k, TIE.tall * k];
    if (seen(x, y, x, y, wide)) fill([[x - wide, y - tall], [x + wide, y - tall], [x + wide, y + tall], [x - wide, y + tall]], x, y, 0, 1, 0, tie);
  }
}

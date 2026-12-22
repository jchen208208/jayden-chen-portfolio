import { sprite } from "../objects";
import type { Candidate, FxPiece } from "../objects2";
import { noise } from "../raster";

/** the dot: a splat of ink in the light, thrown up unevenly off its flat
 *  foot, with two loose specks */
const splat = sprite([
  ...Array<string>(18).fill("......."),
  ".....x.",
  ".v.....",
  "..v.xx.",
  ".xnxx..",
  "vnxxxyx",
  "..xyy..",
]);

/** the pen, nib down: a dark glossy barrel with one long highlight, its
 *  clip standing off the right side, a pale trim ring, the steel nib with
 *  its breather hole and slit. Then the same pen leaning over to write, in
 *  two steps, its nib's point (the last row) wet with ink */
const UPRIGHT = [
  "..mbd..",
  ".mHbbd.",
  ".mHbbd.",
  ".mHGGHG",
  ".mHbbdG",
  ".mHbbdG",
  ".mHbbdG",
  ".mHbbdH",
  ".mHbbd.",
  ".HHGGS.",
  "..mbd..",
  ".HHGGS.",
  ".HGkGS.",
  ".HGkGS.",
  "..HcS..",
  "..HcS..",
  "...H...",
];
const LEANING = [
  "......mbd..",
  ".....mHbbd.",
  "....mHbbbd.",
  "....mHbbGHG",
  "....mHGGbdG",
  "...mHbbbdG.",
  "...mHbbbdG.",
  "...mHbbdGH.",
  "..mHbbbd...",
  "..HHGbbd...",
  "...bHGG....",
  ".HHGbdS....",
  ".HGGGGS....",
  ".HGkGS.....",
  ".HGkGS.....",
  "..HcS......",
  ".HcS.......",
  ".x.........",
];
const WRITING = [
  "..........mbb..",
  ".........mHbbd.",
  "........mHbbbd.",
  ".......mHGbbd..",
  "......mHbbGGHG.",
  "......mHbbbdG..",
  ".....mHbbbdG...",
  "....mHbbbdHG...",
  "....HGbbd......",
  ".....HGGd......",
  "...HHbGS.......",
  "..HGGbdS.......",
  "..HGkGGS.......",
  ".HGkGGS........",
  ".HcGSS.........",
  ".HcS...........",
  "x..............",
];

/** "jc" in one joined-up stroke, from the j's lead-in to the c's tail: the
 *  way to each next pixel, 0 up and round clockwise to 7 up and left. The
 *  pen's keyframes (`nm-pen-go`) are this walked two pixels a `TICK`, so a
 *  change here needs them redone. */
const FROM = { x: 13, y: 15 };
const STROKE =
  "21211111010445444454454454555667711122121212111211111122345107656555444433222212112";
const WAYS = [
  [0, -1],
  [1, -1],
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
];
/** ms into the hover the pen starts writing, for each two pixels, and when
 *  it dots the j */
const WRITE = 600;
const TICK = 24;
const DOT = 1774;

type Ink = { x: number; y: number; letter: string };

/** ink pixels as rows, from their own top-left */
function rowsOf(ink: readonly Ink[]) {
  const x = Math.min(...ink.map((p) => p.x));
  const y = Math.min(...ink.map((p) => p.y));
  const w = Math.max(...ink.map((p) => p.x)) - x + 1;
  const h = Math.max(...ink.map((p) => p.y)) - y + 1;
  const rows = Array.from({ length: h }, () => Array<string>(w).fill("."));
  for (const p of ink) rows[p.y - y][p.x - x] = p.letter;
  return { x, y, rows: rows.map((r) => r.join("")) };
}

/** the writing, two pixels wide: a piece for each tick's bit of it, wet
 *  (`alt`) when it's just written; then the whole of it drying up in a few
 *  frames, each letting go of some of its pixels, which drop a row in the
 *  light's deep shade and are gone in the next */
function writing(): FxPiece[] {
  const path = [FROM];
  for (const way of STROKE) {
    const [dx, dy] = WAYS[Number(way)];
    const last = path[path.length - 1];
    path.push({ x: last.x + dx, y: last.y + dy });
  }
  const bits: { ink: Ink[]; at: number }[] = [];
  const all = new Map<string, Ink>();
  const write = (points: { x: number; y: number }[], at: number) => {
    const fresh = points
      .flatMap(({ x, y }) => [x, x + 1].map((px) => ({ x: px, y, letter: "x" })))
      .filter((p) => !all.has(`${p.x},${p.y}`) && all.set(`${p.x},${p.y}`, p));
    if (fresh.length) bits.push({ ink: fresh, at });
  };
  for (let i = 0; i < path.length; i += 2) write(path.slice(i, i + 2), WRITE + (i / 2) * TICK);
  write([{ x: 22, y: 2 }, { x: 22, y: 3 }], DOT);

  const pieces: FxPiece[] = bits.map(({ ink, at }) => {
    const { x, y, rows } = rowsOf(ink);
    return {
      kind: "pen-ink",
      ...sprite(rows),
      alt: rows.map((r) => r.replaceAll("x", "n")),
      x,
      y,
      vars: { "--wrote": `${at}ms` },
    };
  });
  const FRAMES = 5;
  const goes = (p: Ink) => Math.floor(noise(p.x, p.y, 7) * FRAMES);
  for (let f = 0; f < FRAMES; f++) {
    const left = [...all.values()].filter((p) => goes(p) > f);
    const kept = new Set(left.map((p) => `${p.x},${p.y}`));
    const falling = [...all.values()]
      .filter((p) => goes(p) === f && !kept.has(`${p.x},${p.y + 1}`))
      .map((p) => ({ ...p, y: p.y + 1, letter: "y" }));
    const { x, y, rows } = rowsOf([...left, ...falling]);
    pieces.push({ kind: "pen-dry", ...sprite(rows), x, y, order: f });
  }
  return pieces;
}

/** ink thrown up as the nib dips: up out of the splat, out, and down */
const SPLASH = [
  ["...........", "...........", "...........", "..v.....x..", "...x...x..."],
  [".v.......x.", "..x........", "...........", ".x......x..", "..........."],
  ["...........", "v..........", "..........x", ".x.........", ".........y."],
];

export const FOUNTAIN_PEN: Candidate = {
  id: "pen",
  name: "Fountain pen",
  art: splat,
  // hovered, the pen dips its nib in the splat, hops over to its right and
  // signs "jc" in the light, then hops back; the ink dries up. It's all
  // behind the splat, so the nib goes down into it
  fx: {
    name: "pen",
    under: [
      ...writing(),
      { kind: "pen", ...sprite(UPRIGHT), x: 0, y: 0 },
      { kind: "pen-lean", ...sprite(LEANING), x: 2, y: -1 },
      { kind: "pen-write", ...sprite(WRITING), x: 3, y: 0 },
    ],
    over: SPLASH.map((rows, order) => ({ kind: "pen-splash", ...sprite(rows), x: -2, y: 15, order })),
    ms: 3000,
    back: 450,
  },
};

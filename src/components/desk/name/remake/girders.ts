/**
 * The last N of CHEN, redrawn by hand: steel beams (see `objects2.ts`).
 */

import { sprite } from "../objects";
import type { Candidate, FxPiece } from "../objects2";
import { Grid, noise } from "../raster";

/** steel beams bolted into an N, all three painted in the light. Each is an
 *  I-beam seen side-on: a bright flange down each edge, the web sunk in
 *  shade between them. The one across lies over the two uprights, its web
 *  a step brighter, with a dark gap where it crosses them. Bare grey steel
 *  plates hold them: a gusset with a corner cut off over each joint, a
 *  bolt in each of its corners (a lit head, its shadow under it), and a
 *  small plate with two bolts on each loose end. */
const N = [
  "HHHHHHHHH....HHHHH",
  "GGGGGGGGS....GGGGS",
  "GHGGGGGHS....GHGHS",
  "GcGGGGGcS....GcGcS",
  "GHGGGHGS.....SSSSS",
  "GcGGGcSx.....vxzzx",
  "SSSSSSyyx....vxzzx",
  "vxkvxzyyx....vxzzx",
  "vxzkvxzyyx...vxzzx",
  "vxzkvxzyyx...vxzzx",
  "vxzzkvxzyyx..vxzzx",
  "vxzzkvxzyyx..vxzzx",
  "vxzzx.vxzyyx.vxzzx",
  "vxzzx.vxzyyx.vxzzx",
  "vxzzx..vxzyyxkxzzx",
  "vxzzx..vxzyyxkxzzx",
  "vxzzx...vxzyyxkzzx",
  "vxzzx...vxzyHHHHHH",
  "vxzzx....vxHGGGGGS",
  "HHHHH....vHGHGGGHS",
  "GGGGS....GGGcGGGcS",
  "GHGHS....GHGGGGGHS",
  "GcGcS....GcGGGGGcS",
  "SSSSS....SSSSSSSSS",
];

/* ── what both effects are drawn with ──────────────────────────────────────── */

/** the canvas each frame is drawn on: its top-left from the letter's, its
 *  size (its bottom is the letter's foot) */
const X0 = -12;
const Y0 = -6;
const canvas = () => new Grid(50, 30);
const dot = (g: Grid, x: number, y: number, letter: string) => g.put(x - X0, y - Y0, letter);

/** a piece shown (or, for a `girder-part`, hidden) for `d` ms from `t` */
const timed = (kind: string, art: readonly string[], x: number, y: number, t: number, d: number): FxPiece => ({
  kind,
  ...sprite(art),
  x,
  y,
  vars: { "--t": `${t}ms`, "--d": `${d}ms` },
});

/** a run of frames from `from` to `to`, one every `step` ms, each drawn by
 *  `draw` for the time it comes on; ones that come out the same are one */
function film(from: number, to: number, step: number, draw: (g: Grid, t: number) => void): FxPiece[] {
  const shots: { rows: string[]; t: number; end: number }[] = [];
  for (let t = from; t < to; t += step) {
    const g = canvas();
    draw(g, t);
    const rows = g.rows();
    const last = shots[shots.length - 1];
    const end = Math.min(t + step, to);
    if (last && last.rows.join() === rows.join()) last.end = end;
    else shots.push({ rows, t, end });
  }
  return shots
    .filter((s) => s.rows.some((r) => /[^.]/.test(r)))
    .map((s) => timed("girder", s.rows, X0, Y0, s.t, s.end - s.t));
}

/** the beam across at rest: half a pixel over for each one down, hung from
 *  the middle of the top left plate */
const REST = (Math.atan(0.5) * 180) / Math.PI;
const JOINT = { x: 4, y: 3 };

/** the beam's left edge and its section on row `y`, hung at `deg` from
 *  straight down (to the right). At rest it's the drawing's own. */
function beamRow(deg: number, y: number) {
  const a = (deg * Math.PI) / 180;
  const w = Math.round(5.37 / Math.cos(a));
  const left = Math.round(JOINT.x + (y + 0.5 - JOINT.y) * Math.tan(a) - w / 2);
  return { left, section: w > 5 ? "vxzyyx" : "vxzyx" };
}

/* ── the loose beam ────────────────────────────────────────────────────────── */

/** the two uprights, whole, and the plate on the right one's loose end */
const UPRIGHTS = [
  ".............HHHHH",
  ".............GGGGS",
  ".............GHGHS",
  ".............GcGcS",
  ".............SSSSS",
  ...Array<string>(18).fill("vxzzx........vxzzx"),
];

/** the plates in front of the beam. The bottom right one's bolts are out:
 *  a black hole for each. */
const PLATES = [
  "HHHHHHHHH.........",
  "GGGGGGGGS.........",
  "GHGGGGGHS.........",
  "GcGGGGGcS.........",
  "GHGGGHGS..........",
  "GcGGGcS...........",
  "SSSSSS............",
  ...Array<string>(10).fill(".................."),
  "............HHHHHH",
  "...........HGGGGGS",
  "HHHHH.....HGkGGGkS",
  "GGGGS....GGGGGGGGS",
  "GHGHS....GkGGGGGkS",
  "GcGcS....GGGGGGGGS",
  "SSSSS....SSSSSSSSS",
];

/** when the beam drops out of its plate, and when it's back in it */
const DROP = 400;
const CLUNK = 1580;
/** how long the beam is, from its joint */
const LENGTH = 18.5;

/** the beam hung at `deg`: its end cut square, a bolt hole in it, a dark gap
 *  where it crosses an upright */
function beam(g: Grid, deg: number) {
  const a = (deg * Math.PI) / 180;
  const along = (x: number, y: number) => (x + 0.5 - JOINT.x) * Math.sin(a) + (y + 0.5 - JOINT.y) * Math.cos(a);
  for (let y = 4; y < 24; y++) {
    const { left, section } = beamRow(deg, y);
    for (let i = -1; i <= section.length; i++) {
      const x = left + i;
      const far = along(x, y);
      if (far > LENGTH) continue;
      if (section[i]) dot(g, x, y, section[i]);
      else if (UPRIGHTS[y]?.[x] && UPRIGHTS[y][x] !== ".") dot(g, x, y, "k");
    }
  }
  const hole = LENGTH - 1.5;
  dot(g, Math.floor(JOINT.x + hole * Math.sin(a)), Math.floor(JOINT.y + hole * Math.cos(a)), "k");
}

/** the swing: the angle it's at at each turn, and when */
const TURNS = [
  { t: DROP + 60, deg: 24 },
  { t: DROP + 420, deg: -17 },
  { t: DROP + 700, deg: 12 },
  { t: DROP + 920, deg: -6 },
];
function angle(t: number) {
  if (t < TURNS[0].t) return TURNS[0].deg; // slips, and catches
  const n = TURNS.findIndex((k) => k.t > t);
  if (n < 0) {
    // the last one gathers speed all the way up into its place
    const from = TURNS[TURNS.length - 1];
    return from.deg + (REST - from.deg) * ((t - from.t) / (CLUNK - from.t)) ** 1.8;
  }
  const [from, to] = [TURNS[n - 1], TURNS[n]];
  return from.deg + ((to.deg - from.deg) * (1 - Math.cos((Math.PI * (t - from.t)) / (to.t - from.t)))) / 2;
}

/** the bottom right plate's bolts: where each is, when it pops out, the
 *  column it lands at on the ground, and when it zips back in */
const BOLTS = [
  { x: 12, y: 19, pop: 220, lands: 19, home: 1700 },
  { x: 16, y: 19, pop: 270, lands: 23, home: 1770 },
  { x: 16, y: 21, pop: 330, lands: 27, home: 1840 },
  { x: 10, y: 21, pop: 380, lands: 6, home: 1910 },
];
const FLIGHT = 420;
const BOUNCE = 120;
const ZIP = 100;

/** a bolt out of its hole, a quarter turn on each time; the last is how it
 *  lies */
const TUMBLE = [
  ["HHS", ".G.", ".S."],
  ["..H", "GGG", "..S"],
  [".G.", ".G.", "HHS"],
  ["H..", "GGG", "S.."],
];

/** the bolts at `t`: shaking loose, over and down onto the ground, a little
 *  bounce, and later straight back to their holes, glinting as they're in */
function bolts(g: Grid, t: number) {
  for (const b of BOLTS) {
    const put = (rows: readonly string[], x: number, y: number) =>
      g.stamp(rows, Math.round(x) - X0, Math.round(y) - Y0);
    const back = b.home - ZIP;
    if (t < b.pop) {
      if (t >= 40 && Math.floor((t + b.x * 10) / 40) % 2) put(["HH", "Hc"], b.x, b.y - 1);
    } else if (t < b.pop + FLIGHT) {
      const s = (t - b.pop + 20) / FLIGHT;
      const x = b.x - 1 + (b.lands - b.x + 1) * s;
      const y = b.y - 1 + (22 - b.y) * s - 4 * 10 * s * (1 - s);
      put(TUMBLE[Math.floor(s * 7) % 4], x, y);
    } else if (t < back) {
      const s = Math.min(1, (t - b.pop - FLIGHT) / BOUNCE);
      put(TUMBLE[3], b.lands, 21 - 4 * 2 * s * (1 - s));
    } else if (t < b.home) {
      const s = (t - back) / ZIP;
      put(TUMBLE[0], b.lands + (b.x - 1 - b.lands) * s, 21 + (b.y - 1 - 21) * s);
    } else if (t < b.home + 60) {
      put([".n.", "nnn", ".n."], b.x - 1, b.y - 1);
    }
  }
}

function looseBeam(): FxPiece[] {
  const still = canvas();
  beam(still, REST); // its bolt hole and its end are behind the plate
  return [
    timed("girder-part", still.rows(), X0, Y0, DROP, CLUNK - DROP),
    ...film(DROP, CLUNK, 40, (g, t) => beam(g, angle(t))),
    { kind: "girder-plates", ...sprite(PLATES), x: 0, y: 0 },
    ...BOLTS.map((b) => timed("girder-part", ["H", "c"], b.x, b.y, b.pop, b.home - b.pop)),
    ...film(0, 1980, 20, bolts),
  ];
}

export const GIRDERS: Candidate = {
  id: "girders",
  name: "Loose beam",
  art: sprite(UPRIGHTS),
  // hovered, the bottom right plate's bolts pop out and the beam across
  // drops, swings from its other end, and is heaved back up and bolted in
  fx: { name: "girder-loose", over: looseBeam(), ms: 1900, back: 200 },
};

/* ── the welder ────────────────────────────────────────────────────────────── */

/** when the arc strikes, when it starts down the beam, when it gets to the
 *  other plate, and the rows it goes between */
const STRIKE = 60;
const CRAWL = 260;
const ARRIVE = 1120;
const TOP = 6;
const FOOT = 18;

/** where the arc is at `t`: down the middle of the beam's web */
function arc(t: number) {
  const s = Math.max(0, Math.min(1, (t - CRAWL) / (ARRIVE - CRAWL)));
  const y = Math.round(TOP + (FOOT - TOP) * s);
  return { x: beamRow(REST, y).left + 3, y };
}

/** the arc itself, flickering between two shapes, and its last flash */
const ARC = [
  ["..n..", "..n..", "nnnnn", "..n..", "..n.."],
  ["v...v", ".nnn.", ".nnn.", ".nnn.", "v...v"],
];
const FLASH = [
  "....n....",
  "....n....",
  "..v.n.v..",
  "...nnn...",
  "nnnnnnnnn",
  "...nnn...",
  "..v.n.v..",
  "....n....",
  "....n....",
];

/** the sparks thrown off it: when and where each starts, how fast it goes
 *  (px a second) and how long it lives. A few at a time on the way down, a
 *  burst at the end. */
const SPARKS = [
  ...Array.from({ length: 34 }, (_, n) => ({ n, t: STRIKE + 40 + n * 30, push: 1 })),
  ...Array.from({ length: 26 }, (_, n) => ({ n: n + 40, t: ARRIVE, push: 1.45 })),
].map(({ n, t, push }) => ({
  t,
  ...arc(t),
  dx: (n % 2 ? 1 : -1) * (10 + 34 * noise(n, 1)) * push,
  dy: -(22 + 46 * noise(n, 2)) * push,
  life: 320 + 220 * noise(n, 3),
}));
const FALL = 190;

function weld(g: Grid, t: number) {
  // the seam behind it, cooling
  for (let y = TOP + 1; y < FOOT; y++) {
    const x = beamRow(REST, y).left + 2;
    const passed = CRAWL + ((y - TOP) / (FOOT - TOP)) * (ARRIVE - CRAWL);
    const age = t - passed;
    if (age < 0 || N[y][x + 1] === "G" || N[y][x + 1] === "H") continue;
    const hot = age < 140 ? "nnn" : age < 280 ? "vnv" : age < 420 ? "xvx" : age < 560 ? "yxx" : "";
    [...hot].forEach((c, i) => dot(g, x + i, y, c));
  }
  for (const s of SPARKS) {
    const age = t - s.t;
    if (age < 0 || age >= s.life) continue;
    const sec = age / 1000;
    const y = Math.round(s.y + s.dy * sec + FALL * sec * sec);
    if (y > 23) continue;
    const old = age / s.life;
    dot(g, Math.round(s.x + s.dx * sec), y, old < 0.45 ? "n" : old < 0.75 ? "v" : "y");
  }
  const at = arc(t);
  // it strikes, goes out, and catches
  const lit = (t >= STRIKE && t < STRIKE + 40) || (t >= STRIKE + 80 && t < ARRIVE);
  const shape = t >= ARRIVE && t < ARRIVE + 80 ? FLASH : lit ? ARC[Math.floor(t / 40) % 2] : [];
  g.stamp(shape, at.x - X0 - (shape.length >> 1), at.y - Y0 - (shape.length >> 1));
}

/** the same, with another hover effect on trial */
export const GIRDERS_2: Candidate = {
  id: "girders-weld",
  name: "Welder",
  art: sprite(N),
  // hovered, a welder's arc crawls down the beam across, throwing sparks,
  // the seam behind it glowing till it cools
  fx: { name: "girder-weld", over: film(STRIKE, 1800, 40, weld), ms: 1650, back: 150 },
};

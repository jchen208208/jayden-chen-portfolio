/**
 * Objects 2: the name spelled in everyday things bent into each letter's
 * shape, worked out with Jayden a letter at a time. Each letter has the one
 * he picked; a letter can still take a few candidates on trial (the dev
 * panel switches between them), and one with none is the plain shaded face
 * (`letters.ts`).
 *
 * Drawn the way `objects.ts` is: greys lit from the upper left, and one part
 * per object in the theme's light, which switches on as the letter lands.
 *
 * Imports nothing at runtime, so a plain script can load it to draw the art
 * out for a look.
 */

import { CAP } from "./letters";
import { Art, BLACK, DARK, METAL, sprite, type ObjectArt } from "./objects";
import { capsule, ellipse, Grid, minus, poly, rect, ring, union, within, type Shape } from "./raster";
import { BAMBOO_GATE } from "./remake/bambooGate";
import { FOUNTAIN_PEN, ICICLE, ROCKET, SCREWDRIVER } from "./remake/bang";
import { BOOKSHELF } from "./remake/bookshelf";
import { CANDY_CANE } from "./remake/candyCane";
import { CHEESE } from "./remake/cheese";
import { CPP } from "./remake/cpp";
import { DUMBBELL } from "./remake/dumbbell";
import { EIFFEL_TOWER } from "./remake/eiffelTower";
import { GIRDERS } from "./remake/girders";
import { LEMON_SLICE } from "./remake/lemonSlice";
import { CANDLE, LOLLIPOP, TENNIS_CAN } from "./remake/letterI";
import { MARTINI_GLASS } from "./remake/martiniGlass";
import { PIPES } from "./remake/pipes";
import type { Critter } from "../sections/critters";

/** a creature hiding in an object and peeking out of it, as the Critters
 *  name's do over their letters (`peekers.ts`): its head's left edge at
 *  column `at`, hidden below row `edge`, `rest` rows of it out at rest and
 *  `up` with its letter hovered */
export type ObjectPeek = { critter: Critter; at: number; edge: number; rest: number; up: number };

/** a bit of a letter's art that its hover effect moves or switches — CSS
 *  `.nm-<kind>` (and `.nm-<kind>-in` inside it) in globals.css */
export type FxPiece = {
  kind: string;
  /** its greys, and its light */
  rows: readonly string[];
  lit: readonly string[];
  /** another look for its light, which its CSS can switch in */
  alt?: readonly string[];
  /** its top-left, from the letter's */
  x: number;
  y: number;
  /** its place in a run of pieces */
  order?: number;
  /** which of a few places its effect can play: each play picks one at
   *  random (`NameArt`), and only that place's pieces show */
  spot?: number;
  /** a box, from the letter's top-left, it only shows inside — for one
   *  that comes up from behind an edge; it stays put while the piece moves */
  clip?: { x: number; y: number; w: number; h: number };
};

/** what a letter does when it's hovered: hovering starts it and it plays
 *  out — `.nm-fx-<name>` on its slot, `.nm-playing` while it plays — with
 *  pieces drawn over its face. `ms` it takes before it starts putting
 *  itself back, and `back` ms to do that (they match its CSS). */
export type Fx = { name: string; over?: FxPiece[]; ms: number; back: number };

/** a letter that pops onto the letter before as its garnish, when that one
 *  has a `perch`: hovering either plays both. It shrinks and flies there in
 *  `lands` ms, turning a quarter turn anticlockwise on the way (so its left
 *  edge ends up facing down), and is jammed on as `piece` — a small copy of
 *  itself, hand drawn turned, that the other letter's edge cuts into —
 *  while the other's effect plays; then it takes `back` ms flying home. */
export type Garnish = { name: string; piece: FxPiece; lands: number; back: number };

export type Candidate = {
  id: string;
  name: string;
  art: ObjectArt;
  peek?: ObjectPeek;
  fx?: Fx;
  garnish?: Garnish;
  /** where a garnish sits on it: the garnish's top-left */
  perch?: { x: number; y: number };
  /** columns at the left of its art that hang out past the letter's edge
   *  (the letter's own box starts after them) */
  hang?: number;
};

/* ── J ─────────────────────────────────────────────────────────────────────── */

/** a candy cane turned upside down, its crook the J's hook: a white tube
 *  with stripes winding round it, which light up */
function candyCane(): ObjectArt {
  const a = new Art(14);
  const stem = union(rect(9.5, 1, 13.5, 17), rect(10.5, 0, 12.5, 1));
  const crook = within(ring(7.5, 17, 6, 6.5, 4), rect(0, 17, 14, 24));
  const tip = union(rect(1.5, 14.5, 5.5, 17), rect(2.5, 13.5, 4.5, 14.5));
  const tube = union(stem, crook, tip);
  a.part(tube, METAL);
  // the stripes: diagonal bands that wind round the tube, lit on the side
  // facing the light
  const stripe: Shape = (x, y) => tube(x, y) && (((Math.floor(x) + Math.floor(y)) % 6) + 6) % 6 < 2;
  a.glow(stripe, (x, y) => (!tube(x - 1, y + 0.5) || !tube(x + 0.5, y - 1) ? "v" : !tube(x + 1, y + 0.5) || !tube(x + 0.5, y + 1) ? "y" : "x"), "S");
  return a.done();
}

/* ── A ─────────────────────────────────────────────────────────────────────── */

/** a souvenir Eiffel Tower: the arch between its feet is the A's hole, its
 *  first deck the crossbar; ironwork picked out in a darker grey, the beacon
 *  on top in the light */
function eiffelTower(): ObjectArt {
  const a = new Art(16);
  const mid = 8;
  // how far out from the middle the tower's sides are at row y: a slim
  // spire, then flaring out faster and faster to its feet
  const half = (y: number) => (y < 3 ? 0.6 : y < 10 ? 0.8 + ((y - 3) / 7) * 1.4 : 2.3 + 5.7 * ((y - 10) / 14) ** 1.5);
  const body: Shape = (x, y) => y >= 1 && Math.abs(x - mid) <= half(y);
  // between the two decks the legs are open in the middle; under the first
  // deck, the arch
  const open = union(
    (x, y) => y > 10.5 && y < 15 && Math.abs(x - mid) <= half(y) - 1.8,
    ellipse(mid, 24.5, 4.3, 6.2),
  );
  const tower = minus(body, open);
  a.part(tower, METAL);
  // the ironwork: a criss-cross picked out darker through the legs
  const inside: Shape = (x, y) => tower(x - 1, y) && tower(x + 1, y) && tower(x, y - 1) && tower(x, y + 1);
  a.flat((x, y) => {
    if (y < 3 || !inside(x, y)) return false;
    const i = Math.floor(x);
    const j = Math.floor(y);
    return (((i + j) % 4) + 4) % 4 === 0 || (((i - j) % 4) + 4) % 4 === 0;
  }, "S");
  // the decks: the second, and the first — the A's crossbar, wider than the
  // legs, a rail along its top
  a.part(rect(5, 9.5, 11, 11), METAL);
  a.part(rect(1.5, 15, 14.5, 17.5), METAL);
  a.flat(rect(2, 15, 14, 16), "H");
  for (let x = 2.5; x < 14; x += 2) a.flat(rect(x, 16, x + 1, 17), "S");
  // its feet
  a.part(union(rect(0, 22.5, 3.5, 24), rect(12.5, 22.5, 16, 24)), DARK);
  // the beacon on the tip
  a.glow(rect(7.5, 0, 8.5, 1.5), (x, y) => (y < 1 ? "v" : "x"), "a");
  return a.done();
}

/* ── Y ─────────────────────────────────────────────────────────────────────── */

/** a martini glass: the bowl the Y's V, full of a drink in the light, an
 *  olive on a pick in it, the stem and foot below. Hovered, a straw drops
 *  in from the left and it's drunk: the drink's light comes as a piece a
 *  row, top down, each with its row as the surface for when the rows over
 *  it have gone — the olive stays */
function martiniGlass(): { art: ObjectArt; sip: FxPiece[] } {
  const a = new Art(15);
  const bowl = poly([
    [0, 1.5],
    [15, 1.5],
    [8.6, 13],
    [6.4, 13],
  ]);
  a.part(bowl, METAL);
  // the stem and the foot
  a.part(rect(6.5, 12.5, 8.5, 22.5), METAL);
  a.part(union(rect(2, 22, 13, 24), ellipse(7.5, 23, 6.5, 1.5)), METAL);
  a.flat(rect(4, 22, 11, 23), "H");
  // the pick, leaning in from the top right
  const pick = capsule(9.6, 7.5, 14.2, 0.6, 0.55);
  // the drink: the bowl inside its glass, below the surface
  const inner: Shape = (x, y) => bowl(x - 1, y) && bowl(x + 1, y) && bowl(x, y + 1) && y >= 4;
  const olive = ellipse(9.5, 8, 1.7, 1.7);
  const drink = minus(inner, pick, olive);
  a.flat(drink, "S");
  const light = new Grid(15, CAP);
  light.fill(drink, (x, y) => (y < 5 ? "v" : x < 4 + (y - 5) * 0.4 ? "w" : "x"));
  // the pick over it, and the olive on the pick, its pimento in the middle
  a.flat(minus(pick, olive), "a");
  a.glow(olive, (x, y) => (x < 9 && y < 8 ? "y" : x > 9 && y > 8 ? "n" : "z"), "b");
  a.light.put(9, 8, "x");
  const sip: FxPiece[] = light
    .rows()
    .map((row, y) => ({ row, y }))
    .filter(({ row }) => /[^.]/.test(row))
    .map(({ row, y }, order) => ({
      kind: "sip",
      rows: [],
      lit: [row],
      alt: [row.replace(/[^.]/g, "v")],
      x: 0,
      y,
      order,
    }));
  // the straw, a bendy one two px wide: up out of the drink leaning left a
  // pixel every two rows, its ribbed neck kinked at the rim, and its short
  // top reaching off to the left. White, striped every two px in the
  // light's deep shades so it shows through the drink; the neck grey ribs.
  const line: [row: number, x: number][] = [];
  for (let r = 10; r >= 0; r--) line.push([r, 6 - Math.floor((10 - r) / 2)]);
  line.push([-1, 0], [-2, -1], [-3, -2], [-3, -3], [-4, -4]);
  const NECK = [11, 12];
  const straw = new Grid(12, 15);
  line.forEach(([r, x], n) => {
    const pair = NECK.includes(n) ? (n % 2 ? "GS" : "HG") : Math.floor(n / 2) % 2 ? "yz" : "HG";
    straw.put(x + 4, r + 4, pair[0]);
    straw.put(x + 5, r + 4, pair[1]);
  });
  sip.push({ kind: "straw", ...sprite(straw.rows()), x: -4, y: -4 });
  return { art: a.done(), sip };
}

/* ── D ─────────────────────────────────────────────────────────────────────── */

/** half a lemon slice, its cut edge up the left: the rind round it, the
 *  pith, and the segments fanning out from the middle in the light */
function lemonSlice(): ObjectArt {
  const a = new Art(15);
  const cx = 0.5;
  const half = rect(0, 0, 15, 24);
  const disc = within(ellipse(cx, 12, 14.5, 12), half);
  const pithBand = within(ellipse(cx, 12, 13.2, 10.8), half);
  const flesh = within(ellipse(cx, 12, 12.2, 9.8), half);
  a.part(disc, METAL);
  // the rind, in the light's deep shades
  a.glow(minus(disc, pithBand), (x, y) => (x < 7 && y < 12 ? "y" : "z"));
  // the pith: the band inside the rind, the lines between the segments,
  // the core in the middle of the cut
  a.flat(pithBand, "H");
  const seams: Shape = (x, y) => {
    const ang = Math.atan2(y - 12, x - cx);
    const step = Math.PI / 5;
    const off = ang - Math.round(ang / step) * step;
    return Math.abs(Math.hypot(x - cx, y - 12) * Math.sin(off)) < 0.5;
  };
  const core = ellipse(cx, 12, 2.8, 2.8);
  a.flat(within(core, flesh), "H");
  // the segments, lit along their top edges
  const segments = minus(flesh, seams, core, rect(0, 0, 1, 24));
  a.glow(segments, (x, y) => (!segments(x, y - 1) ? "v" : !segments(x, y + 1) ? "y" : "x"), "G");
  return a.done();
}

/** the lemon slice as the martini's garnish: it shrinks to this, a small
 *  half slice turned cut edge down — rind round its top, four segments
 *  fanning up from the core — jammed down over the glass's rim */
const LEMON_GARNISH: Garnish = {
  name: "garnish",
  piece: {
    kind: "perched",
    ...sprite([
      "...yyyyy...",
      "..yvvHvvz..",
      ".yHxxHxxHz.",
      "yxxHxHxHxxz",
      "yxxxHHHxxxz",
      "zyyyHHHyyyz",
    ]),
    x: 0,
    y: 0,
  },
  lands: 450,
  back: 450,
};

/* ── E ─────────────────────────────────────────────────────────────────────── */

/** a wall shelf: the rail up the left, three shelves, books on the middle
 *  one (two of them in the light), a potted cactus in the light on the
 *  bottom one */
function wallShelf(): ObjectArt {
  const a = new Art(13);
  // the rail, screwed to the wall
  a.part(rect(0, 0, 3, 24), DARK);
  a.px(1, 6, "c");
  a.px(1, 17, "c");
  // the shelves and their brackets
  a.part(union(rect(0, 0, 13, 2), rect(0, 11, 11, 13), rect(0, 22, 13, 24)), METAL);
  for (const y of [2, 13]) {
    a.part(
      poly([
        [3, y],
        [6, y],
        [3, y + 3],
      ]),
      DARK,
    );
  }
  // what stands on the shelves, by hand (`sprite`): middle shelf, four
  // books, a band round each spine — pale, lit, dark, deep-lit; bottom
  // shelf, a little cactus with two arms in its pot
  const things = sprite([
    ".............",
    ".............",
    ".............",
    ".....wx......",
    ".....yy..yz..",
    "...HGwx..vv..",
    "...SSwxmbyz..",
    "...HGwxccyz..",
    "...HGwxmbyz..",
    "...SSyyccvv..",
    "...HGwxmbyz..",
    ".............",
    ".............",
    ".............",
    "......v......",
    ".....vxy.w...",
    "...w.vxyyy...",
    "...xxvxy.....",
    "....HGGGS....",
    ".....amb.....",
    ".....amb.....",
    ".....mbd.....",
  ]);
  a.base.stamp(things.rows, 0, 0);
  a.light.stamp(things.lit, 0, 0);
  return a.done();
}

/* ── N ─────────────────────────────────────────────────────────────────────── */

/** plumbing, like a cartoon pipe: up from its floor flange, bent smoothly
 *  over the top, down across, bent back round under and up to an open
 *  rim. Each bend is an elbow fitting in the light, a touch fatter than
 *  the pipe, with a ring across it at each end where it slips over; a
 *  ghost lives in it and peeks out of the rim (`GHOST`) */
function pipes(): ObjectArt {
  const W = 16;
  const a = new Art(W);
  const PIPE = 2;
  const FIT = 2.5;
  // the pipe's centre line bends round a small circle at each corner: up the
  // left at x 2, over the top-left one, down across, round under the
  // bottom-right one and up the right at x 14 — the two bends the same
  // turned round, the run across leaving each one tangent, through the middle
  const RC = 1.2;
  const c1: [number, number] = [2 + RC, RC + FIT];
  const c2: [number, number] = [W - c1[0], CAP - c1[1]];
  const on1 = (f: number): [number, number] => [c1[0] + RC * Math.cos(f), c1[1] + RC * Math.sin(f)];
  const miss = (f: number) => {
    const [px, py] = on1(f);
    return (W / 2 - px) * Math.cos(f) + (CAP / 2 - py) * Math.sin(f);
  };
  let lo = 1.5 * Math.PI;
  let hi = 2 * Math.PI;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    if (Math.sign(miss(m)) === Math.sign(miss(lo))) lo = m;
    else hi = m;
  }
  const f1 = lo;
  const p1 = on1(f1);
  const p2: [number, number] = [W - p1[0], CAP - p1[1]];
  const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
  const run: [number, number] = [(p2[0] - p1[0]) / len, (p2[1] - p1[1]) / len];
  // how far a point is from a straight run (from `o`, along `d`, `l` long),
  // and how far along it; from a bend (only within its sweep of angles)
  const along = (x: number, y: number, o: [number, number], d: [number, number], l: number) => {
    const t = (x - o[0]) * d[0] + (y - o[1]) * d[1];
    const off = Math.abs((x - o[0]) * d[1] - (y - o[1]) * d[0]);
    return t >= 0 && t <= l ? { off, t } : undefined;
  };
  const round = (x: number, y: number, c: [number, number], from: number, to: number) => {
    let f = Math.atan2(y - c[1], x - c[0]);
    while (f < from) f += 2 * Math.PI;
    return f <= to ? Math.abs(Math.hypot(x - c[0], y - c[1]) - RC) : Infinity;
  };
  const bend1 = (x: number, y: number) => round(x, y, c1, Math.PI, f1);
  const bend2 = (x: number, y: number) => round(x, y, c2, 0, f1 - Math.PI);
  const pipe: Shape = (x, y) =>
    Math.min(
      along(x, y, [2, c1[1]], [0, 1], CAP - c1[1])?.off ?? Infinity,
      bend1(x, y),
      along(x, y, p1, run, len)?.off ?? Infinity,
      bend2(x, y),
      along(x, y, [14, c2[1]], [0, -1], c2[1])?.off ?? Infinity,
    ) <= PIPE;
  a.part(pipe, METAL);
  // the flange on the floor, bolted down, and the rim of the open end
  a.part(rect(0, 22, 5.5, 24), DARK);
  a.px(4, 22, "c");
  a.part(rect(11, 0, 16, 2), DARK);
  a.flat(rect(12, 0, 15, 1), "c");
  // the elbows, over the bends: round the bend and a little way along both
  // pipes, crimped across with two rings at each end, as a gutter's is
  const STUB = 3.2;
  const elbow = (
    bend: (x: number, y: number) => number,
    c: [number, number],
    legs: [[number, number], [number, number]][],
  ) => {
    // the crimps run straight across the whole elbow, two rings measured
    // along its upright end (the other end's rings would cross them)
    const [[o, d]] = legs;
    const crimp = (y: number) => {
      const t = (y - o[1]) * d[1];
      return (t > STUB - 1 && t <= STUB) || (t > STUB - 2.6 && t < STUB - 1.6);
    };
    const where = (x: number, y: number) => {
      const inBend = bend(x, y) <= FIT || Math.hypot(x - c[0], y - c[1]) <= FIT - RC;
      const inLeg = legs.some(([lo, ld]) => {
        const at = along(x, y, lo, ld, STUB);
        return at && at.off <= FIT;
      });
      return inBend || inLeg ? { ring: crimp(y) } : undefined;
    };
    const on = (x: number, y: number) => x >= 0 && x < W && y >= 0 && y < CAP && !!where(x + 0.5, y + 0.5);
    for (let y = 0; y < CAP; y++) {
      for (let x = 0; x < W; x++) {
        const w = on(x, y) && where(x + 0.5, y + 0.5);
        if (!w) continue;
        const lit = !on(x - 1, y) || !on(x, y - 1);
        const dark = !on(x + 1, y) || !on(x, y + 1);
        a.px(x, y, w.ring ? "b" : lit ? "a" : dark ? "b" : "m");
        a.light.put(x, y, w.ring ? "z" : lit ? "v" : dark ? "y" : "x");
      }
    }
  };
  elbow(bend1, c1, [
    [[2, c1[1]], [0, 1]],
    [p1, run],
  ]);
  elbow(bend2, c2, [
    [[14, c2[1]], [0, -1]],
    [p2, [-run[0], -run[1]]],
  ]);
  return a.done();
}

/** the ghost in the pipes, in white, shaded in the palest of the light — the
 *  Experience creatures' grid (`sections/critters.ts`); it peeks out of the
 *  pipe's open end and hangs on to the rim when it's up */
const GHOST: Critter = {
  head: [
    "..www..",
    ".wwwwp.",
    "wwwwwwp",
    "wkwwwkp",
    "wkwwwkp",
    "wwwwwwp",
    "wwwkwwp",
    "wwwwwwp",
  ],
  blink: { from: 3, rows: ["wwwwwwp"] },
  // its fingers curled over the rim
  paws: [".w...w.", ".w...w.", ".p...p."],
  rest: 5,
  up: 7,
};

/* ── C ─────────────────────────────────────────────────────────────────────── */

/** the C++ logo without its hexagon: the bold white C, and its "++" in
 *  the light */
function cpp(): ObjectArt {
  const a = new Art(16);
  const c = minus(
    ring(6.5, 12, 6.5, 12, 4),
    poly([
      [6.5, 12],
      [17, 3],
      [17, 21],
    ]),
  );
  a.part(c, METAL);
  // the first plus tucked inside the C, the second out in its mouth
  for (const cx of [7, 13]) {
    const plus = union(rect(cx - 2, 12, cx + 3, 13), rect(cx, 10, cx + 1, 15));
    a.glow(plus, (x, y) => (x === cx && y === 12 ? "v" : x < cx || y < 12 ? "x" : "y"), "S");
  }
  return a.done();
}

/* ── H ─────────────────────────────────────────────────────────────────────── */

/** a dumbbell side-on, standing on its two plates: a collar inside each,
 *  the handle across, its knurled grip in the light */
function dumbbell(): ObjectArt {
  const a = new Art(16);
  // the handle, its knurled grip in the light
  const grip = rect(5.5, 10.5, 10.5, 13.5);
  a.part(rect(4, 10.5, 12, 13.5), METAL);
  a.glow(grip, (x, y) => (y === 10 ? "v" : y === 12 ? "y" : (x + y) % 2 ? "x" : "z"));
  // each end: a collar, a big plate, a smaller plate outside it
  const plate = (x0: number, x1: number, y0: number, y1: number) =>
    union(rect(x0, y0 + 1, x1, y1 - 1), rect(x0 + 0.5, y0, x1 - 0.5, y1));
  a.part(union(rect(4.5, 9.5, 5.5, 14.5), rect(10.5, 9.5, 11.5, 14.5)), BLACK);
  a.part(union(plate(2, 4.5, 0, 24), plate(11.5, 14, 0, 24)), METAL);
  a.part(union(plate(0, 2, 4, 20), plate(14, 16, 4, 20)), DARK);
  a.flat(union(rect(3, 2, 3.5, 22), rect(12.5, 2, 13, 22)), "S");
  return a.done();
}

/** the dumbbell's left arm, for its hover: the fist up at the left, the
 *  forearm down to the elbow, the upper arm running right to the shoulder
 *  (left open: it goes on into the dumbbell), the biceps bulging over it.
 *  `#` is the arm, `-` a crease. As it pops out, and flexed, the biceps
 *  bunched up against the forearm. */
const ARM = {
  rest: [
    ".###....",
    "#####...",
    "#####...",
    "#####...",
    ".###....",
    ".###....",
    ".###.##.",
    ".#######",
    ".##-####",
    "########",
    "########",
    ".#######",
    "..######",
  ],
  flexed: [
    ".###....",
    "#####...",
    "#####...",
    "#####.#.",
    ".###.###",
    ".###-###",
    ".###-###",
    ".##-####",
    ".##-####",
    "########",
    "########",
    ".#######",
    "..######",
  ],
};

/** an arm in white (the light's near-white), its lower and outer edges in
 *  the light's palest, its creases in its deep shade; `open` is the
 *  shoulder's side, which isn't an edge */
function armArt(mask: readonly string[], open: "left" | "right"): string[] {
  const w = mask[0].length;
  const on = (x: number, y: number): boolean =>
    open === "right" && x >= w
      ? on(w - 1, y)
      : open === "left" && x < 0
        ? on(0, y)
        : "#-".includes(mask[y]?.[x] ?? ".");
  return mask.map((row, y) =>
    [...row]
      .map((c, x) => (c === "." ? "." : c === "-" ? "y" : !on(x, y + 1) || !on(x + 1, y) ? "v" : "n"))
      .join(""),
  );
}

/** the dumbbell's hover: an arm out of each side, as if it were the
 *  dumbbell's own, the upper arms out level from the small plates and the
 *  fists up past its top — flexed (`alt`) as it plays. Turned round for the
 *  right one; `order` says which side, for where each one grows out from. */
function flexArms(): FxPiece[] {
  const flip = (m: readonly string[]) => m.map((r) => [...r].reverse().join(""));
  const w = ARM.rest[0].length;
  // the upper arm level with the top of the small plates' flat
  const y = 11 - ARM.rest.length;
  return [
    { kind: "arm", rows: [], lit: armArt(ARM.rest, "right"), alt: armArt(ARM.flexed, "right"), x: -w, y, order: 0 },
    {
      kind: "arm",
      rows: [],
      lit: armArt(flip(ARM.rest), "left"),
      alt: armArt(flip(ARM.flexed), "left"),
      x: 16,
      y,
      order: 1,
    },
  ];
}

/* ── E, CHEN's ─────────────────────────────────────────────────────────────── */

/** an E cut from a block of Swiss cheese, in the light: its holes go
 *  right through it, rounded, and several are bitten into its edges.
 *  Drawn by hand — a hole this small only reads round placed pixel by
 *  pixel, worked out by maths it comes out a plus */
function cheese(): ObjectArt {
  // # cheese, . a hole right through, o a dent sunk into it
  const rows = [
    "########....#",
    "##..#####..##",
    "#....#####oo#",
    "##..######oo#",
    "#############",
    "#####........",
    "#oo##........",
    "#oo##........",
    "#####........",
    "###########..",
    "######..###..",
    "#####....##..",
    "######..###..",
    "###########..",
    "#####........",
    ".####........",
    "..###........",
    "..###........",
    ".####........",
    "#############",
    "######oo#..##",
    "######oo#..##",
    "####..#######",
    "###....######",
  ];
  const a = new Art(rows[0].length);
  const on = (x: number, y: number) => rows[y]?.[x] === "#" || rows[y]?.[x] === "o";
  const dent = (x: number, y: number) => rows[y]?.[x] === "o";
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c === ".") return;
      // a dent: its upper half in its own shadow, the lower catching less
      if (c === "o") {
        a.px(x, y, "S");
        a.light.put(x, y, dent(x, y - 1) ? "y" : "z");
        return;
      }
      // lit along every top and left edge — the outline's, each hole's
      // lower lip, and the lip under each dent — shaded along every bottom
      // and right one
      const top = !on(x - 1, y) || !on(x, y - 1) || dent(x, y - 1);
      const under = !on(x + 1, y) || !on(x, y + 1);
      a.px(x, y, top ? "H" : under ? "S" : "G");
      a.light.put(x, y, top ? "v" : under ? "y" : "x");
    }),
  );
  return a.done();
}

/** a mouse's head, face on, for the cheese's hover, drawn the way the
 *  pipes' ghost is: white, shaded down its right in the light's palest, tall
 *  black eyes. Two round ears with their insides in the light, a blush in
 *  the light on each cheek, its face narrowing to a nose in the light's
 *  deep shade — and outlined, as the ghost isn't, so it shows on the
 *  cheese (the ghost's on the dark). `blink` is drawn over it: the top of
 *  each eye white, so they're shut. */
const MOUSE = {
  head: [
    ".ccc...ccc.",
    "cnxxc.cxxvc",
    "cnxxcccxxvc",
    ".cnnnnnnvc.",
    ".cnknnnkvc.",
    ".cnknnnkvc.",
    ".cxnnnnnxc.",
    "..cnnynvc..",
    "...ccccc...",
  ],
  blink: ["...........", "...........", "...........", "...........", "...n...n..."],
};

/** the cheese's hover: a mouse climbs up out of one of its three holes
 *  (the top arm's, the middle arm's, the bottom arm's) — each a `spot`, one
 *  picked at random each time. It shows only above the hole's bottom edge,
 *  so it comes up out of the hole a row at a time, its chin on that edge
 *  once it's up, its face over the hole. */
function mice(): FxPiece[] {
  const head = sprite(MOUSE.head);
  const h = MOUSE.head.length;
  // each hole's bottom edge, and the head's left edge, its nose (column 5)
  // over the hole's middle
  const at = [
    { x: -2, edge: 4 },
    { x: 1, edge: 13 },
    { x: 4, edge: 22 },
  ];
  return at.map(({ x, edge }, spot) => ({
    kind: "mouse",
    ...head,
    alt: MOUSE.blink,
    x,
    y: edge - h,
    spot,
    clip: { x: x - 2, y: edge - h - 4, w: MOUSE.head[0].length + 4, h: h + 4 },
  }));
}

/* ── N, CHEN's ─────────────────────────────────────────────────────────────── */

/** steel girders bolted into an N: two upright beams and one across, each
 *  an I-beam seen side-on (a flange down each edge, the web between),
 *  painted in the light; bare steel plates bolted over the joints, a
 *  screw in each corner */
function girders(): ObjectArt {
  const W = 16;
  const a = new Art(W);
  // each row of a beam: a flange down each edge, the near one casting a
  // line of shadow onto the flat web
  const paint = (x0: number, x1: number) => (x: number) =>
    x === x0 ? "v" : x === x1 ? "y" : x === x0 + 1 ? "z" : "x";
  const beam = (shape: Shape) => {
    a.part(shape, METAL);
    for (let y = 0; y < CAP; y++) {
      const xs: number[] = [];
      for (let x = 0; x < W; x++) if (shape(x + 0.5, y + 0.5)) xs.push(x);
      if (!xs.length) continue;
      const shade = paint(xs[0], xs[xs.length - 1]);
      for (const x of xs) a.light.put(x, y, shade(x));
    }
  };
  // the one across first, the uprights over its ends
  beam(
    poly([
      [1.6, 0],
      [6.4, 0],
      [14.4, 24],
      [9.6, 24],
    ]),
  );
  beam(rect(0, 0, 5, CAP));
  beam(rect(11, 0, W, CAP));
  // the plates, bolted over the joints and the ends: bare steel, a screw
  // in each corner
  const plate = (x0: number, y0: number, x1: number, y1: number) => {
    const r = rect(x0, y0, x1, y1);
    a.part(r, METAL);
    for (let y = Math.floor(y0); y < y1; y++) for (let x = Math.floor(x0); x < x1; x++) a.light.clear(x, y);
    for (const [x, y] of [
      [x0 + 1, y0 + 1],
      [x1 - 2, y0 + 1],
      [x0 + 1, y1 - 2],
      [x1 - 2, y1 - 2],
    ]) {
      a.px(Math.floor(x), Math.floor(y), "c");
    }
  };
  plate(0, 0, 8, 5);
  plate(8, 19, W, CAP);
  plate(0, 20, 5, CAP);
  plate(11, 0, W, 4);
  return a.done();
}

/* ── H, the "Hi!"'s ────────────────────────────────────────────────────────── */

/** how many columns of the bamboo gate's art hang out past its letter's
 *  left edge: the sprig of leaves off its left stalk */
const BAMBOO_HANG = 8;

/** a bamboo gate, after Jayden's references: two stalks cut on a slant at
 *  the top and a third across them, lashed on with cord. Grey,
 *  striped down each stalk (a lit edge, a shine that breaks here and
 *  there, the body, a shade, a dark edge), a collar standing out round
 *  each node, and the cut showing its pale face. A sprig of two leaves in
 *  the light grows off the left stalk's upper node, out past the letter
 *  (`BAMBOO_HANG`). Drawn by hand: at this size a node, a cut or a leaf
 *  only reads placed pixel by pixel. */
function bambooGate(): ObjectArt {
  const X = BAMBOO_HANG;
  const g = new Grid(X + 17, CAP);
  // `_` takes a pixel away, for the cut
  const draw = (rows: readonly string[], x0: number, y0: number) =>
    rows.forEach((row, j) =>
      [...row].forEach((c, i) => (c === "_" ? g.clear(x0 + i, y0 + j) : g.put(x0 + i, y0 + j, c))),
    );
  const stalk = (x0: number, top: number, breaks: number[], nodes: number[]) => {
    for (let y = top; y < CAP; y++) {
      [..."GHGmS"].forEach((c, i) => g.put(X + x0 + i, y, i === 1 && breaks.includes(y) ? "G" : c));
    }
    for (const y of nodes) draw(["aHHHHHb", "bSSSSSb"], X + x0 - 1, y);
    // the cut: its pale face ringed by the stalk's wall
    draw(["__bbb", "_bHHb", "bHHHb", "bHHbS", "GbbGS"], X + x0, top);
  };
  stalk(0, 0, [4, 13, 20], [7, 18]);
  stalk(11, 1, [9, 21], [6, 17]);
  // the one across, between them, its stripes running along it
  [..."HGGS"].forEach((c, j) => {
    for (let x = 5; x < 11; x++) g.put(X + x, 10 + j, c);
  });
  // the cord, wound round each stalk over and under it
  for (const x0 of [0, 11]) {
    for (const y of [9, 14]) draw(["mbbbb"], X + x0, y);
  }
  // the sprig: a twig up off the node, a leaf up and a leaf out
  draw(
    ["v.......", ".vx.....", ".vxx....", "..xxy...", "...yyz..", ".vvvvzz.", "vxxxxyyz", ".yyy...."],
    0,
    0,
  );
  return sprite(g.rows());
}

/* ── i, the "Hi!"'s ────────────────────────────────────────────────────────── */

/** a candle in a little dish: the wax the i's stem, a drip running down
 *  its front and one bulging out at its side, and its flame the dot, in
 *  the light, over a wick standing in the gap */
function candle(): ObjectArt {
  return sprite([
    "...x...",
    "..xx...",
    "..xvx..",
    ".xvvxy.",
    ".xvvvy.",
    "..yzy..",
    "...b...",
    "...b...",
    ".HHHHH.",
    "HHHHHS.",
    "HHGHGS.",
    ".HGHGS.",
    ".HGHGS.",
    ".HGGGS.",
    ".HGGGS.",
    ".HGGGS.",
    ".HGGGS.",
    ".HGGGS.",
    ".HGGGS.",
    ".HGGGS.",
    ".HGGGS.",
    ".HGGGS.",
    "ammmmmb",
    ".bbbbb.",
  ]);
}

/** a tennis ball, 5 across: its seam a curve down the middle, `h` its lit
 *  side, `b` its body, `s` the seam, `d` its shade */
const BALL = [".hbs.", "hbsbb", "bbsbd", "bbsbd", ".dds."];
const ball = (tones: Record<string, string>) => BALL.map((r) => [...r].map((c) => tones[c] ?? c).join(""));

/** a can of tennis balls with its lid off: a clear tube, the two balls
 *  still in it showing through dimmer, and the third bounced out over it —
 *  the i's dot — the balls in the light */
function tennisCan(): ObjectArt {
  const g = new Grid(7, CAP);
  g.stamp(ball({ h: "w", b: "x", s: "v", d: "y" }), 1, 0);
  // the tube: its rim, its walls, its base
  for (let y = 9; y < 21; y++) {
    g.put(0, y, "H");
    g.put(6, y, "S");
  }
  g.stamp(["HHHHHHS"], 0, 8);
  g.stamp(["HHHHHHS", "HGGGGGS", "SSSSSSb"], 0, 21);
  // a shine down the empty plastic
  g.stamp(["c", "c"], 1, 9);
  // the two left in it, behind the plastic
  for (const y of [11, 16]) g.stamp(ball({ h: "x", b: "y", s: "w", d: "z" }), 1, y);
  return sprite(g.rows());
}

/** a lollipop: a round swirl in the light, the i's dot, on a paper stick */
function lollipop(): ObjectArt {
  return sprite([
    "..xxx..",
    ".xvvvx.",
    "xvxxxvx",
    "xvxvxvx",
    "xvxxvvy",
    ".yvxxy.",
    "..yyy..",
    "..HGS..",
    "..HGS..",
    "..HGS..",
    "..HGS..",
    "..HGS..",
    "..HGS..",
    "..HGS..",
    "..HGS..",
    "..HGS..",
    "..HGS..",
    "..HGS..",
    "..HGS..",
    "..HGS..",
    "..HGS..",
    "..HGS..",
    "..HGS..",
    "..SSS..",
  ]);
}

/* ── !, the "Hi!"'s ────────────────────────────────────────────────────────── */

/** a screwdriver over a screw: its ridged handle in the light, a ferrule,
 *  the shaft down to its tip — the bang's bar — and the screw standing
 *  under it, the dot, its slot up */
function screwdriver(): ObjectArt {
  return sprite([
    ".vxxy.",
    "vwxxxy",
    "vwyxyy",
    "vwyxyy",
    "vwyxyy",
    "vwyxyy",
    "vwyxyy",
    "vwxxxy",
    ".yyyz.",
    ".HGGS.",
    "..HS..",
    "..HS..",
    "..HS..",
    "..HS..",
    "..HS..",
    "..HS..",
    "..SS..",
    "......",
    ".HccS.",
    "HHGGGS",
    "SSSSSS",
    ".HHGS.",
    "..HS..",
    "..S...",
  ]);
}

/** a fountain pen, nib down: its barrel dark, a clip down the cap, a pale
 *  band, the steel nib with its slit and breather hole — the bar — and a
 *  drop of ink in the light falling off it, the dot */
function fountainPen(): ObjectArt {
  return sprite([
    ".amb.",
    "amHmb",
    "amHmb",
    "amHmb",
    "amHmb",
    "amHmb",
    "amamb",
    "HHHHS",
    "ammmb",
    "ammmb",
    "ammmb",
    ".amb.",
    "HHHGS",
    "HHcGS",
    ".HcS.",
    ".HcS.",
    "..H..",
    ".....",
    "..y..",
    ".xyz.",
    "xyyyz",
    "yyyyz",
    "yyyzz",
    ".zzz.",
  ]);
}

/** an icicle hanging off a gutter's edge, a little one beside it, lumpy
 *  where it froze in drips — the bar — and a drop of meltwater in the
 *  light falling off its point, the dot */
function icicle(): ObjectArt {
  return sprite([
    "aaaaaaa",
    "bbbbbbb",
    "HHHGSHS",
    "HHHGSHS",
    ".HHGSHS",
    ".HHGS.S",
    ".HHGGS.",
    ".HHGS..",
    "..HGS..",
    "..HGS..",
    "..HHS..",
    "..HS...",
    "..HS...",
    "..HS...",
    "..H....",
    "..H....",
    "..S....",
    ".......",
    "..w....",
    ".vwx...",
    "vvwwx..",
    "wvwwx..",
    "xwwxy..",
    ".xxy...",
  ]);
}

/** a rocket, nose up: a porthole in its body, fins out at its foot, its
 *  nozzle — the bar — and a ball of exhaust in the light under it, the
 *  dot */
function rocket(): ObjectArt {
  return sprite([
    "...H...",
    "..HGS..",
    "..HGS..",
    ".HHGGS.",
    ".HGGGS.",
    ".HbbbS.",
    ".HbcbS.",
    ".HbbbS.",
    ".HGGGS.",
    ".HGGGS.",
    ".HGGGS.",
    "aHGGGSb",
    "aHGGGSb",
    "aSSSSSb",
    "a.mmb.b",
    "b.bbd.d",
    ".......",
    ".......",
    "..yxy..",
    ".xvvxy.",
    "xvvvvxy",
    "xvvvxyz",
    ".yxxyz.",
    "..yzz..",
  ]);
}

/* ── the name ──────────────────────────────────────────────────────────────── */

const MARTINI = martiniGlass();

/** each letter of "JAYDEN CHEN" in order: its candidates, the first the
 *  default. An empty list is a letter not drawn yet. The first is the
 *  redrawn one (`remake/`, 2026-12-21); the `-v1` after it is the drawing it
 *  replaces, kept to compare on the dev panel. */
export const OBJECTS2: Candidate[][] = [
  [
    CANDY_CANE,
    { id: "cane-v1", name: "Candy cane (old)", art: candyCane() },
  ],
  [
    EIFFEL_TOWER,
    { id: "eiffel-v1", name: "Eiffel Tower (old)", art: eiffelTower() },
  ],
  [
    MARTINI_GLASS,
    {
      id: "martini-v1",
      name: "Martini glass (old)",
      art: MARTINI.art,
      // hovered, a straw drops in, it's drunk dry, and it's poured back; a
      // garnish sits jammed down over its rim's right end
      fx: { name: "sip", over: MARTINI.sip, ms: 1300, back: 400 },
      perch: { x: 9, y: -1 },
    },
  ],
  [
    LEMON_SLICE,
    { id: "lemon-v1", name: "Lemon slice (old)", art: lemonSlice(), garnish: LEMON_GARNISH },
  ],
  [
    BOOKSHELF,
    { id: "shelf-v1", name: "Wall shelf (old)", art: wallShelf() },
  ],
  [
    PIPES,
    {
      id: "pipes-v1",
      name: "Pipes (old)",
      art: pipes(),
      peek: { critter: GHOST, at: 10, edge: 0, rest: GHOST.rest, up: GHOST.up },
    },
  ],
  [
    CPP,
    { id: "cpp-v1", name: "C++ (old)", art: cpp() },
  ],
  [
    DUMBBELL,
    {
      id: "dumbbell-v1",
      name: "Dumbbell (old)",
      art: dumbbell(),
      // hovered, it grows arms out of its sides, shoving the C and the E
      // out of the way, flexes them twice and puts them away
      fx: { name: "flex", over: flexArms(), ms: 1150, back: 300 },
    },
  ],
  [
    CHEESE,
    {
      id: "cheese-v1",
      name: "Cheese (old)",
      art: cheese(),
      // hovered, a mouse climbs up out of one of its holes at random,
      // sniffs, blinks and drops back in
      fx: { name: "mouse", over: mice(), ms: 1250, back: 200 },
    },
  ],
  [
    GIRDERS,
    { id: "girders-v1", name: "Steel beams (old)", art: girders() },
  ],
];

/** each letter of the "Hi!" under the desk, the same way */
export const HI_OBJECTS2: Candidate[][] = [
  [
    BAMBOO_GATE,
    { id: "bamboo-v1", name: "Bamboo gate (old)", art: bambooGate(), hang: BAMBOO_HANG },
  ],
  [
    CANDLE,
    TENNIS_CAN,
    LOLLIPOP,
    { id: "candle-v1", name: "Candle (old)", art: candle() },
    { id: "tennis-v1", name: "Tennis-ball can (old)", art: tennisCan() },
    { id: "lollipop-v1", name: "Lollipop (old)", art: lollipop() },
  ],
  [
    SCREWDRIVER,
    FOUNTAIN_PEN,
    ICICLE,
    ROCKET,
    { id: "screwdriver-v1", name: "Screwdriver (old)", art: screwdriver() },
    { id: "pen-v1", name: "Fountain pen (old)", art: fountainPen() },
    { id: "icicle-v1", name: "Icicle (old)", art: icicle() },
    { id: "rocket-v1", name: "Rocket (old)", art: rocket() },
  ],
];

/** the letters' candidates for `text`: the "Hi!"'s, or the name's */
export function listFor(text: string): Candidate[][] {
  return text === "Hi!" ? HI_OBJECTS2 : OBJECTS2;
}

/** the candidate picked for letter `index` (by id), or its first */
export function candidateFor(index: number, id?: string, letters: Candidate[][] = OBJECTS2): Candidate | undefined {
  const list = letters[index] ?? [];
  return list.find((c) => c.id === id) ?? list[0];
}

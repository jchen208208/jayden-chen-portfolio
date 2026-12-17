/**
 * Objects 2: the name spelled in everyday things bent into each letter's
 * shape, worked out with Jayden a letter at a time. A letter can have a few
 * candidates on trial (the dev panel switches between them); one that has
 * none yet is the plain shaded face (`letters.ts`).
 *
 * Drawn the way `objects.ts` is: greys lit from the upper left, and one part
 * per object in the theme's light, which switches on as the letter lands.
 *
 * Imports nothing at runtime, so a plain script can load it to draw the art
 * out for a look.
 */

import { CAP } from "./letters";
import { Art, BLACK, DARK, METAL, type ObjectArt } from "./objects";
import { capsule, ellipse, Grid, minus, poly, rect, ring, union, within, type Shape } from "./raster";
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
};

/** a hand-drawn sprite: greys as they are, and a light letter in the light
 *  over the grey it shows while it's off */
const OFF: Record<string, string> = { v: "H", w: "G", x: "G", y: "S", z: "b" };
function sprite(mask: readonly string[]): { rows: string[]; lit: string[] } {
  return {
    rows: mask.map((r) => [...r].map((c) => OFF[c] ?? c).join("")),
    lit: mask.map((r) => [...r].map((c) => (OFF[c] ? c : ".")).join("")),
  };
}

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

/** a snorkel: a straight tube with a bright splash guard on top, a keeper
 *  clip halfway down, and a ribbed flexible bend round to the mouthpiece */
function snorkel(): ObjectArt {
  const a = new Art(14);
  // the flexible bend, dark silicone, a rib across it every so often
  const bend = within(ring(7.5, 16.5, 5.5, 7, 3.5), rect(0, 16.5, 14, 24));
  a.part(union(bend, rect(2, 13, 5.5, 16.5)), BLACK);
  for (const deg of [30, 60, 90, 120, 150]) {
    const r = (deg * Math.PI) / 180;
    for (let k = 2.6; k <= 6.6; k += 0.5) {
      a.px(Math.floor(7.5 + Math.cos(r) * k * (5.5 / 7)), Math.floor(16.5 + Math.sin(r) * k), "d");
    }
  }
  // the mouthpiece on its end: a rounded lip with the mouth hole in it
  a.part(ellipse(3.75, 12.5, 3.6, 1.6), BLACK);
  a.flat(rect(2.5, 12, 5, 13), "k");
  // the tube
  a.part(rect(9.5, 5, 13, 17), METAL);
  // the keeper clip
  a.part(rect(7.5, 8, 10, 11), BLACK);
  // the dry top: wider than the tube, rounded, slotted vents; in the light
  const guard = union(rect(8.5, 1, 14, 4.5), ellipse(11.25, 1.2, 2.75, 1.2), rect(9, 4.5, 13.5, 5.5));
  a.glow(guard, (x, y) => (y === 4 && x > 9 && x < 13 ? "y" : y < 1 || x < 9 ? "v" : "x"), "m");
  a.light.fill(union(rect(10, 2, 11, 3), rect(12, 2, 13, 3)), "z");
  return a.done();
}

/** a fish hook on its line: a bobber in the light above the eye, the shank
 *  down, round the bend and up to its barbed point */
function fishHook(): ObjectArt {
  const a = new Art(14);
  // the line, up out of the frame and down to the eye
  a.flat(rect(11, 0, 12, 8), "a");
  // the eye: a little ring the line's tied through
  a.base.stamp([".HH.", "H..S", "H..S", ".SS."], 10, 7);
  // the shank, the bend, and up the other side
  a.part(
    union(rect(10, 11, 13, 18), within(ring(7, 18, 6, 5.5, 3), rect(0, 18, 14, 24)), rect(1, 14, 4, 18)),
    METAL,
  );
  // the point, tapering, and its barb: a tooth off the inside, pointing
  // back down, a gap between it and the point
  a.base.stamp([".H..", ".HS.", ".HG.", ".HGS", ".HS.S"], 0, 9);
  // a glint round the bend
  a.px(4, 21, "H");
  a.px(5, 22, "H");
  // the bobber on the line: its top half in the light, its bottom pale,
  // a band round its middle, a little stick on top
  const bob = ellipse(11.5, 4.5, 3.4, 3.2);
  a.part(within(bob, rect(0, 4.5, 14, 24)), METAL);
  a.glow(within(bob, rect(0, 0, 14, 4.5)), (x, y) => (x < 11 && y < 3 ? "v" : "x"), "m");
  const band = within(bob, rect(0, 4, 14, 5));
  a.flat(band, "S");
  a.light.fill(band, "y");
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

/** a camera tripod: two legs splayed out to the sides and one straight
 *  down behind, a spreader across them for the crossbar, a little camera on
 *  the head with its recording light on */
function tripod(): ObjectArt {
  const a = new Art(16);
  // the back leg, behind the others
  a.part(rect(7.5, 12, 8.5, 22.5), DARK);
  // the two front legs and their feet
  a.part(union(capsule(7, 8, 1.4, 22.6, 1.15), capsule(9, 8, 14.6, 22.6, 1.15)), METAL);
  a.part(union(rect(0, 22.5, 3, 24), rect(13, 22.5, 16, 24), rect(7, 22.5, 9, 24)), BLACK);
  // the spreader: the crossbar, with its hub on the centre column
  a.part(rect(3, 15, 13, 16.5), DARK);
  a.part(rect(6.5, 14.5, 9.5, 17), BLACK);
  // the centre column and the pan head, its handle out to the side
  a.part(rect(7, 6.5, 9, 14.5), METAL);
  a.part(rect(5.5, 5.5, 10.5, 7.5), BLACK);
  a.part(capsule(5.5, 6.5, 1.5, 8.5, 0.7), BLACK);
  // the camera: body, lens out the front, a bump for the viewfinder
  a.part(rect(4, 1, 11.5, 5.5), DARK);
  a.part(rect(5, 0, 7.5, 1), DARK);
  a.part(rect(11.5, 1.5, 15, 5), METAL);
  a.flat(rect(14, 2, 15, 4.5), "c");
  // its recording light
  a.glow(rect(9.5, 2, 10.5, 3), "x", "b");
  return a.done();
}

/** a stepladder from the side: two legs meeting at its top cap, a tread
 *  off the front leg at each step, the spreader across for the crossbar —
 *  and a paint can left on top, its paint in the light */
function stepladder(): ObjectArt {
  const a = new Art(16);
  const front = (y: number) => 6.2 - ((y - 6) / 18) * 4.8;
  // the legs
  a.part(capsule(9.6, 6.5, 14.6, 23.2, 1.3), DARK);
  a.part(capsule(6.4, 6.5, 1.4, 23.2, 1.3), METAL);
  // the treads, sticking back off the front leg
  for (const y of [10, 14.5, 19]) {
    const x = Math.round(front(y));
    a.part(rect(x, y, x + 4, y + 1.5), METAL);
  }
  // the spreader: the crossbar, hinged at both ends
  a.part(rect(4, 16.5, 12.5, 17.5), DARK);
  a.flat(rect(4, 16.5, 5, 17.5), "c");
  a.flat(rect(11.5, 16.5, 12.5, 17.5), "c");
  // the top cap
  a.part(rect(4.5, 5, 11.5, 7.5), BLACK);
  // feet
  a.part(union(rect(0, 22.5, 3, 24), rect(13, 22.5, 16, 24)), BLACK);
  // the paint can on top: its body, the rim, paint over the rim and a drip
  a.part(rect(5, 1, 11, 5), METAL);
  a.flat(rect(5, 2, 11, 2.6), "S");
  a.glow(union(rect(5, 0.5, 11, 1.5), rect(9, 1.5, 10, 3.5)), (x, y) => (y < 1 ? "v" : "x"), "m");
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

/** a slingshot: the forked frame and its wrapped grip, the band strung
 *  between its tips down to a pouch with a stone in it, in the light */
function slingshot2(): ObjectArt {
  const a = new Art(15);
  // the frame: the fork with knobbed tips, and the handle
  a.part(
    union(
      capsule(2.4, 2.2, 7.5, 12.5, 1.9),
      capsule(12.6, 2.2, 7.5, 12.5, 1.9),
      ellipse(2.4, 1.9, 2.3, 1.9),
      ellipse(12.6, 1.9, 2.3, 1.9),
      rect(5.75, 11, 9.25, 23),
      ellipse(7.5, 23, 1.75, 1),
    ),
    METAL,
  );
  // the grip's wrap
  a.part(rect(5.5, 15, 9.5, 22), DARK);
  for (let y = 16; y < 22; y += 2) a.flat(rect(5.5, y, 9.5, y + 1), "b");
  // the band, tied round each tip and down to the pouch
  a.flat(union(rect(1, 3, 4, 4), rect(11, 3, 14, 4)), "S");
  const band = union(capsule(3.4, 3.8, 6.2, 8.4, 0.5), capsule(11.6, 3.8, 8.8, 8.4, 0.5));
  a.glow(band, "y", "S");
  // the pouch, the stone sitting in it
  const pouch = union(rect(5.5, 7.5, 9.5, 10), ellipse(7.5, 10, 2, 0.9));
  a.glow(pouch, (x, y) => (y > 9 ? "z" : "y"), "S");
  a.glow(ellipse(7.5, 7.6, 1.6, 1.4), (x, y) => (x < 7.5 && y < 7.5 ? "v" : "x"), "a");
  return a.done();
}

/* ── D ─────────────────────────────────────────────────────────────────────── */

/** an archery bow: the string straight down the left, the limbs bowing
 *  round the right, an arrow nocked across at the grip, its fletching and
 *  head in the light */
function bow(): ObjectArt {
  const a = new Art(15);
  // the limbs, thickest at the grip and tapering to the tips
  const limb: Shape = (x, y) => {
    if (x < 1.5) return false;
    const dx = (x - 1.5) / 11;
    const dy = (y - 12) / 12;
    const r = Math.hypot(dx, dy);
    const t = (1.4 + 2.2 * (1 - dy * dy)) / 11;
    return r <= 1 && r >= 1 - t;
  };
  a.part(limb, METAL);
  // the nocks at its tips
  a.part(union(rect(1, 0, 3.5, 1.5), rect(1, 22.5, 3.5, 24)), DARK);
  // the grip, wrapped
  a.part(rect(8.5, 9, 12.5, 15), DARK);
  for (const y of [9.5, 13.5]) a.flat(rect(8.5, y, 12.5, y + 1), "b");
  // the string
  a.flat(rect(1, 1, 2, 23), "a");
  // the arrow: the shaft across, the fletching at the string, the head past
  // the grip
  a.flat(rect(2, 11.5, 12.5, 12.5), "H");
  const fletching = union(
    poly([
      [2, 9.5],
      [6, 11.5],
      [2, 11.5],
    ]),
    poly([
      [2, 14.5],
      [6, 12.5],
      [2, 12.5],
    ]),
  );
  a.glow(fletching, (x, y) => (y < 11 ? "v" : y > 13 ? "y" : "x"), "G");
  const head = poly([
    [12, 9.5],
    [15.2, 12],
    [12, 14.5],
  ]);
  a.glow(head, (x, y) => (y < 12 ? "v" : "y"), "H");
  return a.done();
}

/** a locking D carabiner: the body in the light (anodised), the gate the
 *  D's straight side in grey, its locking sleeve screwed down over it */
function carabiner(): ObjectArt {
  const a = new Art(15);
  const outer = union(
    rect(3, 0, 7, 24),
    rect(0, 3, 7, 21),
    ellipse(3, 3, 3, 3),
    ellipse(3, 21, 3, 3),
    within(ellipse(7, 12, 8, 12), rect(7, 0, 15, 24)),
  );
  const hole = union(rect(4, 4, 7, 20), within(ellipse(7, 12, 4.5, 8), rect(7, 0, 15, 24)));
  const body = minus(outer, hole, rect(0, 4.5, 4, 19.5));
  a.part(body, METAL);
  a.glow(body, (x, y) =>
    !body(x - 1, y) || !body(x, y - 1) ? "v" : !body(x + 1, y) || !body(x, y + 1) ? "y" : "x",
  );
  // the gate, a nose gap at its top end, hinged at the bottom
  a.part(rect(1, 5.5, 3.5, 19.5), METAL);
  a.light.put(2, 20, "z");
  // the locking sleeve over the gate, ribbed
  a.part(rect(0.5, 12, 4, 18.5), DARK);
  for (const y of [13, 15, 17]) a.flat(rect(0.5, y, 4, y + 1), "b");
  return a.done();
}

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

/** a fork, stylised: the handle stood up as the spine, three tines out to
 *  the right, a meatball on the middle one in the light */
function fork(): ObjectArt {
  const a = new Art(13);
  // the tines: out of a flared neck off the handle, tapering to points
  for (const [y, len] of [
    [1, 13],
    [11, 12.5],
    [21, 13],
  ] as const) {
    a.part(
      union(
        rect(4, y, len - 2.5, y + 2),
        poly([
          [len - 2.5, y],
          [len, y + 1],
          [len - 2.5, y + 2],
        ]),
        poly([
          [3, y - 2],
          [6.5, y],
          [6.5, y + 2],
          [3, y + 4],
        ]),
      ),
      METAL,
    );
  }
  // the handle, a groove pressed down it
  a.part(union(capsule(2.2, 2, 2.2, 22, 2), rect(0.2, 2, 4.2, 22)), METAL);
  a.flat(rect(1.5, 5, 2.5, 19), "S");
  a.flat(rect(2.5, 5, 3, 19), "H");
  // the meatball, speared through near the middle tine's tip
  const ball = ellipse(7.8, 12, 2, 2);
  a.glow(ball, (x, y) => (x < 7.5 && y < 11.5 ? "v" : x > 8 && y > 12 ? "z" : "x"), "m");
  a.light.put(9, 11, "y");
  a.light.put(7, 13, "y");
  return a.done();
}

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

/** a chest of drawers from the side, every drawer pulled out — the middle
 *  one not as far — and clothes hanging off them in the light: a T-shirt
 *  over the top drawer, a sock off the middle one, trousers over the bottom */
function chestOfDrawers(): ObjectArt {
  const W = 15;
  const a = new Art(W);
  // the chest, on its feet
  a.part(rect(0, 0, 4.5, 23), DARK);
  a.flat(rect(0, 0, 4.5, 1), "a");
  a.part(union(rect(0.5, 23, 1.5, 24), rect(3, 23, 4, 24)), BLACK);
  // the drawers: each one's side, its front, and the knob on the front
  for (const [y0, y1, end] of [
    [1.5, 6, 10],
    [10.5, 14.5, 7],
    [18.5, 23, 10],
  ] as const) {
    a.part(rect(4.5, y0, end, y1), METAL);
    a.flat(rect(4.5, y0, end, y0 + 1), "S");
    a.part(rect(end, y0 - 0.5, end + 1.5, y1 + 0.5), DARK);
    a.px(Math.floor(end + 1.5), Math.floor((y0 + y1) / 2), "c");
  }
  // clothes: a pattern of letters where each one goes and how it's lit,
  // with a dark edge round it so it stands off the drawers
  const hang = (rows: string[], x0: number, y0: number, shade: (c: string, x: number, y: number) => string) => {
    const on = (i: number, j: number) => rows[j]?.[i] !== undefined && rows[j][i] !== ".";
    rows.forEach((row, j) =>
      [...row].forEach((_, i) => {
        if (on(i, j)) return;
        const edge = on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1);
        if (edge && x0 + i < W) a.px(x0 + i, y0 + j, "c");
      }),
    );
    rows.forEach((row, j) =>
      [...row].forEach((c, i) => {
        if (c === ".") return;
        a.px(x0 + i, y0 + j, "a");
        a.light.put(x0 + i, y0 + j, shade(c, i, j));
      }),
    );
  };
  // the T-shirt, hung by its shoulders over the top drawer's front: the
  // neckline dipping between them, short sleeves out, a stripe across it
  hang(
    [".##.##.", "###n###", "#######", ".#####.", ".sssss.", ".#####.", ".#####."],
    8,
    2,
    (c, i) => (c === "s" ? "z" : c === "n" ? "y" : i <= 1 ? "v" : i >= 5 ? "y" : "x"),
  );
  // a striped sock off the middle drawer: the leg, the heel, the foot out
  // to its toe
  hang(
    ["##", "ss", "##", "ss", "###.", "####"],
    7,
    11,
    (c, i, j) => (c === "s" ? "z" : j >= 4 && i >= 2 ? "y" : i === 0 ? "v" : "x"),
  );
  // a pair of trousers over the bottom drawer: the waistband, the two legs
  hang(
    ["wwwww", "#####", "##.##", "##.##", "##.##", "##.##", "##.##"],
    10,
    17,
    (c, i) => (c === "w" ? "z" : i === 0 || i === 3 ? "v" : i === 1 || i === 4 ? "x" : "y"),
  );
  return a.done();
}

/** a coat rack: the board up the left, three hooks tipped up at their
 *  ends, a striped scarf hung over the middle one in the light */
function coatRack(): ObjectArt {
  const a = new Art(13);
  // the board, its two screws
  a.part(union(rect(0, 0.5, 4, 23.5), rect(0.5, 0, 3.5, 24)), DARK);
  for (const y of [6, 17]) {
    a.px(2, y, "H");
    a.px(2, y + 1, "b");
  }
  // the hooks
  for (const [y, end] of [
    [2.5, 11.8],
    [12, 9.8],
    [22, 11.8],
  ] as const) {
    a.part(union(capsule(4, y, end, y, 1), capsule(end, y, end, y - 2.6, 1)), METAL);
    a.part(rect(3.5, y - 1.5, 5, y + 1.5), BLACK);
  }
  // the scarf over the middle hook, its two ends hanging down
  const scarf = union(rect(5.5, 10.5, 8.5, 13.5), rect(5.5, 13.5, 7, 18.5), rect(7, 13.5, 8.5, 17.5));
  a.glow(scarf, (x, y) => (y < 11 ? "v" : y >= 17 && x < 7 ? "y" : Math.floor(y) % 3 === 2 ? "z" : "x"), "a");
  a.flat(union(rect(5.5, 18.5, 6, 19.5), rect(6.5, 18.5, 7, 19.5), rect(7.5, 17.5, 8, 18.5)), "a");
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

/** a carpenter's folding rule, folded up, across and up again: the rule
 *  itself in the light, its marks dark, a rivet at each hinge */
function foldingRuler(): ObjectArt {
  const a = new Art(16);
  const H = 1.75;
  const left = rect(0, 0, 2 * H, 24);
  const right = rect(16 - 2 * H, 0, 16, 24);
  const x0 = H;
  const y0 = H;
  const x1 = 16 - H;
  const y1 = 24 - H;
  const across = capsule(x0, y0, x1, y1, H);
  const rule = union(left, right, across);
  // the marks: down the inner edge of each upright, and along the top edge
  // of the folded leaf — short every two, long every four
  const len = Math.hypot(x1 - x0, y1 - y0);
  const ux = (x1 - x0) / len;
  const uy = (y1 - y0) / len;
  const marks: Shape = (x, y) => {
    const iy = Math.floor(y);
    // a tick every two along the inner edge of each upright, a longer one
    // every eight for the number
    if (left(x, y) && !across(x, y)) {
      return iy % 2 === 1 && x >= 2 * H - (iy % 8 === 5 ? 2 : 1);
    }
    if (right(x, y) && !across(x, y)) {
      return iy % 2 === 1 && x < 16 - 2 * H + (iy % 8 === 1 ? 2 : 1);
    }
    if (!across(x, y)) return false;
    // along the top edge of the folded leaf
    const t = (x - x0) * ux + (y - y0) * uy;
    const c = (x - x0) * uy - (y - y0) * ux;
    if (t < 3 || t > len - 3) return false;
    return Math.floor(t) % 3 === 0 && c > 0.9;
  };
  a.part(left, METAL);
  a.part(right, METAL);
  a.part(across, METAL);
  a.flat(marks, "c");
  const lit = minus(rule, marks);
  a.light.fill(lit, (x, y) => {
    const edge = !rule(x - 1, y) || !rule(x, y - 1);
    const shade = !rule(x + 1, y) || !rule(x, y + 1);
    return edge ? "v" : shade ? "y" : "x";
  });
  // the hinge rivets
  for (const [cx, cy] of [
    [x0, y0],
    [x1, y1],
  ] as const) {
    a.flat(ellipse(cx, cy, 0.9, 0.9), "H");
    a.light.clear(Math.floor(cx), Math.floor(cy));
  }
  return a.done();
}

/** three books, all spines out and no two alike: one standing pale, one
 *  standing grey and shorter, and a thin dark one leaning in the gap
 *  between them, touching them only at its corners. The titles on the spines are
 *  foil, in the light. */
function books(): ObjectArt {
  const W = 16;
  const a = new Art(W);
  // the gap between the two standing, and how wide the leaning book is
  // across each row: a cover, two of pages, a cover
  const L = 4;
  const R = 12;
  const ROW = 4;
  // how far it leans: its top corner touching the left book, its bottom
  // corner on the shelf, the other bottom corner touching the right book
  const thick = (th: number) => ROW * Math.cos(th);
  const reach = (th: number) =>
    L + Math.tan(th) * (CAP - Math.sin(th) * thick(th)) + Math.cos(th) * thick(th);
  let lo = 0;
  let hi = 0.8;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (reach(mid) < R) lo = mid;
    else hi = mid;
  }
  const th = lo;
  const T = thick(th);
  const ux = Math.sin(th);
  const uy = Math.cos(th);
  const nx = Math.cos(th);
  const ny = -Math.sin(th);
  const ay = Math.sin(th) * T;
  const len = (CAP - ay) / uy;
  const A: [number, number] = [L, ay];
  const B: [number, number] = [L + nx * T, ay + ny * T];
  const C: [number, number] = [L + ux * len, CAP];
  const D: [number, number] = [C[0] + nx * T, C[1] + ny * T];
  const lean = poly([A, B, D, C]);
  // row by row, its spine out like the others, the darkest of the three:
  // a band near each end, and its title running down it in the light,
  // slanting with it
  const rows: [number, number, number][] = [];
  for (let y = 0; y < CAP; y++) {
    const xs: number[] = [];
    for (let x = 0; x < W; x++) if (lean(x + 0.5, y + 0.5)) xs.push(x);
    if (xs.length) rows.push([y, xs[0], xs[xs.length - 1]]);
  }
  const top = rows[0][0];
  const bottom = rows[rows.length - 1][0];
  const spineTitle = ["##", ".#", "##", "..", "##", "#.", "#.", "..", "#.", "##", ".#"];
  for (const [y, x0, x1] of rows) {
    for (let x = x0; x <= x1; x++) a.px(x, y, x === x0 ? "m" : x === x1 ? "d" : "b");
    if (y === top + 2 || y === bottom - 2) for (let x = x0 + 1; x < x1; x++) a.px(x, y, "a");
    const glyph = spineTitle[y - (top + 6)];
    if (glyph) {
      [...glyph].forEach((c, j) => {
        if (c === "#" && x0 + 1 + j < x1) {
          a.px(x0 + 1 + j, y, "m");
          a.light.put(x0 + 1 + j, y, "x");
        }
      });
    }
  }

  // the pale book on the left: raised bands, its title running down the
  // spine, the author's name below
  a.part(union(rect(0.5, 0, L - 0.5, 1), rect(0, 1, L, CAP)), METAL);
  a.flat(union(rect(0, 2, L, 2.6), rect(0, 3.4, L, 4), rect(0, 20.5, L, 21.1), rect(0, 21.9, L, 22.5)), "S");
  // the title, running down the spine in little glyphs, and the author
  const text = ["##", "#.", "##", "..", "#.", "##", "#.", "..", "##", ".#", "##", "#.", ".."];
  const author = ["#.", "##"];
  const foil = (rows: string[], top: number, on: string) =>
    rows.forEach((row, i) =>
      [...row].forEach((c, j) => {
        if (c === "#") a.glow(rect(1 + j, top + i, 2 + j, top + i + 1), on, "S");
      }),
    );
  foil(text, 6, "x");
  foil(author, 17, "y");

  // the darker book on the right: shorter, a label near the top with two
  // lines of title on it, a band near the foot
  a.part(union(rect(R + 0.5, 1.5, W - 0.5, 2.5), rect(R, 2.5, W, CAP)), DARK);
  a.flat(rect(R + 0.5, 4.5, W - 0.5, 10), "c");
  a.glow(union(rect(R + 1, 5.5, W - 1, 6.5), rect(R + 1, 7.5, W - 2, 8.5)), (x, y) => (y < 6 ? "v" : "x"), "b");
  a.flat(rect(R, 19.5, W, 20.5), "b");
  return a.done();
}

/* ── C ─────────────────────────────────────────────────────────────────────── */

/** lit on its upper-left edges, shaded on its lower-right — for a part
 *  that's all light */
const litShade = (shape: Shape) => (x: number, y: number) =>
  !shape(x - 1, y) || !shape(x, y - 1) ? "v" : !shape(x + 1, y) || !shape(x, y + 1) ? "y" : "x";

/** a croissant, curled into a C: its rolls fanning round it, the whole
 *  crust in the light */
function croissant(): ObjectArt {
  const a = new Art(14);
  // where round it a point is, from the top horn (−) through the middle
  // (0) to the bottom horn (+); five rolls, the middle one the biggest
  const around = (x: number, y: number) => Math.atan2(y - 12, 10 - x);
  const STEP = 0.72;
  const nearSeam = (x: number, y: number) => {
    const f = around(x, y) / STEP + 0.5;
    return Math.abs(f - Math.round(f));
  };
  const outer = ellipse(7, 12, 7, 12);
  const crescent = minus(outer, ellipse(15, 12, 7.5, 7.5));
  // each roll bulging out between the seams: the outer rim nicked in at
  // every seam
  const rim: Shape = (x, y) => outer(x, y) && !ellipse(7, 12, 6, 11)(x, y);
  const body = minus(crescent, (x, y) => rim(x, y) && nearSeam(x, y) < 0.14);
  const seam: Shape = (x, y) => body(x, y) && nearSeam(x + 0.5, y + 0.5) < 0.1;
  a.part(body, METAL);
  a.flat(seam, "S");
  a.light.fill(body, (x, y) => (seam(x, y) ? "z" : litShade(body)(x, y)));
  return a.done();
}

/** a horseshoe magnet on its side: the body in the light, the classic
 *  coloured magnet, its two poles bare metal */
function magnet(): ObjectArt {
  const a = new Art(14);
  const outer = union(within(ellipse(7, 12, 7, 12), rect(0, 0, 7, 24)), rect(7, 0, 14, 24));
  const hole = union(within(ellipse(7, 12, 3, 7), rect(0, 0, 7, 24)), rect(7, 5, 14, 19));
  const shoe = minus(outer, hole);
  const poles = union(rect(11, 0, 14, 5), rect(11, 19, 14, 24));
  const body = minus(shoe, poles, rect(10, 0, 11, 24));
  a.part(body, DARK);
  a.glow(body, litShade(body));
  a.part(poles, METAL);
  a.flat(within(shoe, rect(10, 0, 11, 24)), "c");
  return a.done();
}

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

/** a spool of thread on its side: the two wooden flanges, the thread
 *  wound across between them in the light, its loose end hanging down */
function spool(): ObjectArt {
  const a = new Art(16);
  // the thread, wound round: a fine line for every turn
  const thread = union(rect(3.5, 8.5, 12.5, 15.5), rect(5, 8, 11, 16));
  a.part(thread, METAL);
  a.glow(
    thread,
    (x, y) => (y <= 8 ? "v" : y >= 15 ? "z" : x % 2 ? "x" : "y"),
    "S",
  );
  // the loose end, hanging down and curling
  const end = union(rect(9, 15, 10, 19), rect(10, 19, 11, 20), rect(9, 20, 10, 21));
  a.glow(end, "y", "G");
  // the flanges, edge on, rounded
  for (const x0 of [0, 12.5]) {
    a.part(
      union(rect(x0, 2, x0 + 3.5, 22), ellipse(x0 + 1.75, 2, 1.75, 2), ellipse(x0 + 1.75, 22, 1.75, 2)),
      DARK,
    );
    a.flat(rect(x0 + 1, 2, x0 + 2, 22), "a");
  }
  return a.done();
}

/* ── E, CHEN's ─────────────────────────────────────────────────────────────── */

/** a pocket knife stood on end, three tools folded out: the blade, the
 *  bottle opener, the screwdriver; its handle in the light */
function pocketKnife(): ObjectArt {
  const a = new Art(13);
  // the blade: a straight back along the top, the edge rising to the point
  a.part(
    poly([
      [3, 0.5],
      [10.5, 0.5],
      [13, 1.2],
      [10.5, 4],
      [3, 4],
    ]),
    METAL,
  );
  a.flat(rect(5, 3, 10.5, 3.6), "H");
  a.px(6, 1, "S");
  // the bottle opener, its hooked lip at the end
  a.part(minus(union(rect(3, 11, 8, 14), rect(8, 10, 10.5, 14)), rect(8.5, 11.5, 10.5, 12.5)), METAL);
  // the screwdriver, narrowing to its flat tip
  a.part(union(rect(3, 20, 10, 23), rect(10, 20.5, 12, 22.5)), METAL);
  a.flat(rect(11.5, 20.5, 12, 22.5), "S");
  // the handle, round-ended, its pivot rivets
  const handle = union(rect(0, 1.5, 4.5, 22.5), ellipse(2.25, 1.6, 2.25, 1.6), ellipse(2.25, 22.4, 2.25, 1.6));
  a.part(handle, DARK);
  a.glow(handle, litShade(handle));
  for (const y of [2, 21]) {
    a.px(2, y, "H");
    a.light.clear(2, y);
  }
  return a.done();
}

/** a three-prong plug stood on end: the body, its grip ridges, the two
 *  flat blades and the shorter round ground pin; an indicator light on it */
function plug(): ObjectArt {
  const a = new Art(13);
  // the blades, each with its hole near the tip, and the round pin
  a.part(union(rect(5, 1, 13, 4), rect(5, 20, 13, 23)), METAL);
  a.px(11, 2, "c");
  a.px(11, 21, "c");
  a.part(union(rect(5, 10.5, 9, 13.5), ellipse(9, 12, 1.5, 1.5)), METAL);
  // the body, a lip where the prongs come out, grip ridges down its back
  a.part(union(rect(0, 1, 5.5, 23), rect(0.5, 0.5, 5, 23.5)), BLACK);
  a.flat(rect(5, 0.5, 5.5, 23.5), "a");
  for (let y = 3; y < 22; y += 2) a.flat(rect(0, y, 1.5, y + 1), "d");
  // the indicator light
  a.glow(rect(2.5, 6, 4, 8), (x, y) => (y === 6 ? "v" : "x"), "c");
  return a.done();
}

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

/* ── the name ──────────────────────────────────────────────────────────────── */

const MARTINI = martiniGlass();

/** each letter of "JAYDEN CHEN" in order: its candidates, the first the
 *  default. An empty list is a letter not drawn yet. */
export const OBJECTS2: Candidate[][] = [
  [
    { id: "cane", name: "Candy cane", art: candyCane() },
    { id: "snorkel", name: "Snorkel", art: snorkel() },
    { id: "hook", name: "Fish hook", art: fishHook() },
  ],
  [
    { id: "eiffel", name: "Eiffel Tower", art: eiffelTower() },
    { id: "tripod", name: "Tripod", art: tripod() },
    { id: "ladder", name: "Stepladder", art: stepladder() },
  ],
  [
    {
      id: "martini",
      name: "Martini glass",
      art: MARTINI.art,
      // hovered, a straw drops in, it's drunk dry, and it's poured back; a
      // garnish sits jammed down over its rim's right end
      fx: { name: "sip", over: MARTINI.sip, ms: 1300, back: 400 },
      perch: { x: 9, y: -1 },
    },
    { id: "slingshot", name: "Slingshot", art: slingshot2() },
  ],
  [
    { id: "bow", name: "Bow", art: bow() },
    { id: "carabiner", name: "Carabiner", art: carabiner() },
    { id: "lemon", name: "Lemon slice", art: lemonSlice(), garnish: LEMON_GARNISH },
  ],
  [
    { id: "fork", name: "Fork", art: fork() },
    { id: "shelf", name: "Wall shelf", art: wallShelf() },
    { id: "drawers", name: "Drawers", art: chestOfDrawers() },
    { id: "coats", name: "Coat rack", art: coatRack() },
  ],
  [
    {
      id: "pipes",
      name: "Pipes",
      art: pipes(),
      peek: { critter: GHOST, at: 10, edge: 0, rest: GHOST.rest, up: GHOST.up },
    },
    { id: "ruler", name: "Folding ruler", art: foldingRuler() },
    { id: "books", name: "Books", art: books() },
  ],
  [
    { id: "croissant", name: "Croissant", art: croissant() },
    { id: "magnet", name: "Magnet", art: magnet() },
    { id: "cpp", name: "C++", art: cpp() },
  ],
  [
    {
      id: "dumbbell",
      name: "Dumbbell",
      art: dumbbell(),
      // hovered, it grows arms out of its sides, shoving the C and the E
      // out of the way, flexes them twice and puts them away
      fx: { name: "flex", over: flexArms(), ms: 1150, back: 300 },
    },
    { id: "spool", name: "Spool of thread", art: spool() },
  ],
  [
    { id: "cheese", name: "Cheese", art: cheese() },
    { id: "knife", name: "Pocket knife", art: pocketKnife() },
    { id: "plug", name: "Plug", art: plug() },
    { id: "drawers", name: "Drawers", art: chestOfDrawers() },
  ],
  [{ id: "girders", name: "Steel beams", art: girders() }],
];

/** the candidate picked for letter `index` (by id), or its first */
export function candidateFor(index: number, id?: string): Candidate | undefined {
  const list = OBJECTS2[index] ?? [];
  return list.find((c) => c.id === id) ?? list[0];
}

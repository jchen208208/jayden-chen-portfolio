/**
 * The Objects name: every letter of "JAYDEN CHEN" is a thing from Jayden's
 * desk, projects or hobbies, bent into the letter's shape —
 *
 *   J  a soldering iron, its cord curling round into the hook
 *   A  a drafting compass
 *   Y  a slingshot (the catapult game's cousin)
 *   D  a protractor
 *   E  a power plug, its prongs the arms
 *   N  a PCB trace between two pads, like the PROJECTS title
 *   C  a koi curled round (the pond under the desk)
 *   H  the 3D printer's gantry — two towers, the X rail and the print head
 *   E  SPARC's LED bars
 *   N  a spark arcing between two posts
 *
 * Bodies are greys, lit like the desk from the upper left; each object's live
 * part (a hot tip, an LED, the spark) is a separate layer in the theme's
 * light, so it can switch on after the letters land. Under it, the base
 * layer has the part switched off.
 *
 * Imports nothing at runtime, so a plain script can load it to draw the art
 * out for a look.
 */

import { CAP } from "./letters";
import { Grid, capsule, ellipse, poly, rect, ring, shaded, union, within, type Shape } from "./raster";

/** a letter of the Objects name: its art switched off, and the light that
 *  comes on over it */
export type ObjectArt = { rows: string[]; lit: string[] };

export type Tones = { lit: string; body: string; dark: string };
/** metal and pale plastic */
export const METAL: Tones = { lit: "H", body: "G", dark: "S" };
/** rubber grips, wood */
export const DARK: Tones = { lit: "a", body: "m", dark: "b" };
/** the darkest parts that still show on the black page: cords, motors */
export const BLACK: Tones = { lit: "m", body: "b", dark: "d" };

export class Art {
  readonly base: Grid;
  readonly light: Grid;
  constructor(readonly w: number) {
    this.base = new Grid(w, CAP);
    this.light = new Grid(w, CAP);
  }
  /** a part, shaded on its own edges, over what's there */
  part(shape: Shape, tones: Tones) {
    this.base.stamp(shaded(shape, this.w, CAP, tones).rows(), 0, 0);
  }
  /** a flat fill */
  flat(shape: Shape, letter: string) {
    this.base.fill(shape, letter);
  }
  /** light that comes on, and what's under it while it's off */
  glow(shape: Shape, on: string | ((x: number, y: number) => string), off?: string) {
    if (off) this.base.fill(shape, off);
    this.light.fill(shape, on);
  }
  px(x: number, y: number, letter: string) {
    this.base.put(x, y, letter);
  }
  done(): ObjectArt {
    return { rows: this.base.rows(), lit: this.light.rows() };
  }
}

/** a hand-drawn sprite: greys as they are, and a light letter in the light
 *  over the grey it shows while it's off */
const OFF: Record<string, string> = { n: "H", v: "H", w: "G", x: "G", y: "S", z: "b" };
export function sprite(mask: readonly string[]): ObjectArt {
  return {
    rows: mask.map((r) => [...r].map((c) => OFF[c] ?? c).join("")),
    lit: mask.map((r) => [...r].map((c) => (OFF[c] ? c : ".")).join("")),
  };
}

/* ── J: soldering iron ─────────────────────────────────────────────────────── */

function solderingIron(): ObjectArt {
  const a = new Art(14);
  // the cord: down out of the handle, round under, up the left to its plug
  a.part(
    union(within(ring(7, 18.5, 5.5, 5, 2.5), rect(0, 18.5, 14, 24)), rect(1.5, 15, 4, 18.5)),
    BLACK,
  );
  // the plug on its end, prongs up
  a.part(rect(0.5, 11.5, 5, 15.5), DARK);
  a.flat(rect(1, 9, 2, 11.5), "H");
  a.flat(rect(3.5, 9, 4.5, 11.5), "H");
  // strain relief, grip with its ridges, collar, shaft
  a.part(rect(10, 16.5, 13, 19), BLACK);
  a.part(rect(9, 9, 14, 16.5), DARK);
  for (const y of [10.5, 12.5, 14.5]) a.flat(rect(10, y, 13, y + 1), "b");
  a.part(rect(9.5, 7, 13.5, 9), METAL);
  a.part(rect(10.5, 3, 12.5, 7), METAL);
  // the tip — hot when it's on
  const tip = union(rect(10.5, 1, 12.5, 3), rect(11, 0, 12, 1));
  a.glow(tip, (x, y) => (y === 0 ? "v" : y === 1 ? "x" : "y"), "S");
  a.glow(rect(10.5, 3, 12.5, 4.5), "z");
  return a.done();
}

/* ── A: drafting compass ───────────────────────────────────────────────────── */

function compass(): ObjectArt {
  const a = new Art(16);
  // legs from the hinge down to a needle (left) and a pencil (right)
  a.part(capsule(7, 5, 2.2, 22.5, 1.6), METAL);
  a.part(capsule(9, 5, 13.6, 20.5, 1.6), METAL);
  // the needle's point
  a.flat(rect(1, 22.5, 2.5, 24), "H");
  // the pencil holder and its lead
  a.part(rect(12, 18.5, 16, 21.5), DARK);
  a.glow(union(rect(13.5, 21.5, 14.5, 24)), (x, y) => (y >= 23 ? "v" : "x"), "b");
  // the adjusting screw across the legs, its wheel in the middle
  a.part(rect(4.5, 13, 12, 15), METAL);
  for (const x of [5.5, 7.5, 9.5, 11]) a.flat(rect(x, 13, x + 0.6, 15), "S");
  a.part(ellipse(8, 14, 1.8, 2.6), DARK);
  // the hinge and the handle on top
  a.part(ellipse(8, 5, 3, 2.6), METAL);
  a.flat(rect(7.5, 4.5, 8.5, 5.5), "c");
  a.part(rect(7, 0, 9, 3), DARK);
  return a.done();
}

/* ── Y: slingshot ──────────────────────────────────────────────────────────── */

function slingshot(): ObjectArt {
  const a = new Art(15);
  // the forked frame and its handle
  a.part(union(capsule(2.6, 1.6, 7.5, 12, 2.1), capsule(12.4, 1.6, 7.5, 12, 2.1), rect(5.5, 11, 9.5, 24)), DARK);
  // the grip's wrap
  for (let y = 15; y < 23; y += 2) a.flat(rect(5.5, y, 9.5, y + 1), "b");
  // band ties at the tips
  a.flat(rect(1, 3, 4.5, 4), "c");
  a.flat(rect(10.5, 3, 14, 4), "c");
  // the band from tip to tip, sagging to a pouch with a stone in it
  const band: Shape = (x, y) => {
    const t = Math.abs(x - 7.5) / 5;
    const sag = 3.5 + (1 - t) * 4.5;
    return x > 2 && x < 13 && Math.abs(y - sag) < 0.6;
  };
  a.glow(band, "y", "b");
  a.glow(rect(6, 7, 9, 9.5), (x, y) => (y < 8 ? "x" : "z"), "m");
  a.glow(rect(7, 6, 8, 7), "v", "a");
  return a.done();
}

/* ── D: protractor ─────────────────────────────────────────────────────────── */

function protractor(): ObjectArt {
  const a = new Art(15);
  const arc = within(ring(2, 12, 13, 12, 4), rect(2, 0, 15, 24));
  a.part(union(rect(0, 0, 3.5, 24), arc), METAL);
  // the degree ticks round the inside of the band: a long one every 30°,
  // short ones between — lit when it's on
  for (let deg = -90; deg <= 90; deg += 15) {
    const r = (deg * Math.PI) / 180;
    const long = deg % 30 === 0;
    for (let k = 0; k < (long ? 3 : 2); k++) {
      const rx = 9.4 + k;
      const ry = 8.4 + k;
      const x = Math.floor(2 + rx * Math.cos(r));
      const y = Math.floor(12 + ry * Math.sin(r));
      a.light.put(x, y, long ? "x" : "y");
      a.px(x, y, "S");
    }
  }
  // the centre mark on the straight edge
  a.flat(rect(2, 11, 3.5, 13), "c");
  a.glow(rect(0.5, 11.5, 2, 12.5), "x", "S");
  return a.done();
}

/* ── E: power plug ─────────────────────────────────────────────────────────── */

function plug(): ObjectArt {
  const a = new Art(14);
  // the cord out of the bottom
  a.part(rect(2, 21, 5, 24), BLACK);
  // the body with its grip ridges
  a.part(union(rect(0, 1, 8, 22), rect(1, 0, 7, 1)), METAL);
  for (const x of [1.5, 3.5]) a.flat(rect(x, 4, x + 1, 19), "S");
  // three prongs, a hole near each tip
  for (const y of [2.5, 10.5, 18.5]) {
    a.part(rect(8, y, y === 10.5 ? 12.5 : 14, y + 3), METAL);
    a.flat(rect(y === 10.5 ? 10 : 11, y + 1, y === 10.5 ? 11 : 12, y + 2), "c");
  }
  // the power light
  a.glow(rect(5.5, 9.5, 7, 13.5), (x, y) => (y < 11 ? "v" : "x"), "b");
  return a.done();
}

/* ── N: PCB trace ──────────────────────────────────────────────────────────── */

function trace(): ObjectArt {
  const a = new Art(16);
  // two traces up the sides and one across, corners cut at 45°
  a.part(
    union(rect(0.5, 2, 4, 22), rect(12, 2, 15.5, 22), capsule(2.2, 3, 13.8, 21, 1.9)),
    METAL,
  );
  // a pad at each end, with its drill hole
  for (const [x, y] of [
    [2.2, 2.4],
    [2.2, 21.6],
    [13.8, 2.4],
    [13.8, 21.6],
  ]) {
    a.part(ellipse(x, y, 2.6, 2.6), METAL);
    a.flat(ellipse(x, y, 0.9, 0.9), "k");
  }
  // a resistor across the diagonal, and an LED on the right trace
  a.part(rect(6.5, 10, 9.5, 14), BLACK);
  a.flat(rect(7, 11, 9, 13), "c");
  a.part(rect(11.5, 9, 16, 15), BLACK);
  a.glow(rect(12.5, 10, 15, 14), (x, y) => (y < 12 ? "v" : "x"), "c");
  // a pulse of light that runs along the diagonal
  a.glow(capsule(5, 6.5, 6, 8.5, 0.9), "x");
  return a.done();
}

/* ── C: koi ────────────────────────────────────────────────────────────────── */

function koi(): ObjectArt {
  const a = new Art(15);
  const cx = 8;
  const cy = 12.5;
  const rx = 5.6;
  const ry = 8.6;
  // the body: along an arc from the head (top right) round the left to the
  // tail (bottom right), thinning as it goes
  const at = (deg: number) => {
    const r = (deg * Math.PI) / 180;
    return [cx + rx * Math.cos(r), cy - ry * Math.sin(r)] as const;
  };
  const body: Shape[] = [];
  for (let deg = 60; deg <= 302; deg += 4) {
    const t = (deg - 60) / 242;
    const [x, y] = at(deg);
    const r = 3.1 - t * 1.5;
    body.push(ellipse(x, y, r, r));
  }
  // the tail: two lobes fanned out from the end of the body
  const [tx, ty] = at(302);
  a.part(
    union(
      poly([[tx - 1, ty - 0.5], [tx + 4.6, ty - 3.4], [tx + 3.6, ty + 0.6], [tx, ty + 1.2]]),
      poly([[tx - 1, ty], [tx + 1.5, ty + 1.2], [tx + 4.4, ty + 4.6], [tx + 0.2, ty + 4.2]]),
    ),
    DARK,
  );
  // fins out from the back of the bend
  a.part(poly([[2.6, 8], [0, 5.6], [0, 9.8]]), DARK);
  a.part(poly([[2.6, 15.5], [0, 18.2], [0, 14.2]]), DARK);
  a.part(union(...body), METAL);
  // its head, snout to the right: an eye, a mouth, a whisker
  a.part(ellipse(11.2, 4.1, 3.6, 3.3), METAL);
  a.px(12, 3, "k");
  a.px(14, 5, "S");
  a.px(14, 6, "b");
  // its patches, in the light: a cap on its head and two along its back
  const patch = (deg: number, r: number) => {
    const [x, y] = at(deg);
    return ellipse(x, y, r, r * 0.9);
  };
  const face = union(...body, ellipse(11.2, 4.1, 3.6, 3.3));
  a.light.fill(
    within(union(ellipse(10, 2.4, 2.8, 1.8), patch(150, 2.3), patch(215, 2.1)), face),
    (x, y) => (y === 1 || (x + y) % 7 === 0 ? "v" : "x"),
  );
  // the eye stays an eye under the cap
  a.light.clear(12, 3);
  return a.done();
}

/* ── H: the printer's gantry ───────────────────────────────────────────────── */

function gantry(): ObjectArt {
  const a = new Art(16);
  // two towers: extrusions with a slot down each
  a.part(rect(0, 2, 4, 22), METAL);
  a.part(rect(12, 2, 16, 22), METAL);
  a.flat(rect(2, 4, 3, 20), "S");
  a.flat(rect(13, 4, 14, 20), "S");
  // motors on top, feet below
  a.part(rect(0, 0, 4, 3), BLACK);
  a.part(rect(12, 0, 16, 3), BLACK);
  a.part(rect(0, 21, 5, 24), BLACK);
  a.part(rect(11, 21, 16, 24), BLACK);
  // the X rail across, on carriages up each tower
  a.part(rect(4, 10, 12, 12.5), METAL);
  a.part(rect(0, 8.5, 4.5, 14), DARK);
  a.part(rect(11.5, 8.5, 16, 14), DARK);
  // the print head, its fan, and the nozzle under it
  a.part(rect(5.5, 7.5, 10.5, 14.5), DARK);
  a.part(ellipse(8, 10.5, 1.6, 1.6), BLACK);
  a.flat(rect(7, 14.5, 9, 15.5), "b");
  a.glow(rect(7.5, 15.5, 8.5, 17), (x, y) => (y >= 16 ? "v" : "x"), "S");
  return a.done();
}

/* ── E: SPARC's LED bars ───────────────────────────────────────────────────── */

function ledBars(): ObjectArt {
  const a = new Art(13);
  // the strip board up the side
  a.part(rect(0, 0, 4.5, 24), METAL);
  for (const y of [5, 12, 19]) a.flat(rect(1, y, 3, y + 1), "S");
  // three bars of LEDs, the middle one shorter
  const bars: [number, number][] = [
    [0.5, 13],
    [9.5, 11],
    [18.5, 13],
  ];
  for (const [y, end] of bars) {
    a.part(rect(4, y, end, y + 5), BLACK);
    for (let x = 5; x + 2 <= end; x += 3) {
      a.glow(rect(x, y + 1, x + 2, y + 4), (px, py) => (py === Math.floor(y + 1) ? "v" : "x"), "c");
    }
  }
  return a.done();
}

/* ── N: a spark between two posts ──────────────────────────────────────────── */

function spark(): ObjectArt {
  const a = new Art(16);
  // two posts, ringed with insulators, a ball on top of each
  for (const x of [0, 12]) {
    a.part(rect(x + 0.5, 3, x + 3.5, 22), METAL);
    for (const y of [8, 13, 18]) a.part(rect(x, y, x + 4, y + 1.5), BLACK);
    a.part(ellipse(x + 2, 2.5, 2.2, 2.2), METAL);
    a.part(rect(x, 21.5, x + 4, 24), BLACK);
  }
  // the spark: jagged, from the left post's top to the right post's foot.
  // Nothing's there till it strikes — the N's diagonal arrives with it.
  const zig = [
    [4, 3.5],
    [8.5, 9],
    [5.5, 10.5],
    [10.5, 16.5],
    [8, 17],
    [12, 21],
  ] as const;
  const seg = (r: number) => union(...zig.slice(1).map(([x, y], i) => capsule(zig[i][0], zig[i][1], x, y, r)));
  a.light.fill(seg(1.1), "x");
  a.light.fill(seg(0.5), "v");
  return a.done();
}

export const OBJECTS: ObjectArt[] = [
  solderingIron(),
  compass(),
  slingshot(),
  protractor(),
  plug(),
  trace(),
  koi(),
  gantry(),
  ledBars(),
  spark(),
];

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

import { Art, BLACK, METAL, type ObjectArt } from "./objects";
import { ellipse, rect, ring, union, within, type Shape } from "./raster";

export type Candidate = { id: string; name: string; art: ObjectArt };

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

/* ── the name ──────────────────────────────────────────────────────────────── */

/** each letter of "JAYDEN CHEN" in order: its candidates, the first the
 *  default. An empty list is a letter not drawn yet. */
export const OBJECTS2: Candidate[][] = [
  [
    { id: "cane", name: "Candy cane", art: candyCane() },
    { id: "snorkel", name: "Snorkel", art: snorkel() },
    { id: "hook", name: "Fish hook", art: fishHook() },
  ],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
];

/** the candidate picked for letter `index` (by id), or its first */
export function candidateFor(index: number, id?: string): Candidate | undefined {
  const list = OBJECTS2[index] ?? [];
  return list.find((c) => c.id === id) ?? list[0];
}

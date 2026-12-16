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

import { Art, BLACK, DARK, METAL, type ObjectArt } from "./objects";
import { capsule, ellipse, minus, rect, ring, union, within, type Shape } from "./raster";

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

/* ── the name ──────────────────────────────────────────────────────────────── */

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

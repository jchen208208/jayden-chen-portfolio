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
import { capsule, ellipse, minus, poly, rect, ring, union, within, type Shape } from "./raster";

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

/* ── Y ─────────────────────────────────────────────────────────────────────── */

/** a martini glass: the bowl the Y's V, full of a drink in the light, an
 *  olive on a pick in it, the stem and foot below */
function martiniGlass(): ObjectArt {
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
  a.glow(minus(inner, pick, olive), (x, y) => (y < 5 ? "v" : x < 4 + (y - 5) * 0.4 ? "w" : "x"), "S");
  // the pick over it, and the olive on the pick, its pimento in the middle
  a.flat(minus(pick, olive), "a");
  a.glow(olive, (x, y) => (x < 9 && y < 8 ? "y" : x > 9 && y > 8 ? "n" : "z"), "b");
  a.light.put(9, 8, "x");
  return a.done();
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
 *  one, a plant and a lit candle on the bottom one */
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
  // three books on the middle shelf, a band round each spine
  for (const [x, top, body, band] of [
    [5, 5, "H", "S"],
    [7, 6.5, "b", "m"],
    [9, 4.5, "a", "c"],
  ] as const) {
    a.flat(rect(x, top, x + 2, 11), body);
    a.flat(rect(x, top + 1, x + 2, top + 2), band);
  }
  // a little round plant in its pot on the bottom shelf
  a.part(union(rect(4.5, 19, 8, 22), rect(4, 18.5, 8.5, 19.5)), BLACK);
  a.flat(ellipse(6.25, 16.8, 2, 1.8), "a");
  for (const [x, y] of [[5, 17], [7, 16], [6, 18], [7, 18]] as const) a.px(x, y, "m");
  a.px(5, 15, "G");
  // the candle, its flame in the light
  a.part(rect(9, 17.5, 11.5, 22), METAL);
  a.px(10, 16, "c");
  a.glow(
    union(rect(9.5, 14, 10.5, 16.5), rect(10, 13.5, 11, 14.5), rect(10.5, 15, 11, 16)),
    (x, y) => (y < 14 ? "x" : y > 15 ? "y" : "v"),
    "S",
  );
  a.light.fill(rect(9, 17.5, 11.5, 18.5), "z");
  return a.done();
}

/** a chest of drawers from the side, every drawer pulled out, a sock
 *  hanging over the middle one in the light */
function chestOfDrawers(): ObjectArt {
  const a = new Art(13);
  // the chest, on its feet
  a.part(rect(0, 0, 5, 23), DARK);
  a.flat(rect(0, 0, 5, 1), "a");
  a.part(union(rect(0.5, 23, 1.5, 24), rect(3.5, 23, 4.5, 24)), BLACK);
  // the drawers: each one's side, its front, and the knob on the front
  for (const [y0, y1, end] of [
    [1.5, 6, 11],
    [10.5, 14.5, 9.5],
    [18.5, 23, 11],
  ] as const) {
    a.part(rect(5, y0, end, y1), METAL);
    a.flat(rect(5, y0, end, y0 + 1), "S");
    a.part(rect(end, y0 - 0.5, end + 1.5, y1 + 0.5), DARK);
    a.px(Math.floor(end + 1.5), Math.floor((y0 + y1) / 2), "c");
  }
  // the sock over the middle drawer's front, toe out
  const sock = union(rect(8.5, 10, 10.5, 16.5), rect(8.5, 15.5, 12.5, 17.5), ellipse(12, 16.5, 1, 1));
  a.glow(sock, (x, y) => (y < 11 ? "v" : y >= 15.5 && x >= 11 ? "y" : y >= 16 && x < 9.5 ? "y" : y % 3 === 0 ? "w" : "x"), "a");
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

/** a slab leaning from (x0, y0) to (x1, y1), `half` either side of the
 *  line: its shape, and where a point is along it (0–1) and across it */
function slab(x0: number, y0: number, x1: number, y1: number, half: number) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const ux = (x1 - x0) / len;
  const uy = (y1 - y0) / len;
  const along = (x: number, y: number) => ((x - x0) * ux + (y - y0) * uy) / len;
  const across = (x: number, y: number) => (x - x0) * -uy + (y - y0) * ux;
  const shape = poly([
    [x0 + uy * half, y0 - ux * half],
    [x1 + uy * half, y1 - ux * half],
    [x1 - uy * half, y1 + ux * half],
    [x0 - uy * half, y0 + ux * half],
  ]);
  return { shape, along, across };
}

/** a farm gate: its two posts, the brace from corner to corner, thin rails
 *  behind, a lantern hung on the right post in the light */
function farmGate(): ObjectArt {
  const a = new Art(16);
  // the rails, behind
  a.flat(union(rect(3.5, 4, 12.5, 5), rect(3.5, 11.5, 12.5, 12.5), rect(3.5, 19, 12.5, 20)), "b");
  // the brace
  a.part(slab(2.5, 1.5, 13.5, 22.5, 1.5).shape, METAL);
  // the posts, capped, the hinge straps on the left one
  a.part(union(rect(0, 0, 3.5, 24), rect(12.5, 0, 16, 24)), METAL);
  a.part(union(rect(0, 0, 3.5, 1.5), rect(12.5, 0, 16, 1.5)), DARK);
  a.part(union(rect(0, 3.5, 5.5, 5), rect(0, 18.5, 5.5, 20)), BLACK);
  // the lantern on its hook
  a.flat(rect(10, 2.5, 12, 3.5), "c");
  a.flat(rect(10, 3.5, 11, 4), "c");
  a.part(union(rect(9, 4, 12, 5), rect(8.5, 9, 12.5, 10)), BLACK);
  const glass = rect(9, 5, 12, 9);
  a.glow(glass, (x, y) => (x === 10 && y > 5 && y < 8 ? "v" : x === 9 || y === 5 ? "x" : "y"), "c");
  return a.done();
}

/** two bookends and a book fallen across between them, its spine — the
 *  N's diagonal — in the light */
function bookends(): ObjectArt {
  const a = new Art(16);
  // the bookends: tall plates, short dark feet turned in
  a.part(union(rect(0, 1, 3.5, 24), rect(0.5, 0.5, 3, 1)), METAL);
  a.part(union(rect(12.5, 1, 16, 24), rect(13, 0.5, 15.5, 1)), METAL);
  a.part(union(rect(3.5, 22.5, 6, 24), rect(10, 22.5, 12.5, 24)), BLACK);
  // the book, leaning from the top of the left one to the foot of the right
  const book = slab(2.6, 1.8, 13.2, 22.2, 2);
  a.part(book.shape, DARK);
  a.glow(book.shape, (x, y) => {
    const t = book.along(x + 0.5, y + 0.5);
    const c = book.across(x + 0.5, y + 0.5);
    if ((t > 0.08 && t < 0.13) || (t > 0.87 && t < 0.92)) return "z";
    if (t > 0.38 && t < 0.62 && Math.abs(c) < 0.8) return "v";
    return c < -0.9 ? "x" : c > 0.9 ? "z" : "y";
  });
  return a.done();
}

/** dominoes: two standing on end, a third tipped over and leaning across
 *  between them; their pips in the light */
function dominoes(): ObjectArt {
  const a = new Art(16);
  const PIP = "S";
  // the two standing, a line across each one's middle
  for (const x0 of [0, 11.5]) {
    a.part(union(rect(x0 + 0.5, 0, x0 + 4, 24), rect(x0, 0.5, x0 + 4.5, 23.5)), METAL);
    a.flat(rect(x0 + 1, 11.5, x0 + 3.5, 12.5), "S");
  }
  // their pips: three over five on the left, six over two on the right
  const pips: [number, number][] = [
    [3, 2], [2, 5], [1, 8],
    [1, 15], [3, 15], [2, 17], [1, 20], [3, 20],
    [12, 2], [14, 2], [12, 5], [14, 5], [12, 8], [14, 8],
    [12, 15], [14, 20],
  ];
  // the one leaning across, in front
  const lean = slab(3.4, 1.6, 12.6, 22.4, 2.2);
  a.part(lean.shape, METAL);
  a.flat((x, y) => {
    if (!lean.shape(x, y)) return false;
    const t = lean.along(x, y);
    return t > 0.48 && t < 0.52 && Math.abs(lean.across(x, y)) < 1.4;
  }, "S");
  // its pips: four over one
  for (const [t, c] of [
    [0.12, -0.9], [0.12, 0.9], [0.36, -0.9], [0.36, 0.9],
    [0.75, 0],
  ] as const) {
    const len = Math.hypot(9.2, 20.8);
    const ux = 9.2 / len;
    const uy = 20.8 / len;
    pips.push([Math.floor(3.4 + ux * t * len - uy * c), Math.floor(1.6 + uy * t * len + ux * c)]);
  }
  for (const [x, y] of pips) {
    a.px(x, y, PIP);
    a.light.put(x, y, "x");
  }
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
  [
    { id: "martini", name: "Martini glass", art: martiniGlass() },
    { id: "slingshot", name: "Slingshot", art: slingshot2() },
  ],
  [
    { id: "bow", name: "Bow", art: bow() },
    { id: "carabiner", name: "Carabiner", art: carabiner() },
    { id: "lemon", name: "Lemon slice", art: lemonSlice() },
  ],
  [
    { id: "fork", name: "Fork", art: fork() },
    { id: "shelf", name: "Wall shelf", art: wallShelf() },
    { id: "drawers", name: "Drawers", art: chestOfDrawers() },
    { id: "coats", name: "Coat rack", art: coatRack() },
  ],
  [
    { id: "gate", name: "Farm gate", art: farmGate() },
    { id: "bookends", name: "Bookends", art: bookends() },
    { id: "dominoes", name: "Dominoes", art: dominoes() },
  ],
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

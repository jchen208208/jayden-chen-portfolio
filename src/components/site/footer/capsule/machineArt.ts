/**
 * The capsule machine (`machineScene.ts`), in the desk's greys. It stands on
 * the footer's floor with its spout level with the tops of the columns
 * (`DECK`), so its lower half is as tall as they are.
 */

import { Grid } from "@/components/desk/pixel/grid";

/** its width, spout and all, and how much of it's above the deck */
export const MACHINE_W = 98;
export const DECK = 98;
/** the spout: how far it sticks out, and how high its mouth is */
const SPOUT = { w: 14, h: 18 } as const;
/** the middle of the rest of it */
const MID = SPOUT.w + 42;
/** the glass: its middle and radius */
export const GLOBE = { x: MID, y: 50, r: 31 } as const;
export const KNOB = { x: MID, y: DECK + 24, r: 13 } as const;
export const COUNTER = { x: MID + 21, y: DECK + 4, w: 15, h: 9 } as const;
/** the row of lamps on its collar */
export const LAMPS = { x: MID - 26, y: 83, gap: 5 } as const;
/** the plate the way back up is on, from its left and the floor up */
export const PLATE = { x: MID - 34, w: 68, h: 24, up: 38 } as const;
/** a capsule, `R` across from its middle */
export const R = 7;

/** a capsule: a coloured half and a clear one */
const capsule = (hi: string, mid: string, lo: string) =>
  new Grid(R * 2 + 1, R * 2 + 1)
    .shape((x, y) => (x - R) ** 2 + (y - R) ** 2 <= R * R + 2, "c", "a", "b")
    .shape((x, y) => y <= R - 1 && (x - R) ** 2 + (y - R) ** 2 <= R * R + 2, mid, hi, lo)
    .rect(0, R, R * 2 + 1, 1, "k")
    .put(3, 2, ["nn", "n."])
    .put(3, R + 2, ["m", "m"])
    .rows();
export const CAPSULES = [capsule("v", "x", "y"), capsule("w", "y", "z"), capsule("n", "v", "x"), capsule("x", "z", "q")];

/** a question mark, two pixels thick */
const WHO = [".######.", "########", "##....##", "......##", "....####", "...####.", "...##...", "...##...", "........", "...##...", "...##..."];

const inGlobe = (r: number) => (x: number, y: number) => (x - GLOBE.x) ** 2 + (y - GLOBE.y) ** 2 <= r * r;

/** behind the capsules: the inside of the glass, and of the spout */
export const BACK = new Grid(MACHINE_W, DECK)
  .shape(inGlobe(GLOBE.r - 1), "k", "k", "k")
  .rect(1, DECK - SPOUT.h, SPOUT.w + 6, SPOUT.h, "k")
  .rows();

/** in front of them: the rest of it, `below` rows of it under the deck */
export const front = (below: number) => {
  const g = new Grid(MACHINE_W, DECK + below);
  const foot = DECK + below;
  const [l, r] = [MID - 42, MID + 41];
  // the glass's edge, and its shine: long down the left, short low on the right
  g.shape(inGlobe(GLOBE.r), "e").clear(inGlobe(GLOBE.r - 1.6));
  for (let a = 2.75; a < 3.62; a += 0.02) g.rect(Math.round(GLOBE.x + Math.cos(a) * 26.5), Math.round(GLOBE.y + Math.sin(a) * 26.5), 2, 1, "m");
  for (let a = 3.8; a < 4.1; a += 0.02) g.rect(Math.round(GLOBE.x + Math.cos(a) * 26.5), Math.round(GLOBE.y + Math.sin(a) * 26.5), 2, 1, "a");
  for (let a = 0.45; a < 0.85; a += 0.02) g.set(Math.round(GLOBE.x + Math.cos(a) * 27), Math.round(GLOBE.y + Math.sin(a) * 27), "b");
  // the lid: a knob on a neck, a dome, a rim with rivets
  g.box(MID - 4, 0, 9, 7, "e", { cut: 2 }).set(MID - 2, 2, "a").rect(MID - 2, 7, 5, 2, "b");
  g.shape((x, y) => y >= 9 && y <= 20 && ((x - MID) / 27) ** 2 + ((y - 21) / 12.4) ** 2 <= 1, "e");
  g.put(MID - 16, 12, ["...mmm", ".mmm..", "mm...."]);
  g.box(MID - 30, 20, 61, 6, "e", { cut: 1 });
  for (let x = MID - 26; x < MID + 27; x += 8) g.set(x, 22, "a").set(x + 1, 23, "k");
  // the collar the glass sits in, wider as it goes down
  g.box(MID - 25, 76, 51, 5, "e", { cut: 1 });
  g.box(MID - 32, 80, 65, 8, "e", { cut: 1 }).rect(MID - 28, 82, 57, 4, "k");
  // the body, with a panel let into it, and rivets at its corners
  g.shape((x, y) => y >= 87 && y <= foot - 5 && x >= l && x <= r && (y > 87 || (x > l && x < r)), "e");
  g.rect(l + 2, 89, 1, foot - 97, "c").rect(r - 2, 89, 1, foot - 97, "c");
  g.box(l + 5, 92, 74, foot - 103, "c", { lit: "k", dim: "b" }).rect(l + 6, 93, 72, foot - 105, "e");
  for (const x of [l + 8, r - 9]) for (const y of [95, foot - 15]) g.set(x, y, "a").set(x + 1, y + 1, "k");
  // the coin plate: a slot, its lip, the price in the light
  g.box(MID - 32, 96, 14, 21, "c", { cut: 1 }).rect(MID - 26, 99, 2, 9, "k").rect(MID - 24, 99, 1, 9, "a").put(MID - 29, 111, ["xx.x.xx"]).rect(MID - 29, 113, 7, 1, "b");
  // the counter's glass, and slots under it to listen at
  g.box(COUNTER.x - 1, COUNTER.y - 1, COUNTER.w + 2, COUNTER.h + 2, "k", { lit: "b", dim: "a" });
  for (let y = COUNTER.y + 14; y < COUNTER.y + 28; y += 3) g.rect(COUNTER.x + 1, y, COUNTER.w - 2, 1, "k").rect(COUNTER.x + 1, y + 1, COUNTER.w - 2, 1, "b");
  // the ring the knob turns in, a mark at its top
  g.disc(KNOB.x, KNOB.y, KNOB.r + 3, "c", "b", "a").rect(KNOB.x, KNOB.y - KNOB.r - 2, 1, 2, "x");
  // the plate for the way back up
  const top = foot - PLATE.up;
  // a window over it: no telling who's next
  if (top - DECK > 66) {
    g.box(PLATE.x, top - 24, PLATE.w, 20, "k", { cut: 1, lit: "b", dim: "a" });
    ["y", "x", "y"].forEach((l, i) => g.put(PLATE.x + 10 + i * 20, top - 20, WHO.map((r) => r.replaceAll("#", l))));
    for (const x of [22, 42]) g.put(PLATE.x + x, top - 16, [".b.", "bmb", ".b."]);
  }
  g.box(PLATE.x, top, PLATE.w, PLATE.h, "c", { cut: 1 }).box(PLATE.x + 3, top + 3, 18, 18, "e", { cut: 1 });
  g.put(PLATE.x + 7, top + 7, ["....x.....", "...xxx....", "..xxxxx...", ".xxxxxxx..", "xxx.x.xxx.", "....x.....", "....x.....", "....x.....", "....x....."]);
  // the foot
  g.box(l - 3, foot - 7, 90, 5, "e", { cut: 1 }).box(l + 1, foot - 2, 12, 2, "b").box(r - 12, foot - 2, 12, 2, "b");
  // the spout: a hood over its mouth, a tray out in front of it
  const sy = DECK - SPOUT.h;
  g.clear((x, y) => x < SPOUT.w && y >= sy - 3 && y < DECK);
  g.shape((x, y) => x >= 2 && x <= SPOUT.w + 5 && y >= sy - 4 && y <= sy && x - 2 >= (sy - y) * 1.5, "e");
  g.rect(SPOUT.w, sy, 1, SPOUT.h, "a").rect(SPOUT.w + 1, sy, 4, SPOUT.h, "e").rect(SPOUT.w + 5, sy, 1, SPOUT.h, "b");
  g.rect(0, DECK, SPOUT.w + 6, 1, "a").rect(0, DECK + 1, SPOUT.w + 6, 1, "e").rect(1, DECK + 2, SPOUT.w + 5, 1, "b");
  for (let i = 0; i < 9; i++) g.rect(SPOUT.w - 1 - (8 - i), DECK + 3 + i, 9 - i > 1 ? 2 : 1, 1, i % 2 ? "e" : "m");
  return g.rows();
};

/** the knob at rest and through a turn: a grip across a lit disc */
const knob = (grip: (x: number, y: number) => boolean) => {
  const { r } = KNOB;
  return new Grid(r * 2 + 1, r * 2 + 1)
    .disc(r, r, r, "e")
    .disc(r, r, r - 2.6, "y", "x", "z")
    .shape((x, y) => (x - r) ** 2 + (y - r) ** 2 <= (r - 1) ** 2 && grip(x - r, y - r), "a", "n", "m")
    .rows();
};
export const KNOBS = [
  knob((x) => Math.abs(x) <= 2),
  knob((x, y) => Math.abs(x + y) <= 2.6),
  knob((_, y) => Math.abs(y) <= 2),
  knob((x, y) => Math.abs(x - y) <= 2.6),
];

/** where they lie in the glass, from its middle, the bottom ones first */
export const PILE = [[-13, 18], [0, 21], [13, 18], [-20, 6], [-7, 8], [7, 8], [20, 6], [-14, -6], [0, -5], [14, -6], [-6, -17]] as const;

/** The capsule machine (`capsuleScene.ts`), in the desk's greys. */

import { Grid } from "../cast/grid";

export const MACHINE_W = 72;
export const MACHINE_H = 112;
/** the glass: its middle and radius */
export const GLOBE = { x: 36, y: 43, r: 28 } as const;
export const KNOB = { x: 36, y: 86 } as const;
/** where capsules come out, and the counter's glass */
export const CHUTE = { x: 28, y: 95, w: 17, h: 11 } as const;
export const COUNTER = { x: 47, y: 80, w: 13, h: 9 } as const;

const inGlobe = (r: number) => (x: number, y: number) => (x - GLOBE.x) ** 2 + (y - GLOBE.y) ** 2 <= r * r;

/** the row of lamps on its collar */
export const LAMPS = { x: 15, y: 72, gap: 4 } as const;

/** behind the capsules: the inside of the glass */
export const BACK = new Grid(MACHINE_W, MACHINE_H).shape(inGlobe(GLOBE.r - 1), "k", "k", "k").rows();

/** in front of them: the glass's edge and shine, and all the rest */
export const FRONT = (() => {
  const g = new Grid(MACHINE_W, MACHINE_H);
  g.shape(inGlobe(GLOBE.r), "e").clear(inGlobe(GLOBE.r - 1.6));
  // the shine down the glass's left, and a small one low on its right
  for (const [x, y] of [[15, 34], [15, 35], [14, 36], [14, 37], [14, 38], [13, 39], [13, 40], [13, 41], [13, 42], [17, 30], [18, 29], [19, 28], [20, 27]] as const) g.set(x, y, "a").set(x + 1, y, "m");
  for (const [x, y] of [[57, 55], [56, 56], [55, 57], [54, 58]] as const) g.set(x, y, "b");
  // the lid: a knob, a dome, a rim with rivets
  g.disc(36, 4, 3, "e").rect(34, 7, 5, 2, "b");
  g.shape((x, y) => y >= 9 && y <= 17 && ((x - 36) / 21) ** 2 + ((y - 18) / 9.4) ** 2 <= 1, "e");
  g.put(25, 11, ["..mm", ".mm.", "mm.."]);
  g.box(13, 17, 47, 5, "e", { cut: 1 });
  for (let x = 18; x < 58; x += 7) g.set(x, 19, "a").set(x + 1, 20, "k");
  // the collar the glass sits in
  g.box(16, 68, 41, 4, "e", { cut: 1 }).box(13, 71, 47, 4, "e", { cut: 1 });
  // the body, a panel let into it
  g.shape((x, y) => y >= 74 && y <= 106 && x >= 11 - Math.floor((y - 74) / 14) && x <= 61 + Math.floor((y - 74) / 14), "e");
  g.box(14, 77, 45, 30, "c", { lit: "k", dim: "b" }).rect(15, 78, 43, 28, "e");
  // the coin plate: a slot, its lip, the price in the light
  g.box(16, 79, 12, 13, "c", { cut: 1 }).rect(21, 81, 2, 6, "k").rect(23, 81, 1, 6, "a").put(19, 88, ["xx.xx"]);
  // the counter's glass
  g.box(COUNTER.x - 1, COUNTER.y - 1, COUNTER.w + 2, COUNTER.h + 2, "k", { lit: "b", dim: "a" });
  // the chute: a dark mouth with a lip to catch on
  g.box(CHUTE.x - 2, CHUTE.y - 2, CHUTE.w + 4, CHUTE.h + 2, "c", { cut: 1 }).rect(CHUTE.x, CHUTE.y, CHUTE.w, CHUTE.h, "k");
  g.rect(CHUTE.x - 3, CHUTE.y + CHUTE.h - 1, CHUTE.w + 6, 1, "a").rect(CHUTE.x - 3, CHUTE.y + CHUTE.h, CHUTE.w + 6, 1, "b");
  for (const [x, y] of [[16, 103], [55, 103], [55, 94], [16, 95]] as const) g.set(x, y, "a").set(x + 1, y, "k");
  // the foot
  g.box(6, 107, 60, 4, "e", { cut: 1 }).rect(9, 111, 9, 1, "b").rect(54, 111, 9, 1, "b");
  return g.rows();
})();

/** the knob, at rest and through a turn: a grip across a lit disc */
const knob = (grip: (x: number, y: number) => boolean) =>
  new Grid(15, 15)
    .disc(7, 7, 7, "e")
    .disc(7, 7, 5, "y", "x", "z")
    .shape((x, y) => (x - 7) ** 2 + (y - 7) ** 2 <= 30 && grip(x - 7, y - 7), "a", "n", "m")
    .rows();
export const KNOBS = [
  knob((x) => Math.abs(x) <= 1),
  knob((x, y) => Math.abs(x + y) <= 1.5),
  knob((_, y) => Math.abs(y) <= 1),
  knob((x, y) => Math.abs(x - y) <= 1.5),
];

/** a capsule: a coloured half and a clear one, `R` across from the middle */
export const R = 7;
const capsule = (hi: string, mid: string, lo: string) =>
  new Grid(R * 2 + 1, R * 2 + 1)
    .shape((x, y) => (x - R) ** 2 + (y - R) ** 2 <= R * R + 2, "c", "a", "b")
    .shape((x, y) => y <= R - 1 && (x - R) ** 2 + (y - R) ** 2 <= R * R + 2, mid, hi, lo)
    .rect(0, R, R * 2 + 1, 1, "k")
    .put(3, 2, ["nn", "n."])
    .put(3, R + 2, ["m", "m"])
    .rows();
export const CAPSULES = [capsule("v", "x", "y"), capsule("w", "y", "z"), capsule("n", "v", "x"), capsule("x", "z", "q")];

/** where they lie in the glass, from its middle, the bottom ones first */
export const PILE = [[-7, 18], [7, 18], [-14, 6], [0, 6], [14, 6], [-19, -6], [-7, -6], [7, -6], [19, -6], [-8, -17], [8, -17]] as const;

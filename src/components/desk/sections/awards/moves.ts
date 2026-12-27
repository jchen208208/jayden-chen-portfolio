/**
 * What each award does when it's hovered, and each piece of gear: a short
 * sequence that plays to its end, as frames to draw. It moves by whole art pixels, some way past
 * its own edges (`TOP`, `SIDE`), and ends as it began. No React in here, so a
 * Node script can draw the frames out for a look.
 */

import { Grid } from "../../pixel/grid";
import type { AwardObject } from "@/lib/site";
import { AWARD_ART, certificate, cup, medal, plaque, rosette } from "../awardArt";
import { cups, glass, globe, haul, plate, podium } from "../tennisArt";
import { GEAR, ballCan, bottle, cap, looseBall, racket, shoes, type GearId } from "./kit/gear";

/** the room there is to move in over one, and past either side of it */
export const TOP = 20;
export const SIDE = 6;
/** how long a frame's up for, ms */
const FRAME = 60;

type Move = { ms: number; draw: (t: number, g: Grid) => Grid };

const share = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));
const easeInOut = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;
/** a jump `high` up and back, from one moment to another */
const hop = (t: number, from: number, to: number, high: number) => {
  const u = share(t, from, to);
  return Math.round(4 * u * (1 - u) * high);
};

/** something that has a move */
export type Mover = AwardObject | GearId;

const MOVES: Record<Mover, Move> = {
  // the balls pop out, the big one first, and bounce once as they're back
  cups: {
    ms: 1500,
    draw: (t, g) => cups([hop(t, 0.18, 0.66, 17) + hop(t, 0.66, 0.86, 4), hop(t, 0, 0.5, 14) + hop(t, 0.5, 0.7, 4)], g),
  },
  // a star jumps out, and drops back in
  cup: { ms: 1100, draw: (t, g) => cup(hop(t, 0.05, 0.95, 26), g) },
  // apart, and together with a clink, twice
  glass: {
    ms: 1100,
    draw: (t, g) => glass(t < 0.26 ? Math.round(share(t, 0, 0.18) * 3) : t < 0.36 ? -1 : t < 0.62 ? Math.round(share(t, 0.36, 0.5) * 2) : t < 0.72 ? -1 : 0, (t >= 0.26 && t < 0.42) || (t >= 0.62 && t < 0.74), g),
  },
  // round once, like a coin
  plate: { ms: 1500, draw: (t, g) => plate(Math.cos(2 * Math.PI * easeInOut(t)), g) },
  // third, second, first
  podium: { ms: 1500, draw: (t, g) => podium([hop(t, 0.2, 0.52, 11), hop(t, 0, 0.32, 9), hop(t, 0.42, 0.86, 18) + hop(t, 0.86, 1, 3)], g) },
  // round once
  globe: { ms: 1900, draw: (t, g) => globe(360 * easeInOut(t), g) },
  // a rattle, and it all jumps
  haul: {
    ms: 1300,
    draw: (t, g) => haul([hop(t, 0.34, 0.8, 8), hop(t, 0.3, 0.76, 7), hop(t, 0.26, 0.64, 11), hop(t, 0.4, 0.84, 10)], t < 0.5 ? Math.round(Math.sin(t * 50) * 1.2) : 0, g),
  },
  // as far one way as the other, and less each time
  medal: { ms: 2100, draw: (t, g) => medal(9 * Math.sin(2 * Math.PI * 2.5 * t) * (1 - t) ** 0.8, g) },
  // its frill goes round
  rosette: { ms: 1500, draw: (t, g) => rosette(4 * easeInOut(t), g) },
  // the seal's lifted off, and stamped back on
  certificate: { ms: 1100, draw: (t, g) => certificate(t < 0.55 ? Math.round(15 * easeInOut(share(t, 0, 0.45))) : Math.round(15 * (1 - share(t, 0.55, 0.64))), t >= 0.64 && t < 0.84, g) },
  // the wreath grows back, a leaf at a time, and the boss lights up
  plaque: { ms: 1600, draw: (t, g) => plaque(Math.floor(share(t, 0.04, 0.76) * 15), t > 0.76, g) },

  // it's hit, and that ripples out through its strings, twice
  racket: { ms: 1100, draw: (t, g) => racket(1 + 40 * (t < 0.5 ? share(t, 0, 0.5) : share(t, 0.5, 1)), Math.round(3 * Math.sin(t * 22) * (1 - share(t, 0, 0.6))), g) },
  // tipped, and tipped again
  cap: { ms: 900, draw: (t, g) => cap(hop(t, 0, 0.55, 9) + hop(t, 0.55, 0.95, 4), g) },
  // left, right, left, right
  shoes: { ms: 1100, draw: (t, g) => shoes([hop(t, 0, 0.25, 6) + hop(t, 0.5, 0.75, 6), hop(t, 0.25, 0.5, 6) + hop(t, 0.75, 1, 6)], g) },
  // the top ball's out and back in
  ballCan: { ms: 1000, draw: (t, g) => ballCan(hop(t, 0.05, 0.8, 16) + hop(t, 0.8, 1, 3), g) },
  // a squeeze
  bottle: { ms: 1000, draw: (t, g) => bottle(t, g) },
  // round and round, slowing
  ball: { ms: 1500, draw: (t, g) => looseBall(0.5 + 2 * Math.PI * (1 - (1 - t) ** 2.2), g) },
};

const artOf = (it: Mover) => (it in GEAR ? GEAR[it as GearId] : AWARD_ART[it as AwardObject]);

const drawn = new Map<string, readonly string[]>();

/** its `frame`, or as it is at rest with none: its letters, with `TOP` rows
 *  over it and `SIDE` columns either side */
export function frameOf(it: Mover, frame: number | null): readonly string[] {
  const key = `${it} ${frame}`;
  let rows = drawn.get(key);
  if (!rows) {
    const { w, h } = artOf(it);
    const g = new Grid(w, h, TOP, SIDE);
    if (frame === null) artOf(it).rows().forEach((row, y) => g.put(0, y, [row]));
    else MOVES[it].draw((frame * FRAME) / MOVES[it].ms, g);
    rows = g.rows();
    drawn.set(key, rows);
  }
  return rows;
}

/** which frame it's on `ms` into it, or none once it's over */
export const frameAt = (it: Mover, ms: number) => (ms < MOVES[it].ms ? Math.floor(ms / FRAME) : null);

/**
 * The type drawer itself: the shallow wooden tray printers kept their letters
 * in, hung on the wall by its back edge. Dark wood, lit from the upper left
 * like the rest of the room (`desk/pixel/palette`), and a back set far enough
 * in for every shelf to throw a shadow on it.
 */

import { Grid } from "@/components/desk/pixel/grid";
import { DESK_FILL } from "@/components/desk/pixel/palette";
import { cellsOf, H, INSIDE, LEDGE, RAIL, SIDE, type Cell, type Plan } from "./plan";

/** the light on the dark wood, in two steps */
const LIGHT = Object.fromEntries(([["3", 7], ["4", 15]] as const).map(([l, much]) => [l, `color-mix(in srgb, var(--glow, #ffbe5c) ${much}%, ${DESK_FILL.k})`]));
/** the desk's colours, and three of the drawer's own: a shadow on its back,
 *  the grain there, and lettering */
export const FILL: Record<string, string> = { ...DESK_FILL, "0": "#0a0a0c", "1": "#1e1e23", W: "var(--ink, #f4f6f8)", ...LIGHT };

/** how far a shelf's shadow falls, and a side's */
const UNDER = 5;
const BESIDE = 3;
/** the hangers stand up over the top by this much */
export const HANG = 5;

/** the same scatter every time, so the server and the browser draw one drawer */
const chance = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** streaks along the wood, `every` or so apart */
function grain(g: Grid, { x, y, w, h }: Cell, letter: string, every: number, seed: number, down = false) {
  const [long, across] = down ? [h, w] : [w, h];
  for (let j = 0; j < across; j++) {
    let i = Math.floor(chance(seed + j * 7.3) * every);
    for (let k = 0; i < long; k++) {
      const run = Math.min(long - i, 5 + Math.floor(chance(seed + j * 3.1 + k * 17) * 22));
      if (down) g.rect(x + j, y + i, 1, run, letter);
      else g.rect(x + i, y + j, run, 1, letter);
      i += run + Math.floor(every * (0.4 + chance(seed + j + k * 5.7) * 1.2));
    }
  }
}

export function drawer(plan: Plan): readonly string[] {
  const { w } = plan;
  const g = new Grid(w, H + HANG);
  const top = HANG;
  const at = (c: Cell): Cell => ({ ...c, y: c.y + top });

  // what it hangs by: a brass plate at each end, screwed on
  for (const x of [58, w - 58 - 15]) g.box(x, 0, 15, HANG + 1, "c").rect(x + 6, 1, 3, 3, "k").rect(x + 6, 1, 2, 1, "m");

  // the frame, all of it wood, then the compartments let into it
  g.box(0, top, w, H, "e");
  grain(g, { x: 2, y: top + 2, w: w - 4, h: SIDE - 4 }, "c", 26, 3);
  grain(g, { x: 2, y: top + SIDE, w: SIDE - 4, h: INSIDE }, "c", 26, 9, true);
  grain(g, { x: w - SIDE + 2, y: top + SIDE, w: SIDE - 4, h: INSIDE }, "c", 26, 14, true);
  g.rect(SIDE, top + SIDE, w - SIDE * 2, INSIDE, "c");

  const read = Object.values(plan.words);
  for (const [n, cell] of cellsOf(plan).entries()) {
    const { x, y, w, h } = at(cell);
    g.rect(x, y, w, h, "k");
    // hardly any grain on the back, and none behind words
    if (!read.includes(cell)) grain(g, { x: x + BESIDE, y: y + UNDER, w: w - BESIDE, h: h - UNDER }, "1", 1100, n * 31 + 5);
    g.rect(x, y, w, UNDER, "0").rect(x, y, BESIDE, h, "0");
    // the wood round it: the shelf it stands on and the side on its right
    // catch the light, the two that throw the shadows don't
    g.rect(x - 1, y - 1, w + 2, 1, "k").rect(x - 1, y - 1, 1, h + 1, "k");
    g.rect(x + w, y, 1, h + 1, "b").rect(x, y + h, w + 1, 1, "b");
  }

  // the ledges the headings and the name are set along
  for (const { x, y, w } of Object.values(plan.ledges).map((l) => at({ ...l, h: LEDGE }))) g.rect(x, y, w, 1, "b").rect(x, y + 1, w, 1, "c").rect(x + 1, y + LEDGE, w, 3, "0").set(x + w, y + 1, "0");

  // where the dividers cross they're let into each other
  for (const c of cellsOf(plan).map(at)) if (c.y + c.h < top + SIDE + INSIDE) g.set(c.x + c.w + 1, c.y + c.h + 1, "k");

  // finger joints at the frame's corners
  for (const x of [0, w - SIDE]) for (let j = 0; j < SIDE; j += 2) g.rect(x + 1, top + j + 1, SIDE - 2, 1, j % 4 ? "e" : "k");

  // the drawer's front, along the bottom now it's on its side
  const y = top + SIDE + INSIDE;
  g.box(0, y, w, RAIL, "e");
  // (plain at the end the way back up's written on)
  grain(g, { x: 3, y: y + 3, w: w - 78, h: RAIL - 6 }, "c", 60, 40);
  g.rect(1, y + RAIL - 2, w - 2, 1, "k");
  // knocked about: a chip off a corner, a dent along the edge
  g.rect(w - 4, y + RAIL - 2, 4, 2, ".").rect(w - 2, y + RAIL - 4, 2, 2, ".").rect(w - 5, y + RAIL - 3, 3, 1, "b").set(w - 3, y + RAIL - 4, "b");
  g.rect(w - 92, y, 7, 1, "e").rect(w - 91, y + 1, 5, 1, "b");
  return g.rows();
}

/** the pull, a metal cup you hook your fingers up into */
export const PULL = (() => {
  const g = new Grid(37, 13);
  g.box(0, 0, 37, 4, "c", { cut: 1 });
  g.shape((x, y) => y >= 2 && ((x - 18) / 15.5) ** 2 + ((y - 2) / 10.4) ** 2 <= 1, "c");
  g.shape((x, y) => y >= 7 && ((x - 18) / 11.5) ** 2 + ((y - 7) / 3.4) ** 2 <= 1, "k", "k", "k");
  return g.rect(8, 4, 9, 1, "m").rect(6, 5, 2, 2, "m").set(2, 1, "k").set(34, 1, "k").rows();
})();

/** the holder a drawer's label slides into, `w` wide inside */
export function holder(w: number) {
  const g = new Grid(w + 14, 13);
  return g
    .box(0, 3, 6, 7, "c")
    .box(w + 8, 3, 6, 7, "c")
    .box(4, 0, w + 6, 13, "c")
    .rect(6, 2, w + 2, 9, "0")
    .rect(6, 10, w + 2, 1, "k")
    .set(2, 6, "k")
    .set(w + 11, 6, "k")
    .rows();
}

/** the lamp over a compartment, tucked up behind the shelf's edge */
const LAMP = 24;
/** how its light falls on the back wall, faintest first: how fast each step
 *  spreads on the way down */
const FALL = [["3", 4.6], ["4", 2.5]] as const;
/** a compartment with its lamp on: the back wall, and the shelf along the
 *  bottom, a row under it */
export function lit({ w, h }: Cell): readonly string[] {
  const g = new Grid(w, h + 1);
  const mid = (w - 1) / 2;
  for (const [step, spread] of FALL)
    for (let y = 0; y < h; y++) {
      const half = LAMP / 2 + spread * Math.sqrt(y);
      for (let x = 0; x < w; x++) if (Math.abs(x - mid) <= half) g.set(x, y, step);
    }
  const across = (y: number, wide: number, letter: string) => g.rect(Math.round(mid - wide / 2), y, wide, 1, letter);
  across(0, LAMP, "v");
  across(1, LAMP - 6, "x");
  across(h, Math.min(w, LAMP + 34), "y");
  across(h, LAMP + 10, "w");
  return g.rows();
}

/** the little round base a figure's glued to, seen from just over it */
export const BASE = new Grid(36, 3).box(0, 0, 36, 3, "c", { cut: 1 }).rows();

/** The print shelf (`printScene.ts`): a small printer like the desk's, and
 *  two shelves for what it makes, in the desk's greys. */

import { PRINT } from "@/lib/souvenirs/types";
import { Grid } from "../../footer/cast/grid";
import { STAGE } from "../Spots";

const { side } = PRINT;

/** where prints stand: what they're on, a tag under each */
export const COLS = 5;
export const ROWS = 2;
const SHELF = { x: 62, y: 19, w: STAGE.w - 62, gap: 35 } as const;
export const CELL_W = Math.floor(SHELF.w / COLS);
/** a place's middle, and the row its print stands on */
export const placeOf = (i: number) => ({
  x: SHELF.x + 1 + (i % COLS) * CELL_W + Math.floor(CELL_W / 2),
  y: SHELF.y + Math.floor(i / COLS) * SHELF.gap,
});
/** the top of the tags, from there */
export const TAG = 4;

/** the bed: its middle, and the row a print stands on */
export const BED = { x: 26, y: 53 } as const;
/** the nozzle, at home */
export const TIP = [BED.x - 1, 19] as const;

export const BACK = (() => {
  const g = new Grid(STAGE.w, STAGE.h);
  // the frame
  g.box(4, 3, 44, 5, "e", { cut: 1 });
  g.box(5, 8, 4, 50, "e").box(43, 8, 4, 50, "e");
  // the bed, and the base under it
  g.box(12, BED.y, 28, 3, "c").rect(22, BED.y + 3, 8, 3, "b");
  g.box(1, 58, 50, 12, "e", { cut: 1 });
  g.box(6, 61, 17, 6, "k", { lit: "b", dim: "b" });
  g.disc(42, 63.5, 3, "e").set(42, 62, "x").set(42, 63, "x");
  // the shelves
  for (let r = 0; r < ROWS; r++) {
    const y = SHELF.y + r * SHELF.gap;
    g.box(SHELF.x, y, SHELF.w, 3, "e");
    // brackets, between the names
    for (const x of [SHELF.x + CELL_W, SHELF.x + (COLS - 1) * CELL_W]) g.rect(x, y + 3, 3, 1, "b").rect(x, y + 4, 2, 1, "b").rect(x, y + 5, 1, 1, "b");
  }
  return g.rows();
})();
/** the readout's line, filled as it prints */
export const BAR = { x: 8, y: 63, w: 13, h: 2 } as const;

/** the rail and the head, from the nozzle's tip */
export const RAIL = { art: new Grid(38, 3).box(0, 0, 38, 3, "c").rows(), dx: 7 - TIP[0], dy: -8 } as const;
export const HEAD = {
  art: new Grid(11, 10).box(0, 0, 11, 7, "e", { cut: 1 }).rect(3, 2, 5, 3, "k").set(8, 2, "x").rect(4, 7, 3, 1, "a").rect(4, 8, 3, 1, "b").set(5, 9, "a").rows(),
  dx: -5,
  dy: -9,
} as const;

const LETTERS = ".vxz";
/** a drawing as letters, with the empty rows under it gone so it stands on
 *  its own feet */
export function rowsOf(data: string): readonly string[] {
  const rows = Array.from({ length: side }, (_, y) => [...data.slice(y * side, (y + 1) * side)].map((c) => LETTERS[Number(c)]).join(""));
  while (rows.length > 1 && !/[^.]/.test(rows[rows.length - 1])) rows.pop();
  return rows;
}

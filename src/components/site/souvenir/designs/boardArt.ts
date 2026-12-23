/** The guest board (`boardScene.ts`): a bare circuit board in the desk's
 *  greys, and the parts visitors solder onto it, in the light. */

import type { Part } from "@/lib/souvenirs/types";
import { Grid } from "../../footer/cast/grid";
import { STAGE } from "../Spots";

export const COLS = 5;
export const ROWS = 3;
/** a part and its two leads, as wide and tall as the place left for it */
export const PART = { w: 20, h: 10 } as const;
/** a place on the board: the part's corner, a row of names under it */
const CELL = { x: 8, y: 4, w: 38, h: 21 } as const;
export const placeOf = (i: number) => ({ x: CELL.x + (i % COLS) * CELL.w, y: CELL.y + Math.floor(i / COLS) * CELL.h });
export const CELL_W = CELL.w;
/** the joints: the middle of each pad, from the part's corner */
export const JOINTS = [1, PART.w - 2] as const;
export const JOINT_Y = 5;

/** which letter each goes by on a board, as in any schematic */
export const LETTER: Record<Part, string> = { led: "D", chip: "U", resistor: "R", capacitor: "C", button: "S" };

/** the board with nothing on it: its traces, holes, and a pair of pads and an
 *  outline for each part to come */
export const BOARD = (() => {
  const g = new Grid(STAGE.w, STAGE.h);
  g.box(0, 0, STAGE.w, STAGE.h, "e", { cut: 2 });
  // from each part on to the next, and down to the next row, turning at 45°
  for (let i = 0; i < COLS * ROWS; i++) {
    const { x, y } = placeOf(i);
    const [col, row] = [i % COLS, Math.floor(i / COLS)];
    const from = x + PART.w;
    if (col < COLS - 1) g.rect(from, y + JOINT_Y, CELL.w - PART.w, 1, "c");
    if (row < ROWS - 1 && (col + row) % 2 === 0) {
      const down = CELL.h - 5;
      g.rect(from + 10, y + JOINT_Y, 1, 1, "d");
      for (let k = 0; k < 3; k++) g.set(from + 11 + k, y + JOINT_Y + 1 + k, "c");
      g.rect(from + 14, y + JOINT_Y + 4, 1, down - 3, "c");
    }
  }
  for (let i = 0; i < COLS * ROWS; i++) {
    const { x, y } = placeOf(i);
    for (const j of JOINTS) g.rect(x + j - 1, y + JOINT_Y - 1, 3, 3, "z");
    // its outline, dashed
    for (let k = 4; k < PART.w - 4; k++) if (k % 3) g.set(x + k, y + 1, "d").set(x + k, y + PART.h - 1, "d");
    for (const k of [3, 4, 6, 7]) g.set(x + 4, y + k, "d").set(x + PART.w - 5, y + k, "d");
  }
  // a plated hole in each corner
  for (const [x, y] of [[4, 4], [STAGE.w - 5, 4], [4, STAGE.h - 5], [STAGE.w - 5, STAGE.h - 5]] as const)
    g.rect(x - 1, y - 2, 3, 5, "z").rect(x - 2, y - 1, 5, 3, "z").rect(x - 1, y - 1, 3, 3, "k");
  return g.rows();
})();

/** two leads out to the pads, with a part's body drawn over them */
const part = (draw: (g: Grid) => void) => {
  const g = new Grid(PART.w, PART.h);
  g.rect(1, JOINT_Y, PART.w - 2, 1, "a");
  draw(g);
  return g.rows();
};

export const PART_ART: Record<Part | "off", readonly string[]> = {
  led: part((g) => g.disc(9.5, 4.5, 4.8, "x", "v", "y").put(7, 2, [".nn", "nn", "n"]).rect(5, 9, 10, 1, "b")),
  off: part((g) => g.disc(9.5, 4.5, 4.8, "o", "z", "q").put(7, 2, [".y", "y"]).rect(5, 9, 10, 1, "b")),
  chip: part((g) => {
    for (const y of [2, 5, 8]) g.rect(2, y, 16, 1, "a");
    g.box(4, 0, 12, 10, "k", { lit: "m", dim: "b" }).rect(6, 2, 2, 2, "x").rect(9, 5, 5, 1, "z").rect(9, 7, 3, 1, "z");
  }),
  // thicker at its ends, banded
  resistor: part((g) =>
    g
      .shape((x, y) => x >= 3 && x <= 16 && Math.abs(y - 5) <= (x < 7 || x > 12 ? 3 : 2), "w", "v", "y")
      .rect(5, 3, 1, 5, "o")
      .rect(8, 4, 1, 3, "o")
      .rect(10, 4, 1, 3, "r")
      .rect(14, 3, 1, 5, "z"),
  ),
  // a can on its side, a stripe down the end that's negative
  capacitor: part((g) =>
    g
      .box(3, 1, 14, 8, "c", { cut: 1 })
      .rect(5, 2, 1, 6, "k")
      .rect(12, 2, 3, 6, "x")
      .rect(13, 3, 1, 1, "k")
      .rect(13, 6, 1, 1, "k")
      .rect(7, 3, 4, 1, "m"),
  ),
  button: part((g) => g.box(4, 0, 12, 10, "c", { cut: 1 }).disc(9.5, 4.5, 3, "x", "v", "y")),
};

/** the iron, its tip at the bottom left */
export const IRON_H = 34;
export const IRON = (() => {
  const g = new Grid(34, IRON_H);
  /** a stretch of it, along the diagonal: from, to, and how thick */
  const run = (from: number, to: number, thick: number, fill: string, lit: string, dim: string) =>
    g.shape(
      (x, y) => {
        const [u, v] = [x + (IRON_H - 1 - y), x - (IRON_H - 1 - y)];
        return u >= from * 2 && u < to * 2 && Math.abs(v) <= thick;
      },
      fill,
      lit,
      dim,
    );
  run(0, 5, 1, "m", "a", "b");
  run(5, 14, 2, "b", "a", "b");
  run(14, 16, 4, "x", "v", "y");
  run(16, 30, 3, "e", "a", "b");
  return g.rows();
})();

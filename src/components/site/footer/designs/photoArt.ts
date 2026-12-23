/** The Group Photo's camera (`photoScene.ts`), from behind, on its tripod. */

import { Grid } from "../cast/grid";

export const CAMERA_W = 88;
export const CAMERA_H = 106;
/** the screen on its back, and the lamp that blinks as it counts */
export const SCREEN = { x: 10, y: 29, w: 56, h: 28 } as const;
export const TALLY = { x: 75, y: 27 } as const;
export const FLASH = { x: 28, y: 2, w: 28 } as const;
/** where a print comes out of its side */
export const SLOT = { x: 4, y: 32 } as const;

export const CAMERA = (() => {
  const g = new Grid(CAMERA_W, CAMERA_H);
  /** a leg `wide` across, lit down its left */
  const leg = (x0: number, y0: number, x1: number, y1: number, wide: number) => {
    for (let y = y0; y <= y1; y++) {
      const x = Math.round(x0 + ((x1 - x0) * (y - y0)) / (y1 - y0));
      for (let i = 0; i < wide; i++) g.set(x + i, y, i === 0 ? "a" : i === wide - 1 ? "b" : "e");
    }
  };
  // the tripod: the far leg, the near two, their clamps and feet
  leg(43, 70, 43, 103, 3);
  leg(38, 70, 16, 103, 4);
  leg(48, 70, 69, 103, 4);
  g.box(25, 84, 8, 4, "m").box(56, 84, 8, 4, "m").rect(30, 91, 28, 1, "b").rect(30, 90, 28, 1, "c");
  g.box(13, 102, 8, 4, "k").box(67, 102, 8, 4, "k").box(41, 102, 7, 4, "k");
  g.box(38, 63, 13, 8, "e", { cut: 1 }).rect(51, 66, 9, 2, "a").rect(51, 68, 9, 1, "b").box(59, 65, 4, 5, "m");
  // the body, and the leather round its middle
  g.box(4, 22, 80, 42, "e", { cut: 3 });
  g.rect(6, 26, 76, 35, "c");
  // the screen's frame
  g.box(SCREEN.x - 3, SCREEN.y - 3, SCREEN.w + 6, SCREEN.h + 6, "e", { cut: 1 });
  g.rect(SCREEN.x - 1, SCREEN.y - 1, SCREEN.w + 2, SCREEN.h + 2, "k");
  // its buttons: a wheel, one over and two under
  g.disc(76, 42, 5, "e").disc(76, 42, 2, "k", "b", "a");
  g.box(73, 32, 7, 3, "m").box(72, 52, 4, 4, "m").box(78, 52, 4, 4, "m");
  g.box(TALLY.x - 1, TALLY.y - 1, 4, 4, "k", { lit: "k", dim: "k" });
  // the top: mode dial, prism, shutter button, strap lugs
  g.box(9, 17, 14, 5, "m");
  for (let x = 11; x < 22; x += 2) g.set(x, 19, "k");
  g.shape((x, y) => y >= 14 && y <= 23 && x >= 34 - (y - 14) && x <= 50 + (y - 14), "e").box(35, 17, 15, 5, "k", { lit: "b", dim: "a" });
  g.box(64, 19, 12, 3, "m").box(67, 16, 6, 3, "x", { lit: "v", dim: "z" });
  g.box(1, 26, 4, 6, "m").box(83, 26, 4, 6, "m");
  // the flash in its shoe
  g.box(FLASH.x, FLASH.y, FLASH.w, 11, "e", { cut: 1 }).rect(FLASH.x + 2, FLASH.y + 2, FLASH.w - 4, 2, "y").rect(FLASH.x + 3, FLASH.y + 2, 6, 1, "v");
  g.put(FLASH.x + 4, FLASH.y + 6, ["mm.mm.mm", "bb.bb.bb"]).rect(38, 13, 9, 1, "k");
  return g.rows();
})();

/** a print: its border, with the picture's place left dark */
export const PRINT = { w: 36, h: 28, x: 3, y: 3, pw: 30, ph: 17 } as const;
export const PRINT_ART = new Grid(PRINT.w, PRINT.h).box(0, 0, PRINT.w, PRINT.h, "n", { lit: "n", dim: "w" }).rect(PRINT.x, PRINT.y, PRINT.pw, PRINT.ph, "k").rows();

/** the bench the back row's on, `w` long */
export const BENCH_H = 35;
export const bench = (w: number) => {
  const g = new Grid(w, BENCH_H);
  for (const x of [8, Math.round(w / 2) - 3, w - 14]) g.box(x, 5, 6, BENCH_H - 5, "e").rect(x - 1, BENCH_H - 2, 8, 2, "b");
  g.rect(12, 20, w - 24, 1, "m").rect(12, 21, w - 24, 2, "c");
  return g.box(0, 0, w, 6, "e", { cut: 1 }).rows();
};

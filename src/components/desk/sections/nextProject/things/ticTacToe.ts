import { SOUNDS } from "../sounds";
import { share } from "../turn";
import { BOARD, board } from "./boardArt";
import { OVER, sampled, type Spot, type Thing, type Trick } from "./thing";

/** Tic-Tac-Toe. It's won, and the winning line goes right across the
 *  page, that parts along it. */

const MIDDLE = { x: BOARD.x + BOARD.cell * 1.5 + 0.5, y: BOARD.y + BOARD.cell * 1.5 + 0.5 };

const STRIKES = [300, 520] as const;
const PARTS = 780;
/** how far apart the two sides are, from the line to each */
const apart = (t: number, all: number) => all * t ** 2.4;

const strike = (on: Spot): Trick => ({
  itself: (at) => board(share(at, 0, 260)),
  over(easel, at) {
    // through the middle one, and on both ways
    const [cx, cy] = [on.x + MIDDLE.x, on.y + MIDDLE.y];
    const reach = share(at, ...STRIKES) ** 1.6;
    const t = share(at, STRIKES[1] + 30, STRIKES[1] + 30 + PARTS);
    if (!reach || t >= 1) return;
    // (it's drawn from the first cross, down through the last, and up out of the top)
    const [up, down] = [36 + (on.w + on.h) * share(reach, 0.25, 1), 72 * share(reach, 0, 0.3) - 36 + on.h * share(reach, 0.3, 1)];
    const off = (apart(t, on.w + on.h) * Math.SQRT2) / 2;
    for (const side of off < 1.5 ? [0] : [-1, 1])
      for (let k = -Math.ceil(up); k <= down; k++) {
        const [x, y] = [Math.round(cx + k + side * off), Math.round(cy + k - side * off)];
        easel.set(x, y, "n").set(x + 1, y, side < 0 ? "x" : "n").set(x - 1, y, side > 0 ? "x" : "n").set(x + 2, y, "x").set(x - 2, y, "x");
      }
  },
  pages() {
    const [cx, cy] = [on.px(on.x + MIDDLE.x), on.py(on.y + MIDDLE.y)];
    const long = on.wide + on.tall;
    return [
      {
        on: "new",
        frames: sampled(36, (t) => {
          const off = (apart(t, long) * Math.SQRT2) / 2;
          const corner = (k: number, side: number) => `${(cx + k * long + side * off).toFixed(1)}px ${(cy + k * long - side * off).toFixed(1)}px`;
          return { ...OVER, clipPath: `polygon(${corner(-2, -1)}, ${corner(2, -1)}, ${corner(2, 1)}, ${corner(-2, 1)})` };
        }),
      },
    ];
  },
});

export const ticTacToe: Thing = {
  w: BOARD.w,
  h: BOARD.h,
  rest: () => board(),
  hover: { ms: 1300, draw: (t) => board(t < 0.4 ? t / 0.4 : t < 0.8 ? 1 : 0, "z") },
  before: STRIKES[1] + 30,
  after: PARTS,
  sounds: SOUNDS.tictactoe,
  trick: strike,
};

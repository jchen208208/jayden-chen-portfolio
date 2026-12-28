import { SOUNDS } from "../sounds";
import { share } from "../turn";
import { CELL, MINES, NUMBER, NUMBERS, TILE, mines } from "./minesArt";
import { OVER, chance, type Spot, type Thing } from "./thing";

/** Minesweeper. Its flag's pulled out, and the square that was in
 *  opens, and then all the rest of the window. */

const OPENS = 400;
const CLEARS = 1050;
/** the page opens in this many steps */
const STEPS = 34;

/** the squares over the window, as big as the thing's own and in line with them, and
 *  when each is opened, 0 to 1. It starts at (`x0`, `y0`) */
function squares(on: Spot, x0: number, y0: number) {
  const [left, up] = [Math.ceil(x0 / CELL), Math.ceil(y0 / CELL)];
  const [across, rows] = [Math.ceil((on.w - x0) / CELL) + left, Math.ceil((on.h - y0) / CELL) + up];
  const all = [];
  let most = 0;
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < across; i++) {
      // (it spreads as that does: in lumps)
      const far = Math.hypot(i - left, j - up) + chance(i, j) * 2.6 + chance(i >> 1, j >> 1) * 2.4;
      const when = i === left && j === up ? 0 : far;
      most = Math.max(most, when);
      const n = chance(j + 5, i + 9);
      all.push({ x: x0 + (i - left) * CELL, y: y0 + (j - up) * CELL, when, digit: n < 0.16 ? 1 : n < 0.24 ? 2 : n < 0.27 ? 3 : 0 });
    }
  // (quicker as it goes)
  for (const one of all) one.when = 0.9 * (one.when / most) ** 0.72;
  return { all, across };
}

export const minesweeper: Thing = {
  w: MINES.w,
  h: MINES.h,
  top: 24,
  rest: () => mines(),
  hover: { ms: 1100, draw: (t) => mines(t < 1 ? 1 + (Math.floor(t * 12) % 4) : 0) },
  before: OPENS,
  after: CLEARS,
  sounds: SOUNDS.minesweeper,
  trick(on) {
    const { all, across } = squares(on, on.x + MINES.x + CELL, on.y + MINES.y + CELL);
    return {
      itself: (at) => mines(1 + (Math.floor(at / 70) % 4), at < 300 ? Math.round(44 * share(at, 40, 300) ** 2) : null, at > 320),
      over(easel, at) {
        const t = share(at, OPENS, OPENS + CLEARS);
        if (!t || t >= 1) return;
        for (const { x, y, when, digit } of all) {
          // (it's there till the page is, under it)
          const since = t - Math.ceil(when * STEPS) / STEPS - 0.016;
          // it's a square just before it's opened, and has its number for a moment after
          if (since < 0 && since > -0.12) easel.art(TILE, x, y);
          else if (since >= 0 && since < 0.14 && digit) easel.art(NUMBERS[digit], x + NUMBER.x, y + NUMBER.y);
        }
      },
      pages() {
        const size = on.px(CELL) - on.px(0);
        return [
          {
            on: "new",
            // (each frame's as it is till the next one)
            easing: "linear",
            frames: Array.from({ length: STEPS + 1 }, (_, n) => {
              let d = "";
              const open = (k: number) => k < all.length && all[k].when <= n / STEPS;
              for (let k = 0; k < all.length; k++) {
                if (!open(k)) continue;
                const from = k;
                while (open(k + 1) && (k + 1) % across) k++;
                d += `M${on.px(all[from].x)} ${on.py(all[from].y)}h${size * (k - from + 1)}v${size}h${-size * (k - from + 1)}z`;
              }
              return { ...OVER, offset: n / STEPS, easing: "steps(1, end)", clipPath: n === STEPS ? "none" : `path("${d || "M0 0h0v0h0z"}")` };
            }),
          },
        ];
      },
    };
  },
};

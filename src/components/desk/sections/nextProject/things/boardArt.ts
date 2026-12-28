import { Sheet, bar, box, rounded } from "./kit";

/** Tic-Tac-Toe, one move from won. */

export const BOARD = { w: 90, h: 98, x: 9, y: 7, cell: 24 };
/** who has which square, from the top left: the last one's still to go */
const GAME = "XO..XOO..";
const LAST = 8;

/** `last`: how much of the last cross is there, 0 to 1, and in what */
export function board(last = 0, ink = "x", g = new Sheet(BOARD.w, BOARD.h)) {
  g.over(bar(16, 84, 9, 96, 2.6), "b", "m", "b").over(bar(74, 84, 81, 96, 2.6), "b", "m", "b");
  const frame = rounded(0, 0, 90, 88, 4);
  g.over(frame, "c").tint(frame, (i, j) => (j > 83 ? "e" : undefined)).shape(box(6, 4, 78, 78), "k", "k", "b");
  // (it's a slate, with a pen on its ledge)
  for (const [a, b, w] of [[13, 13, 5], [66, 72, 7], [40, 58, 5], [70, 34, 4]]) g.rect(a, b, w, 1, "e");
  const { x, y, cell } = BOARD;
  for (const n of [1, 2]) g.rect(x + n * cell - 1, y + 1, 2, cell * 3 - 2, "b").rect(x + 1, y + n * cell - 1, cell * 3 - 2, 2, "b");
  [...GAME].forEach((who, n) => {
    const [a, b] = [x + (n % 3) * cell + 12, y + Math.floor(n / 3) * cell + 12];
    if (who === "X") cross(g, a, b, 1, "x");
    if (who === "O") nought(g, a, b);
  });
  cross(g, x + (LAST % 3) * cell + 12, y + Math.floor(LAST / 3) * cell + 12, last, ink);
  return g.over(box(34, 82, 18, 3), "a", "a", "b").rect(49, 82, 3, 3, "x");
}

/** a cross round (`x`, `y`): one stroke of it, and then the other */
function cross(g: Sheet, x: number, y: number, much: number, ink: string) {
  for (let n = 0; n < 26 * much; n++) {
    const [along, second] = [n % 13, n >= 13];
    g.rect(x + (second ? 6 - along : along - 6) - 1, y + along - 6, 3, 1, ink);
  }
}
const nought = (g: Sheet, x: number, y: number) => {
  for (let j = -7; j < 7; j++)
    for (let i = -7; i < 7; i++) {
      const far = Math.hypot(i + 0.5, j + 0.5);
      if (far < 7 && far > 4.2) g.set(x + i, y + j, "a");
    }
};

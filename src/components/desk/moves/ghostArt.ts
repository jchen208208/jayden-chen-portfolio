/**
 * The ghost out of the name's pipes (`name/letters/pipes`), all of it: the same
 * head, and under it a body that trails after it as it goes. Imports nothing, so
 * a plain script can draw it.
 *
 * In art pixels, `w` white, `p` its shade, the palest of the light, `k` its
 * eyes.
 */

/** the sheet it's drawn on, and where the head's top left is on it: there's room
 *  for its tail either side, and for an arm */
export const GHOST = { w: 22, h: 18, x: 7, y: 1, head: 8, tall: 14 } as const;

export type Pose = {
  /** px its tail's swept to one side, the way it's come from */
  lean: number;
  /** the way it's looking: -1 left, 1 right */
  look: number;
  /** its eyes are shut */
  blink?: boolean;
  /** which way its tail's curled, as it hangs there */
  curl?: 0 | 1;
  /** its arm: up, and which way that's leaning */
  wave?: 0 | 1 | 2;
  /** or out, to its left or its right */
  reach?: -1 | 0 | 1;
};

/** the head's sides, row by row: from, to */
const HEAD = [
  [2, 6],
  [1, 7],
  [0, 8],
  [0, 8],
  [0, 8],
  [0, 8],
  [0, 8],
] as const;
/** the body's under it, narrower the further down */
const BODY = [
  [0, 8],
  [0, 8],
  [0, 8],
  [0, 7],
  [1, 7],
  [2, 6],
  [3, 5],
] as const;
/** how far over its tail is, hanging, either way */
const CURL = [
  [0, 0, 0, 0, 1, 2, 4],
  [0, 0, 0, 0, 0, -1, -2],
] as const;

/** its arm up, both ways it goes */
const ARM = {
  1: [[8, 7], [8, 6], [9, 6], [9, 5], [9, 4], [10, 4], [10, 3], [9, 3]],
  2: [[8, 7], [8, 6], [9, 7], [9, 6], [10, 6], [10, 5], [11, 5], [11, 4], [10, 4]],
} as const;
/** and out to its right, with hold of something */
const REACH = [[8, 7], [8, 6], [9, 7], [9, 6], [10, 6], [11, 6], [11, 5]] as const;

/** `put` is told each pixel of it, on the sheet */
export function drawGhost({ lean, look, blink, curl = 0, wave = 0, reach = 0 }: Pose, put: (x: number, y: number, ink: "w" | "p" | "k") => void) {
  const row = (y: number, from: number, to: number, shade: number) => {
    for (let x = from; x < to; x++) put(GHOST.x + x, GHOST.y + y, x >= to - shade ? "p" : "w");
  };
  HEAD.forEach(([from, to], y) => row(y, from, to, y ? 1 : 0));
  BODY.forEach(([from, to], i) => {
    const y = HEAD.length + i;
    // it trails further the lower it is
    const off = Math.round(lean * ((i + 0.4) / BODY.length) ** 1.5 + (Math.abs(lean) < 2 ? CURL[curl][i] : 0));
    row(y, from + off, to + off, i > 1 && i < 5 ? 2 : 1);
  });
  // the face, a pixel over to the side it's looking
  const at = GHOST.x + (look > 0 ? 1 : look < 0 ? -1 : 0);
  if (!blink)
    for (const x of [1, 5]) {
      put(at + x + (look < 0 ? 1 : 0), GHOST.y + 3, "k");
      put(at + x + (look < 0 ? 1 : 0), GHOST.y + 4, "k");
    }
  else for (const x of [1, 5]) put(at + x + (look < 0 ? 1 : 0), GHOST.y + 4, "p");
  put(at + 3 + (look < 0 ? 1 : 0), GHOST.y + 6, "k");
  put(at + 1 + (look < 0 ? 1 : 0), GHOST.y + 6, "p");
  put(at + 5 + (look < 0 ? 1 : 0), GHOST.y + 6, "p");
  // an arm: a stub each side, or one of them up
  if (reach > 0 || wave) for (const [x, y] of reach > 0 ? REACH : ARM[wave || 1]) put(GHOST.x + x, GHOST.y + y, "w");
  else if (lean < 3) put(GHOST.x + 8, GHOST.y + 7, "p");
  if (reach < 0) for (const [x, y] of REACH) put(GHOST.x + GHOST.head - 1 - x, GHOST.y + y, "w");
  else if (lean > -3) put(GHOST.x - 1, GHOST.y + 7, "w");
}

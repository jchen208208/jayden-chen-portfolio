/**
 * What a footer scene is drawn on: a grid of art pixels (`PX` screen px
 * each, the desk's scale) as wide as the page, from a little under the
 * sign-off's last line down to the page's foot — and where the footer's
 * words sit in it, so a scene can be laid out round them.
 *
 * Nothing here touches React or the DOM, so a plain script (`npx jiti`) can
 * run a scene out for a look.
 */

/** screen px per art pixel */
export const PX = 4;

/** a box in art pixels: `x1`/`y1` are just past its last column/row */
export type Box = { x0: number; y0: number; x1: number; y1: number };

export type Stage = {
  cols: number;
  rows: number;
  /** the content's edges, in columns: the gutters are outside them */
  textL: number;
  textR: number;
  /** the rows the footer's words span, and the row the © bar starts at */
  textTop: number;
  textBottom: number;
  barTop: number;
  /** every line of words, the © and the theme bar included */
  words: Box[];
  /** the links, by id (`projects`, `github`, `email`, …), so a scene can
   *  answer when one's hovered or focused */
  links: { id: string; box: Box }[];
};

/** the pointer in art pixels, and how far it moved since last seen */
export type Pointer = { x: number; y: number; dx: number; dy: number };

export interface Scene {
  /** a shade per art pixel, row by row, numbered as in `pond/paint`'s
   *  `LETTERS` (0 is empty, showing the black page) */
  readonly cells: Uint8Array;
  /** one step, `HZ` times a second; leaves `cells` painted */
  tick(): void;
  pointer(p: Pointer | null): void;
  /** the link under the pointer or holding the focus, if any */
  active(id: string | null): void;
}

export type SceneMaker = new (stage: Stage, rnd: () => number) => Scene;

/** ticks a second, and how many run before a scene's first shown (it's also
 *  the still that reduced motion gets) */
export const HZ = 30;
export const WARM = 120;

/** behind the words a scene's drawn at this share of its brightness… */
const DIM = 0.16;
/** …this many art pixels out from them, easing back up over this many — far
 *  fewer round the © and the theme bar, which have bare black round them, so
 *  what runs along the page's foot isn't smudged out beside them */
const PAD = 1;
const EASE = 3;
const EASE_FOOT = 0.5;

/** how bright each art pixel's drawn: full, but turned right down behind the
 *  words, so nothing passing there can take their contrast */
export function brightness({ cols, rows, words, barTop }: Stage) {
  const out = new Float32Array(cols * rows).fill(1);
  for (const b of words) {
    const ease = b.y0 >= barTop ? EASE_FOOT : EASE;
    const reach = Math.ceil(PAD + ease);
    for (let y = Math.max(0, b.y0 - reach); y < Math.min(rows, b.y1 + reach); y++) {
      const dy = Math.max(b.y0 - y, y - (b.y1 - 1), 0);
      for (let x = Math.max(0, b.x0 - reach); x < Math.min(cols, b.x1 + reach); x++) {
        const dx = Math.max(b.x0 - x, x - (b.x1 - 1), 0);
        const t = Math.min(1, Math.max(0, (Math.hypot(dx, dy) - PAD) / ease));
        const i = y * cols + x;
        out[i] = Math.min(out[i], DIM + (1 - DIM) * t * t * (3 - 2 * t));
      }
    }
  }
  return out;
}

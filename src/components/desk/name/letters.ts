/**
 * The hero name's letters: a chunky pixel face, 24 art pixels tall with
 * strokes five across, shaded like the desk under it — lit along the edges
 * facing up and left, darker along those facing down and right. The Forest
 * and Critters names are built on these; the Objects name draws its own.
 *
 * Imports nothing at runtime, so a plain script can load it to draw the art
 * out for a look.
 */

import { Grid, rect, ring, poly, union, within, shaded, type Shape } from "./raster";

/** the letters' height, art px */
export const CAP = 24;
/** art px between letters, and between the two words */
export const LETTER_GAP = 3;
export const WORD_GAP = 13;

/**
 * The name's greys — lighter than the desk's (whose objects are dark bodies),
 * so the name reads at a glance, but the same three-tone lighting. The
 * darkest is still over 3:1 on the black page (the rule the squares kept).
 */
export const NAME_GREYS = {
  /** an edge facing the light */
  H: "#d6d6dc",
  /** the face */
  G: "#a4a4aa",
  /** an edge facing away */
  S: "#6c6c72",
} as const;

export const FACE = { lit: "H", body: "G", dark: "S" } as const;

type Glyph = { w: number; shape: Shape };

const half = (shape: Shape, keep: Shape): Shape => within(shape, keep);

export const GLYPHS: Record<string, Glyph> = {
  J: {
    w: 14,
    shape: union(
      rect(9, 0, 14, 17),
      rect(3, 0, 14, 5),
      half(ring(7, 16, 7, 8, 5), rect(0, 16, 14, 24)),
      rect(0, 13, 5, 16),
    ),
  },
  A: {
    w: 16,
    shape: union(
      rect(0, 8, 5, 24),
      rect(11, 8, 16, 24),
      half(ring(8, 8, 8, 8, 5), rect(0, 0, 16, 8)),
      rect(5, 13, 11, 18),
    ),
  },
  Y: {
    w: 15,
    shape: union(
      rect(0, 0, 5, 7),
      rect(10, 0, 15, 7),
      half(ring(7.5, 7, 7.5, 8, 5), rect(0, 7, 15, 24)),
      rect(5, 12, 10, 24),
    ),
  },
  D: {
    w: 15,
    shape: union(
      rect(0, 0, 5, 24),
      rect(0, 0, 7, 5),
      rect(0, 19, 7, 24),
      half(ring(7, 12, 8, 12, 5), rect(7, 0, 15, 24)),
    ),
  },
  E: {
    w: 13,
    shape: union(rect(0, 0, 5, 24), rect(0, 0, 13, 5), rect(0, 9.5, 11, 14.5), rect(0, 19, 13, 24)),
  },
  N: {
    w: 16,
    shape: union(
      rect(0, 0, 5, 24),
      rect(11, 0, 16, 24),
      poly([
        [0, 0],
        [5.5, 0],
        [16, 24],
        [10.5, 24],
      ]),
    ),
  },
  C: {
    w: 14,
    shape: union(
      half(ring(8, 12, 8, 12, 5), rect(0, 0, 8, 24)),
      rect(8, 0, 14, 5),
      rect(8, 19, 14, 24),
    ),
  },
  H: {
    w: 16,
    shape: union(rect(0, 0, 5, 24), rect(11, 0, 16, 24), rect(5, 9.5, 11, 14.5)),
  },
  // the "Hi!"'s: a dotted i, full height like the squares', and a bang
  i: { w: 5, shape: union(rect(0, 0, 5, 5), rect(0, 8, 5, 24)) },
  "!": { w: 5, shape: union(rect(0, 0, 5, 16), rect(0, 19, 5, 24)) },
};

/** one letter of the name, drawn, and where it sits (art px from the name's
 *  left edge) */
export type Placed = { char: string; x: number; w: number; rows: string[] };

/** a letter's grid, shaded */
export function letter(char: string): string[] {
  const g = GLYPHS[char] ?? GLYPHS[char.toUpperCase()];
  if (!g) throw new Error(`no glyph for ${char}`);
  return shaded(g.shape, g.w, CAP, FACE).rows();
}

/** `text` laid out letter by letter: each letter's slot along the line, and
 *  the line's whole width. `draw` gives each letter's art (the shaded face by
 *  default); a design that swaps in its own art passes its own. */
export function spell(
  text: string,
  draw: (char: string, index: number) => string[] = (c) => letter(c),
): { letters: Placed[]; width: number } {
  const letters: Placed[] = [];
  let x = 0;
  let index = 0;
  text.split(" ").forEach((word, wi) => {
    if (wi) x += WORD_GAP - LETTER_GAP;
    for (const char of word) {
      if (letters.length) x += LETTER_GAP;
      const rows = draw(char, index++);
      const w = rows[0]?.length ?? 0;
      letters.push({ char, x, w, rows });
      x += w;
    }
  });
  return { letters, width: x };
}

/** a grid of placed letters (and anything else) as one picture — for the
 *  preview script */
export function compose(width: number, height: number, items: { rows: readonly string[]; x: number; y: number }[]) {
  const g = new Grid(width, height);
  for (const it of items) g.stamp(it.rows, it.x, it.y);
  return g.rows();
}

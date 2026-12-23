import { rampColour, rampPosition } from "@/lib/goldRamp";
import { mulberry32 } from "@/lib/svg";
import { glyph, ROWS } from "./glyphs";

/**
 * Lays a line of words as mosaic (`MosaicLine` draws it): each letter's
 * strokes cut into tiles of a few lengths, in the light's own shades, a pixel
 * of black grout between them — the desk screens' mosaic (`ScreenMosaic`),
 * in the shape of letters. Seeded, so it's the same tiles on the server and
 * in every render.
 */

/** a block of a letter, in art pixels: how thick its strokes are */
export const BLOCK = 6;
/** between one letter and the next, and between words (art px) */
const GAP = 4;
const SPACE = 18;
/** how many blocks a tile runs along a stroke, where there's room */
const SHORTEST = 2;
const LONGEST = 4;
/** touching tiles sit at least this far apart along the ramp, so they always
 *  read apart; the best of this many tries is taken */
const MIN_STEP = 0.12;
const TRIES = 24;

export type Tile = { x: number; y: number; w: number; h: number; fill: string; letter: number };

/** one tile in blocks, before it's shaded */
type Piece = { x: number; y: number; w: number; h: number };

/** a letter's blocks covered in straight tiles, one block thick */
function cut(blocks: boolean[][], rnd: () => number): Piece[] {
  const free = blocks.map((row) => [...row]);
  const run = (x: number, y: number, dx: number, dy: number) => {
    let n = 0;
    while (free[y + dy * n]?.[x + dx * n]) n++;
    return n;
  };
  const pieces: Piece[] = [];
  for (let y = 0; y < free.length; y++) {
    for (let x = 0; x < free[y].length; x++) {
      if (!free[y][x]) continue;
      const across = run(x, y, 1, 0);
      const down = run(x, y, 0, 1);
      const flat = across === down ? rnd() < 0.5 : across > down;
      const most = Math.max(across, down);
      let n = Math.min(most, SHORTEST + Math.floor(rnd() * (LONGEST - SHORTEST + 1)));
      // no lone block left over at the end of a stroke, if it can be helped
      if (most - n === 1) n = n < LONGEST ? n + 1 : n - 1;
      const piece = flat ? { x, y, w: n, h: 1 } : { x, y, w: 1, h: n };
      for (let i = 0; i < n; i++) free[y + (flat ? 0 : i)][x + (flat ? i : 0)] = false;
      pieces.push(piece);
    }
  }
  return pieces;
}

const meet = (a: Piece, b: Piece) =>
  a.x <= b.x + b.w && b.x <= a.x + a.w && a.y <= b.y + b.h && b.y <= a.y + a.h;

/** the line's tiles, and the size of the whole, in art pixels */
export function layLine(text: string, seed: number): { tiles: Tile[]; w: number; h: number } {
  const rnd = mulberry32(seed);
  const tiles: Tile[] = [];
  let left = 0;
  [...text].forEach((char, letter) => {
    const blocks = glyph(char);
    if (!blocks) {
      left += SPACE - GAP;
      return;
    }
    const pieces = cut(blocks, rnd);
    const shades: number[] = [];
    pieces.forEach((p) => {
      const near = shades.filter((_, j) => meet(p, pieces[j]));
      const clear = (t: number) => Math.min(1, ...near.map((s) => Math.abs(s - t)));
      let best = rampPosition(rnd, true);
      for (let k = 1; k < TRIES && clear(best) < MIN_STEP; k++) {
        const t = rampPosition(rnd, true);
        if (clear(t) > clear(best)) best = t;
      }
      shades.push(best);
      // the grout's taken off a tile's right and bottom, only where the
      // letter carries on past it, so its outside edges stay flush
      const on = (x: number, y: number) => blocks[y]?.[x] ?? false;
      const right = Array.from({ length: p.h }, (_, k) => on(p.x + p.w, p.y + k)).some(Boolean);
      const below = Array.from({ length: p.w }, (_, k) => on(p.x + k, p.y + p.h)).some(Boolean);
      tiles.push({
        x: left + p.x * BLOCK,
        y: p.y * BLOCK,
        w: p.w * BLOCK - (right ? 1 : 0),
        h: p.h * BLOCK - (below ? 1 : 0),
        fill: rampColour(best),
        letter,
      });
    });
    left += blocks[0].length * BLOCK + GAP;
  });
  return { tiles, w: left - GAP, h: ROWS * BLOCK };
}

/**
 * The grid the résumé themes paint on — pixel art as letters, one letter a
 * pixel, in the desk's palette (`desk/pixel/palette.ts`: greys `a m b d c e k`
 * light → dark, the theme's light `v w x y z`) plus the three letters a hovered
 * button brightens (`u q r`, see `RT_INK` in `../pixel.tsx`).
 *
 * A `Canvas` has its origin at the résumé mat's top-left corner, so a theme
 * paints in the mat's own art pixels and spills out past it onto `pad` — the
 * frame, the roof over it, the ground under it.
 *
 * Nothing here touches React or the DOM, so a plain script (`npx jiti`) can
 * load it and print the art out as letters for a look.
 */

export type Pad = { t: number; r: number; b: number; l: number };

export class Canvas {
  readonly cells: string[][];

  constructor(
    readonly cols: number,
    readonly rows: number,
    readonly pad: Pad,
  ) {
    this.cells = Array.from({ length: rows + pad.t + pad.b }, () =>
      Array<string>(cols + pad.l + pad.r).fill("."),
    );
  }

  /** whether (x, y), in mat pixels, is on the grid */
  has(x: number, y: number) {
    const gx = x + this.pad.l;
    const gy = y + this.pad.t;
    return gy >= 0 && gy < this.cells.length && gx >= 0 && gx < this.cells[0].length;
  }

  put(x: number, y: number, letter: string) {
    if (letter === "." || !this.has(x, y)) return;
    this.cells[y + this.pad.t][x + this.pad.l] = letter;
  }

  /** clears a pixel back to nothing */
  clear(x: number, y: number) {
    if (this.has(x, y)) this.cells[y + this.pad.t][x + this.pad.l] = ".";
  }

  get(x: number, y: number) {
    return this.has(x, y) ? this.cells[y + this.pad.t][x + this.pad.l] : ".";
  }

  rect(x: number, y: number, w: number, h: number, letter: string) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.put(x + i, y + j, letter);
  }

  /** a sprite with its top-left at (x, y); its `.`s leave what's under them */
  stamp(sprite: readonly string[], x: number, y: number) {
    sprite.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) this.put(x + i, y + j, row[i]);
    });
  }

  /** a sprite standing on row `bottom` (its last row there), its left edge at x */
  stand(sprite: readonly string[], x: number, bottom: number) {
    this.stamp(sprite, x, bottom - sprite.length + 1);
  }

  toRows() {
    return this.cells.map((row) => row.join(""));
  }
}

/** a number in [0, 1) from integers — always the same for the same ones, so
 *  the art comes out the same on the server and in every render */
export function noise(...keys: number[]) {
  let h = 0x2545f491;
  for (const k of keys) {
    h = Math.imul(h ^ (k | 0), 0x9e3779b1);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** a slow, smooth wander in [-1, 1] along t — a few sines out of step, for a
 *  root or a reed that shouldn't run dead straight */
export function wander(t: number, seed: number) {
  const p = noise(seed) * 6.283;
  const q = noise(seed, 1) * 6.283;
  return (Math.sin(t / 11 + p) * 0.6 + Math.sin(t / 5.3 + q) * 0.3 + Math.sin(t / 2.7 + p * 2) * 0.1);
}

/** letters swapped by `map`, the rest kept */
export function recolor(rows: readonly string[], map: Record<string, string>): string[] {
  return rows.map((row) => [...row].map((l) => map[l] ?? l).join(""));
}

/** a sprite mirrored left ↔ right */
export function mirror(rows: readonly string[]): string[] {
  return rows.map((row) => [...row].reverse().join(""));
}

/** a sprite with its width and height */
export function sized(rows: readonly string[]) {
  return { rows, w: rows[0]?.length ?? 0, h: rows.length };
}

/** sprites laid side by side on one baseline, `gap` pixels apart (negative
 *  to overlap), into one sprite */
export function row(sprites: readonly (readonly string[])[], gaps: readonly number[] = []): string[] {
  const h = Math.max(...sprites.map((s) => s.length));
  let w = 0;
  const at: number[] = [];
  sprites.forEach((s, i) => {
    at.push(w);
    w += (s[0]?.length ?? 0) + (i < sprites.length - 1 ? (gaps[i] ?? 1) : 0);
  });
  const c = new Canvas(w, h, { t: 0, r: 0, b: 0, l: 0 });
  sprites.forEach((s, i) => c.stand(s, at[i], h - 1));
  return c.toRows();
}

/** The drawing kit for the letters whose hover effects are worked out rather
 *  than typed out. Imports nothing. */

/** a grid of letters, `.` for empty */
export class Grid {
  readonly cells: string[][];

  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.cells = Array.from({ length: h }, () => Array<string>(w).fill("."));
  }

  has(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  put(x: number, y: number, letter: string) {
    if (letter !== "." && this.has(x, y)) this.cells[y][x] = letter;
  }

  /** a sprite with its top-left at (x, y); its `.`s leave what's under them */
  stamp(rows: readonly string[], x: number, y: number) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) this.put(x + i, y + j, row[i]);
    });
  }

  rows() {
    return this.cells.map((r) => r.join(""));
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

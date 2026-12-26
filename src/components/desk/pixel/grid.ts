/** each grey a tone darker, as the desk's shadows fall */
const DARKER: Record<string, string> = { a: "b", m: "b", b: "c", d: "e", c: "e", e: "k" };

/**
 * Drawing the bigger props: a letter grid filled by shapes, each with the
 * desk's lighting — a pale rim along its top and left, a dimmer one along
 * its bottom and right (`palette`).
 */
export class Grid {
  private cells: string[][];
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.cells = Array.from({ length: h }, () => Array<string>(w).fill("."));
  }
  set(x: number, y: number, l: string) {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.cells[y][x] = l;
    return this;
  }
  rect(x: number, y: number, w: number, h: number, l: string) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, l);
    return this;
  }
  /** a shape given by which pixels are in it, filled and rimmed */
  shape(inside: (x: number, y: number) => boolean, fill: string, lit = "a", dim = "b") {
    const on = (x: number, y: number) => x >= 0 && y >= 0 && x < this.w && y < this.h && inside(x, y);
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        if (!on(x, y)) continue;
        const l = !on(x, y - 1) || !on(x - 1, y) ? lit : !on(x, y + 1) || !on(x + 1, y) ? dim : fill;
        if (l !== ".") this.set(x, y, l);
      }
    return this;
  }
  /** a box with its corners off by `cut` */
  box(x: number, y: number, w: number, h: number, fill: string, { cut = 0, lit = "a", dim = "b" } = {}) {
    const [r, b] = [x + w - 1, y + h - 1];
    return this.shape(
      (i, j) => i >= x && i <= r && j >= y && j <= b && Math.min(i - x, r - i) + Math.min(j - y, b - j) >= cut,
      fill,
      lit,
      dim,
    );
  }
  disc(cx: number, cy: number, r: number, fill: string, lit = "a", dim = "b") {
    return this.shape((x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r, fill, lit, dim);
  }
  /** a shape that stands in front of what's drawn already: it casts a shadow on
   *  that, just right of itself and just below */
  over(inside: (x: number, y: number) => boolean, fill: string, lit = "a", dim = "b") {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++)
        if (!inside(x, y) && (inside(x - 1, y) || inside(x, y - 1))) this.set(x, y, DARKER[this.cells[y][x]] ?? this.cells[y][x]);
    return this.shape(inside, fill, lit, dim);
  }
  /** a shape's inside, off its rims, in other letters: `letter` gives each
   *  pixel's, or nothing to leave it */
  tint(inside: (x: number, y: number) => boolean, letter: (x: number, y: number) => string | undefined) {
    const on = (x: number, y: number) => x >= 0 && y >= 0 && x < this.w && y < this.h && inside(x, y);
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        if (!on(x, y) || !on(x, y - 1) || !on(x - 1, y) || !on(x, y + 1) || !on(x + 1, y)) continue;
        const l = letter(x, y);
        if (l) this.set(x, y, l);
      }
    return this;
  }
  /** rows of letters, as they are; `.` leaves what's there */
  put(x: number, y: number, rows: readonly string[]) {
    rows.forEach((row, j) => [...row].forEach((l, i) => l !== "." && this.set(x + i, y + j, l)));
    return this;
  }
  /** emptied, to see through */
  clear(inside: (x: number, y: number) => boolean) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (inside(x, y)) this.cells[y][x] = ".";
    return this;
  }
  rows(): readonly string[] {
    return this.cells.map((r) => r.join(""));
  }
}

/** each grey a tone darker, as the desk's shadows fall (and the same for the
 *  parts of an award that can be coloured: `awardArt.ts`) */
const DARKER: Record<string, string> = { a: "b", m: "b", b: "c", d: "e", c: "e", e: "k", A: "B", M: "B", B: "C", C: "E", E: "K" };

/**
 * Drawing the bigger props: a letter grid filled by shapes, each with the
 * desk's lighting — a pale rim along its top and left, a dimmer one along
 * its bottom and right (`palette`).
 *
 * It can have room to spare over its top and past its sides (`top`, `side`),
 * for what moves out there: that's at negative y, and x under 0 or from `w`.
 */
export class Grid {
  private cells: string[][];
  constructor(
    readonly w: number,
    readonly h: number,
    readonly top = 0,
    readonly side = 0,
  ) {
    this.cells = Array.from({ length: h + top }, () => Array<string>(w + side * 2).fill("."));
  }
  private has(x: number, y: number) {
    return x >= -this.side && y >= -this.top && x < this.w + this.side && y < this.h;
  }
  private get(x: number, y: number) {
    return this.cells[y + this.top][x + this.side];
  }
  /** goes over every pixel, row by row (or only those it's been told to look at) */
  private each(visit: (x: number, y: number) => void) {
    const { x: left, y: top, w, h } = this.only ?? { x: -this.side, y: -this.top, w: this.w + this.side * 2, h: this.h + this.top };
    for (let y = top; y < top + h; y++) for (let x = left; x < left + w; x++) visit(x, y);
  }
  private only: { x: number; y: number; w: number; h: number } | null = null;
  /** the shapes drawn from now on are all in there: on a big sheet, that saves going over
   *  the rest of it for each */
  within(x: number, y: number, w: number, h: number) {
    this.only = { x, y, w, h };
    return this;
  }
  set(x: number, y: number, l: string) {
    if (this.has(x, y)) this.cells[y + this.top][x + this.side] = l;
    return this;
  }
  rect(x: number, y: number, w: number, h: number, l: string) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, l);
    return this;
  }
  /** a shape given by which pixels are in it, filled and rimmed */
  shape(inside: (x: number, y: number) => boolean, fill: string, lit = "a", dim = "b") {
    const on = (x: number, y: number) => this.has(x, y) && inside(x, y);
    this.each((x, y) => {
      if (!on(x, y)) return;
      const l = !on(x, y - 1) || !on(x - 1, y) ? lit : !on(x, y + 1) || !on(x + 1, y) ? dim : fill;
      if (l !== ".") this.set(x, y, l);
    });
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
    this.each((x, y) => {
      if (!inside(x, y) && (inside(x - 1, y) || inside(x, y - 1))) this.set(x, y, DARKER[this.get(x, y)] ?? this.get(x, y));
    });
    return this.shape(inside, fill, lit, dim);
  }
  /** a shape's inside, off its rims, in other letters: `letter` gives each
   *  pixel's, or nothing to leave it */
  tint(inside: (x: number, y: number) => boolean, letter: (x: number, y: number) => string | undefined) {
    const on = (x: number, y: number) => this.has(x, y) && inside(x, y);
    this.each((x, y) => {
      if (!on(x, y) || !on(x, y - 1) || !on(x - 1, y) || !on(x, y + 1) || !on(x + 1, y)) return;
      const l = letter(x, y);
      if (l) this.set(x, y, l);
    });
    return this;
  }
  /** rows of letters, as they are; `.` leaves what's there */
  put(x: number, y: number, rows: readonly string[]) {
    rows.forEach((row, j) => [...row].forEach((l, i) => l !== "." && this.set(x + i, y + j, l)));
    return this;
  }
  /** emptied, to see through */
  clear(inside: (x: number, y: number) => boolean) {
    this.each((x, y) => {
      if (inside(x, y)) this.set(x, y, ".");
    });
    return this;
  }
  rows(): readonly string[] {
    return this.cells.map((r) => r.join(""));
  }
}

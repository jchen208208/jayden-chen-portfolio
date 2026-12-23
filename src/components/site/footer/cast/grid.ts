/**
 * Drawing the bigger props: a letter grid filled by shapes, each with the
 * desk's lighting — a pale rim along its top and left, a dimmer one along
 * its bottom and right (`desk/pixel/palette`).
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

/** figures, 3 × 5 */
export const DIGITS: Record<string, readonly string[]> = {
  "0": ["###", "#.#", "#.#", "#.#", "###"],
  "1": [".#.", "##.", ".#.", ".#.", "###"],
  "2": ["###", "..#", "###", "#..", "###"],
  "3": ["###", "..#", ".##", "..#", "###"],
  "4": ["#.#", "#.#", "###", "..#", "..#"],
  "5": ["###", "#..", "###", "..#", "###"],
  "6": ["###", "#..", "###", "#.#", "###"],
  "7": ["###", "..#", ".#.", ".#.", ".#."],
  "8": ["###", "#.#", "###", "#.#", "###"],
  "9": ["###", "#.#", "###", "..#", "###"],
};
export function drawDigits(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size = 1) {
  [...text].forEach((d, i) =>
    DIGITS[d]?.forEach((row, j) =>
      [...row].forEach((on, k) => on === "#" && ctx.fillRect(x + (i * 4 + k) * size, y + j * size, size, size)),
    ),
  );
}

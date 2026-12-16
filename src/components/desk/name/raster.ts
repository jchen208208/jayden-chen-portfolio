/**
 * The hero name's drawing kit: shapes tested pixel by pixel, and a grid of
 * letters to paint them into — one letter a pixel, one string a row, as the
 * rest of the site's pixel art is (`sections/pixelArt.ts` turns the rows into
 * SVG paths).
 *
 * A shape is asked about each pixel's centre, so `rect(0, 0, 5, 24)` is five
 * pixels across and 24 down. Curves come out as clean staircases at any size,
 * which is why the letters are built from shapes rather than typed out.
 *
 * Imports nothing, so a plain script (`npx jiti`) can load it to draw the art
 * out for a look.
 */

/** whether the point (x, y) is inside */
export type Shape = (x: number, y: number) => boolean;

export const rect =
  (x0: number, y0: number, x1: number, y1: number): Shape =>
  (x, y) =>
    x >= x0 && x < x1 && y >= y0 && y < y1;

export const ellipse =
  (cx: number, cy: number, rx: number, ry: number): Shape =>
  (x, y) =>
    ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;

/** an elliptical band `t` thick inside the ellipse's edge */
export const ring = (cx: number, cy: number, rx: number, ry: number, t: number): Shape => {
  const outer = ellipse(cx, cy, rx, ry);
  const inner = rx > t && ry > t ? ellipse(cx, cy, rx - t, ry - t) : () => false;
  return (x, y) => outer(x, y) && !inner(x, y);
};

/** a polygon through `pts` (even–odd) */
export const poly =
  (pts: readonly (readonly [number, number])[]): Shape =>
  (x, y) => {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i];
      const [xj, yj] = pts[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };

/** a stroke from (x0, y0) to (x1, y1), `r` either side of it, round-ended */
export const capsule =
  (x0: number, y0: number, x1: number, y1: number, r: number): Shape =>
  (x, y) => {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = dx * dx + dy * dy;
    const t = len ? Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / len)) : 0;
    return (x - (x0 + t * dx)) ** 2 + (y - (y0 + t * dy)) ** 2 <= r * r;
  };

export const union =
  (...shapes: Shape[]): Shape =>
  (x, y) =>
    shapes.some((s) => s(x, y));

export const minus =
  (shape: Shape, ...holes: Shape[]): Shape =>
  (x, y) =>
    shape(x, y) && !holes.some((h) => h(x, y));

export const within =
  (shape: Shape, clip: Shape): Shape =>
  (x, y) =>
    shape(x, y) && clip(x, y);

/** a grid of letters, `.` for empty */
export class Grid {
  readonly cells: string[][];

  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.cells = Array.from({ length: h }, () => Array<string>(w).fill("."));
  }

  static from(rows: readonly string[]) {
    const g = new Grid(Math.max(0, ...rows.map((r) => r.length)), rows.length);
    g.stamp(rows, 0, 0);
    return g;
  }

  has(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  get(x: number, y: number) {
    return this.has(x, y) ? this.cells[y][x] : ".";
  }

  filled(x: number, y: number) {
    return this.get(x, y) !== ".";
  }

  put(x: number, y: number, letter: string) {
    if (letter !== "." && this.has(x, y)) this.cells[y][x] = letter;
  }

  clear(x: number, y: number) {
    if (this.has(x, y)) this.cells[y][x] = ".";
  }

  /** every pixel whose centre is inside `shape`, in `letter` (or the letter
   *  `letter` gives for that pixel) */
  fill(shape: Shape, letter: string | ((x: number, y: number) => string)) {
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (shape(x + 0.5, y + 0.5)) this.put(x, y, typeof letter === "string" ? letter : letter(x, y));
      }
    }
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

/** a shape's pixels in a `w` × `h` grid, shaded the way the desk is lit —
 *  from the upper left: `lit` along every edge facing up or left, `dark`
 *  along every edge facing down or right, `body` inside */
export function shaded(
  shape: Shape,
  w: number,
  h: number,
  { lit, body, dark }: { lit: string; body: string; dark: string },
): Grid {
  const mask = new Grid(w, h);
  mask.fill(shape, "#");
  const g = new Grid(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!mask.filled(x, y)) continue;
      const up = mask.filled(x, y - 1);
      const left = mask.filled(x - 1, y);
      const down = mask.filled(x, y + 1);
      const right = mask.filled(x + 1, y);
      g.put(x, y, !up || !left ? lit : !down || !right ? dark : body);
    }
  }
  return g;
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

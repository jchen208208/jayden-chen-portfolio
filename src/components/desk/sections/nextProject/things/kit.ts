/**
 * What the projects' things are drawn with. It's the desk's own
 * way of drawing (`Grid`, `desk/pixel/grid.ts`: a shape's filled, with a pale rim on
 * its top and left and a dimmer one on its bottom and right), but quick enough to be
 * drawn afresh in every frame: each shape's worked out once, and only where it is.
 * No React in here, so Node can draw it out.
 */

/** left, top, right and bottom: the last two are just past it */
type Area = readonly [number, number, number, number];
/** whether a pixel's in a shape, and what area it's all in */
export type Inside = ((x: number, y: number) => boolean) & { area?: Area };

const within = (l: number, t: number, r: number, b: number, inside: (x: number, y: number) => boolean): Inside => Object.assign(inside, { area: [Math.floor(l), Math.floor(t), Math.ceil(r) + 1, Math.ceil(b) + 1] as const });
const joined = (all: readonly Inside[]): Area | undefined => (all.every((one) => one.area) ? all.map((one) => one.area!).reduce((p, q) => [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[2], q[2]), Math.max(p[3], q[3])]) : undefined);

/* ── shapes ── */

export const box = (x: number, y: number, w: number, h: number) => within(x, y, x + w, y + h, (i, j) => i >= x && i < x + w && j >= y && j < y + h);

export const oval = (cx: number, cy: number, rx: number, ry = rx) => within(cx - rx, cy - ry, cx + rx, cy + ry, (i, j) => ((i + 0.5 - cx) / rx) ** 2 + ((j + 0.5 - cy) / ry) ** 2 <= 1);

/** a box with round corners */
export const rounded = (x: number, y: number, w: number, h: number, r: number) =>
  within(x, y, x + w, y + h, (i, j) => {
    if (i < x || j < y || i >= x + w || j >= y + h) return false;
    const [a, b] = [Math.max(x + r - i - 0.5, i + 0.5 - (x + w - r), 0), Math.max(y + r - j - 0.5, j + 0.5 - (y + h - r), 0)];
    return a * a + b * b <= r * r;
  });

/** a box with its corners off by `cut` */
export const chipped = (x: number, y: number, w: number, h: number, cut: number) => within(x, y, x + w, y + h, (i, j) => i >= x && j >= y && i < x + w && j < y + h && Math.min(i - x, x + w - 1 - i) + Math.min(j - y, y + h - 1 - j) >= cut);

/** a straight piece with round ends: `half` as wide either side, and `end` at its other */
export const bar = (x0: number, y0: number, x1: number, y1: number, half: number, end = half) => {
  const [dx, dy, most] = [x1 - x0, y1 - y0, Math.max(half, end)];
  const long = dx * dx + dy * dy || 1;
  return within(Math.min(x0, x1) - most, Math.min(y0, y1) - most, Math.max(x0, x1) + most, Math.max(y0, y1) + most, (i, j) => {
    const [x, y] = [i + 0.5 - x0, j + 0.5 - y0];
    const t = Math.min(1, Math.max(0, (x * dx + y * dy) / long));
    return Math.hypot(x - dx * t, y - dy * t) <= half + (end - half) * t;
  });
};

/** all of some shapes at once */
export const either = (...all: Inside[]): Inside => Object.assign((i: number, j: number) => all.some((one) => one(i, j)), { area: joined(all) });
export const without = (a: Inside, ...b: Inside[]): Inside => Object.assign((i: number, j: number) => a(i, j) && !b.some((one) => one(i, j)), { area: a.area });
/** what's in the first that's also in the other */
export const inside = (a: Inside, b: (i: number, j: number) => boolean): Inside => Object.assign((i: number, j: number) => a(i, j) && b(i, j), { area: a.area });

/** something bent, along these points: round, and as wide at each as it says */
export function limb(points: readonly (readonly [x: number, y: number, half: number])[]): Inside {
  const parts = points.slice(1).map(([x, y, half], n) => bar(points[n][0], points[n][1], x, y, points[n][2], half));
  const area = joined(parts)!;
  // (each pixel's looked at just by the parts that are near it)
  const [l, t, r, b] = area;
  const wide = r - l + 1;
  const on = new Uint8Array(wide * (b - t + 1));
  for (const part of parts) {
    const [pl, pt, pr, pb] = part.area!;
    for (let j = pt; j < pb; j++) for (let i = pl; i < pr; i++) if (!on[(j - t) * wide + i - l] && part(i, j)) on[(j - t) * wide + i - l] = 1;
  }
  return within(l, t, r - 1, b - 1, (i, j) => i >= l && i < r && j >= t && j < b && on[(j - t) * wide + i - l] === 1);
}

/** a curve's points, from how it's bent (its two ends and what pulls at it between) */
export const bent = (p: readonly (readonly [number, number])[], many: number, half: (t: number) => number) =>
  Array.from({ length: many + 1 }, (_, n) => {
    const t = n / many;
    const s = 1 - t;
    const at = (k: 0 | 1) => s ** 3 * p[0][k] + 3 * s * s * t * p[1][k] + 3 * s * t * t * p[2][k] + t ** 3 * p[3][k];
    return [at(0), at(1), half(t)] as const;
  });

/* ── what they're drawn on ── */

/** each grey a tone darker, for the shadow one thing casts on another */
const DARKER: Record<string, string> = { a: "b", m: "b", b: "c", d: "e", c: "e", e: "k" };

/** it has some room over its top and past its sides (`top`, `side`), for what moves
 *  out there: that's at negative y, and x under 0 or from `w` */
export class Sheet {
  private readonly across: number;
  private readonly down: number;
  private readonly cells: string[];
  constructor(
    readonly w: number,
    readonly h: number,
    readonly top = 0,
    readonly side = 0,
  ) {
    [this.across, this.down] = [w + side * 2, h + top];
    this.cells = Array<string>(this.across * this.down).fill(".");
  }

  set(x: number, y: number, ink: string) {
    [x, y] = [x + this.side, y + this.top];
    if (x >= 0 && y >= 0 && x < this.across && y < this.down) this.cells[y * this.across + x] = ink;
    return this;
  }

  rect(x: number, y: number, w: number, h: number, ink: string) {
    [x, y] = [Math.round(x), Math.round(y)];
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, ink);
    return this;
  }

  /** a shape's pixels, worked out once, with one more all round it */
  private mask(shape: Inside) {
    const [l0, t0, r0, b0] = shape.area ?? [-this.side, -this.top, this.w + this.side, this.h];
    const [l, t, r, b] = [Math.max(-this.side, l0), Math.max(-this.top, t0), Math.min(this.w + this.side, r0), Math.min(this.h, b0)];
    const wide = Math.max(0, r - l) + 2;
    const on = new Uint8Array(wide * (Math.max(0, b - t) + 2));
    for (let j = t; j < b; j++) for (let i = l; i < r; i++) if (shape(i, j)) on[(j - t + 1) * wide + i - l + 1] = 1;
    return { l, t, r, b, wide, on };
  }

  /** a shape, filled and rimmed */
  shape(shape: Inside, fill: string, lit = "a", dim = "b", mask = this.mask(shape)) {
    const { l, t, r, b, wide, on } = mask;
    for (let j = t; j < b; j++)
      for (let i = l; i < r; i++) {
        const at = (j - t + 1) * wide + i - l + 1;
        if (on[at]) this.set(i, j, !on[at - wide] || !on[at - 1] ? lit : !on[at + wide] || !on[at + 1] ? dim : fill);
      }
    return this;
  }

  /** a shape that stands in front of what's drawn already: it casts a shadow on that,
   *  just right of itself and just below */
  over(shape: Inside, fill: string, lit = "a", dim = "b") {
    const mask = this.mask(shape);
    const { l, t, r, b, wide, on } = mask;
    for (let j = t; j <= b; j++)
      for (let i = l; i <= r; i++) {
        const at = (j - t + 1) * wide + i - l + 1;
        if (on[at] || !(on[at - 1] || on[at - wide])) continue;
        const cell = (j + this.top) * this.across + i + this.side;
        if (i < this.w + this.side && j < this.h) this.cells[cell] = DARKER[this.cells[cell]] ?? this.cells[cell];
      }
    return this.shape(shape, fill, lit, dim, mask);
  }

  /** what's inside a shape's rims in other inks: `ink` gives each pixel's, or nothing
   *  to leave it */
  tint(shape: Inside, ink: (x: number, y: number) => string | undefined | false) {
    const { l, t, r, b, wide, on } = this.mask(shape);
    for (let j = t; j < b; j++)
      for (let i = l; i < r; i++) {
        const at = (j - t + 1) * wide + i - l + 1;
        const own = on[at] && on[at - 1] && on[at + 1] && on[at - wide] && on[at + wide] && ink(i, j);
        if (own) this.set(i, j, own);
      }
    return this;
  }

  /** rows of letters, as they are; `.` leaves what's there */
  put(x: number, y: number, rows: readonly string[]) {
    [x, y] = [Math.round(x), Math.round(y)];
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) if (row[i] !== ".") this.set(x + i, y + j, row[i]);
    });
    return this;
  }

  rows(): readonly string[] {
    return Array.from({ length: this.down }, (_, j) => this.cells.slice(j * this.across, (j + 1) * this.across).join(""));
  }
}

/** its picture's kept, for as long as it's asked for in the same way */
export function kept<How extends readonly unknown[], Made>(make: (...how: How) => Made, most = 48) {
  const all = new Map<string, Made>();
  return (...how: How) => {
    const key = how.join();
    if (!all.has(key)) {
      if (all.size >= most) all.clear();
      all.set(key, make(...how));
    }
    return all.get(key)!;
  };
}

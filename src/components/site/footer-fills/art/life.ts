/**
 * "Life": Conway's Game of Life across the footer, each cell a square of
 * art pixels — the hero name's contribution squares, come alive. A cell's
 * born beside exactly three live ones and lives on beside two or three.
 *
 * Births thin out toward the middle (a share of them fail, more the lower
 * the field's `reach`), so it runs as a churning band out at each screen
 * edge, thinning to stragglers and the odd glider in behind the text. The
 * edges keep being reseeded — small random soups, gliders launched inward —
 * so it never dies away, and anything that's sat still too long crumbles,
 * so it never freezes either.
 *
 * A cell's shade is its age: newborn in the light's palest, down through
 * its shades as it lasts, grey if it's been sitting still; one that dies
 * leaves a grey ghost a generation or two. The pointer draws live cells.
 */

import { pickCol, reachAt, type Field, type Pointer, type Sim, type SimSpec } from "./field";

/** a cell's side, in art pixels */
const CELL = 2;
/** a birth fails this share of the time where `reach` is 0 (scaled down to
 *  none at the edges) */
const SUPPRESS = 0.35;
/** a cell older than this many generations may crumble, with these odds a
 *  generation, taking its neighbours with it */
const OLD = 24;
const CRUMBLE = 0.06;
/** per side, a generation: the odds of a soup dropping in (where, picked by
 *  `reach` raised to `SOUP_POW` — mostly out by the edge), its size, and how
 *  full it is */
const SOUP_ODDS = 0.5;
const SOUP_POW = 1;
const SOUP = 4;
const SOUP_FILL = 0.45;
/** per side, a generation: the odds of a glider launched inward */
const GLIDER_ODDS = 0.08;
/** the pointer: the odds it brings a cell it passes over to life */
const BRUSH = 0.6;

/** a glider heading right and down; flipped for the other ways */
const GLIDER = [
  [1, 0],
  [2, 1],
  [0, 2],
  [1, 2],
  [2, 2],
] as const;

/** the shades: newborn → old, then a dead cell's ghost */
const LETTERS = ["", "v", "w", "x", "y", "z", "b", "c", "e"] as const;
const shadeOfAge = (age: number) => (age < 1 ? 1 : age < 2 ? 2 : age < 4 ? 3 : age < 10 ? 4 : age < OLD ? 5 : 6);

class Life implements Sim {
  readonly cells: Uint8Array;
  private readonly w: number;
  private readonly h: number;
  private alive: Uint8Array;
  private next: Uint8Array;
  private age: Uint16Array;
  private ghost: Uint8Array;
  /** each life column's odds of a birth going through */
  private readonly births: Float32Array;

  constructor(
    private readonly f: Field,
    private readonly rnd: () => number,
  ) {
    this.cells = new Uint8Array(f.cols * f.rows);
    this.w = Math.ceil(f.cols / CELL);
    this.h = Math.floor(f.rows / CELL);
    const n = this.w * this.h;
    this.alive = new Uint8Array(n);
    this.next = new Uint8Array(n);
    this.age = new Uint16Array(n);
    this.ghost = new Uint8Array(n);
    this.births = new Float32Array(this.w);
    for (let i = 0; i < this.w; i++) this.births[i] = 1 - SUPPRESS * (1 - reachAt(f, (i + 0.5) * CELL));
  }

  private set(x: number, y: number) {
    if (x < 0 || x >= this.w || y < 0 || y >= this.h) return;
    const i = y * this.w + x;
    if (!this.alive[i]) this.age[i] = 0;
    this.alive[i] = 1;
  }

  pointer(p: Pointer | null) {
    if (!p || (!p.dx && !p.dy)) return;
    // every cell along the sweep since the last move
    const steps = Math.ceil(Math.max(Math.abs(p.dx), Math.abs(p.dy)) / CELL) + 1;
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const x = Math.floor((p.x - p.dx * t) / CELL);
      const y = Math.floor((p.y - p.dy * t) / CELL);
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) if (this.rnd() < BRUSH * (i || j ? 0.35 : 1)) this.set(x + i, y + j);
    }
  }

  private seed() {
    const { rnd, f, w, h } = this;
    for (const side of ["left", "right"] as const) {
      if (rnd() < SOUP_ODDS) {
        const cx = Math.floor(pickCol(f, rnd, SOUP_POW, side) / CELL);
        const cy = Math.floor(rnd() * (h - SOUP));
        for (let j = 0; j < SOUP; j++)
          for (let i = 0; i < SOUP; i++) if (rnd() < SOUP_FILL) this.set(cx - (SOUP >> 1) + i, cy + j);
      }
      if (rnd() < GLIDER_ODDS) {
        const down = rnd() < 0.5;
        // from somewhere out in the gutter (picked as the soups are), heading in
        const x0 = Math.min(w - 4, Math.max(1, Math.floor(pickCol(f, rnd, SOUP_POW, side) / CELL) - 1));
        const y0 = 1 + Math.floor(rnd() * (h - 5));
        for (const [gx, gy] of GLIDER)
          this.set(x0 + (side === "left" ? gx : 2 - gx), y0 + (down ? gy : 2 - gy));
      }
    }
  }

  tick() {
    const { w, h, alive, next, age, ghost, births, rnd } = this;
    this.seed();
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let n = 0;
        for (let j = -1; j <= 1; j++) {
          const yy = y + j;
          if (yy < 0 || yy >= h) continue;
          for (let i = -1; i <= 1; i++) {
            const xx = x + i;
            if ((i || j) && xx >= 0 && xx < w) n += alive[yy * w + xx];
          }
        }
        const k = y * w + x;
        if (alive[k]) next[k] = n === 2 || n === 3 ? 1 : 0;
        else next[k] = n === 3 && rnd() < births[x] ? 1 : 0;
      }
    }
    // an old cell crumbling takes its neighbours with it — on its own, a
    // block, say, would only grow it straight back
    for (let k = 0; k < alive.length; k++) {
      if (!alive[k] || age[k] <= OLD || rnd() >= CRUMBLE) continue;
      const x = k % w;
      const y = (k - x) / w;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const xx = x + i;
          const yy = y + j;
          if (xx >= 0 && xx < w && yy >= 0 && yy < h) next[yy * w + xx] = 0;
        }
    }
    for (let k = 0; k < next.length; k++) {
      if (next[k]) {
        age[k] = alive[k] ? Math.min(age[k] + 1, 60000) : 0;
        ghost[k] = 0;
      } else if (alive[k]) ghost[k] = 1;
      else if (ghost[k]) ghost[k] = ghost[k] < 2 ? ghost[k] + 1 : 0;
    }
    this.alive = next;
    this.next = alive;
    this.draw();
  }

  private draw() {
    const { cells, f, w, h, alive, age, ghost } = this;
    cells.fill(0);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const k = y * w + x;
        const shade = alive[k] ? shadeOfAge(age[k]) : ghost[k] ? 6 + ghost[k] : 0;
        if (!shade) continue;
        for (let j = 0; j < CELL; j++) {
          const row = (y * CELL + j) * f.cols;
          for (let i = 0; i < CELL; i++) {
            const c = x * CELL + i;
            if (c < f.cols) cells[row + c] = shade;
          }
        }
      }
    }
  }
}

export const SPEC: SimSpec = {
  letters: LETTERS,
  hz: 9,
  warm: 120,
  make: (f, rnd) => new Life(f, rnd),
};

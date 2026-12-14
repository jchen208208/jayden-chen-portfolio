/**
 * The footer's whole width as a grid of art pixels (`PX` screen px each, the
 * desk's scale), for the fills that run right across it — thickest out at
 * the screen's two edges and thinning in toward the middle, a few stragglers
 * reaching in behind the text, the way the keycaps do (`FooterBlocks`).
 *
 * `reach` is how thick a fill runs at each column, 1 at the screen's edges;
 * `dim` is how bright it's drawn there — full in the gutters, turned down
 * behind the text so the words keep their contrast.
 *
 * A fill here is a `Sim`: a grid of shades it steps forward a tick at a
 * time, drawn by `SimLayer`. Nothing here touches React or the DOM, so a
 * plain script (`npx jiti`) can run one out for a look.
 */

/** screen px per art pixel (`resume/pixel`'s `PX`, the desk's scale) */
const PX = 4;
/** the text's width, in px (`footerShared`'s `TEXT_W`: `max-w-6xl` less its
 *  `px-6` padding) */
const TEXT_W = 1104;

/** the keycaps' falloff (`FooterBlocks`): beside the text, a fill runs this
 *  share as thick as at the screen's edge… */
const TAIL = 0.18;
/** …easing off across the gutter this sharply (quicker near the edge, then a
 *  long thin tail)… */
const SPREAD_POW = 1.3;
/** …and on behind the text, thinning toward the footer's middle this
 *  sharply, to this share of `TAIL` at the very middle */
const MIDDLE_POW = 1.5;
const MIDDLE_FLOOR = 0.1;
/** behind the text a fill's drawn at this share of its brightness… */
const DIM_TEXT = 0.4;
/** …eased down to over this many columns in from the text's edge (and, for
 *  a fill that reaches above or below the text, this many rows) */
const DIM_RAMP = 10;
const DIM_RAMP_ROWS = 4;

/** where a fill that's the pond (`pondTop`, `pondSide`) sits round the
 *  footer, in rows of its own grid */
export type PondGeometry = {
  /** the water's surface: level with the foot of the lotus's pads */
  surface: number;
  /** the column the lotus's stem comes down at, if the lotus is showing */
  lotus: number | null;
  /** the sign-off's words beside the lotus — its "Hi!" and its two lines —
   *  as columns and the row they end on: nothing's drawn over them */
  words: { left: number; right: number; bottom: number } | null;
  /** the rows the footer's text spans */
  textTop: number;
  textBottom: number;
};

export type Field = {
  /** columns and rows of the grid (the last column may hang past the
   *  screen's edge) */
  cols: number;
  rows: number;
  /** the footer's exact width, in columns */
  width: number;
  /** the text's edges, in columns from the left */
  textL: number;
  textR: number;
  /** each column's `reach` and `dim`, and each row's share of that `dim`
   *  (1 level with the text, 0 clear of it — always 1 for a fill that only
   *  covers the text's rows) */
  reach: Float32Array;
  dim: Float32Array;
  dimRow: Float32Array;
  /** the pond's layout, for a fill that's the pond */
  pond?: PondGeometry;
  /** running totals of `reach`, for `pickCol` */
  cumulative: Float32Array;
};

/** eases 0 → 1 with a slow start and finish */
const smooth = (t: number) => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};

/** the field of a `w` × `h` px footer (or pond) */
export function fieldOf(w: number, h: number, pond?: PondGeometry): Field {
  const width = w / PX;
  const cols = Math.ceil(width);
  const rows = Math.floor(h / PX);
  const gutter = Math.max(0, (w - TEXT_W) / 2 / PX);
  const half = width / 2;
  const reach = new Float32Array(cols);
  const dim = new Float32Array(cols);
  const cumulative = new Float32Array(cols);
  let total = 0;
  for (let c = 0; c < cols; c++) {
    const x = c + 0.5;
    // columns in from the nearer screen edge
    const e = Math.max(0, Math.min(x, width - x));
    if (e < gutter) {
      const out = 1 - e / gutter;
      reach[c] = TAIL + (1 - TAIL) * out ** SPREAD_POW;
      dim[c] = 1;
    } else {
      // 1 at the text's edge, 0 at the footer's middle
      const edge = half > gutter ? Math.max(0, 1 - (e - gutter) / (half - gutter)) : 0;
      reach[c] = TAIL * (MIDDLE_FLOOR + (1 - MIDDLE_FLOOR) * edge ** MIDDLE_POW);
      dim[c] = 1 - (1 - DIM_TEXT) * smooth((e - gutter) / DIM_RAMP);
    }
    total += reach[c];
    cumulative[c] = total;
  }
  const dimRow = new Float32Array(rows).fill(1);
  if (pond) {
    for (let r = 0; r < rows; r++) {
      const off = Math.max(pond.textTop - (r + 1), r - pond.textBottom, 0);
      dimRow[r] = 1 - smooth(off / DIM_RAMP_ROWS);
    }
  }
  return { cols, rows, width, textL: gutter, textR: width - gutter, reach, dim, dimRow, pond, cumulative };
}

/** a column's `reach`, 0 off the grid */
export const reachAt = (f: Field, x: number) => {
  const c = Math.floor(x);
  return c >= 0 && c < f.cols ? f.reach[c] : 0;
};

/**
 * Whether something moving across from column `from` to `to` carries on:
 * always, if it's heading out toward a screen edge; heading in, with the
 * odds that keep a crowd of them as thick as `reach` everywhere they go.
 */
export function carries(f: Field, from: number, to: number, rnd: () => number) {
  const a = reachAt(f, from);
  const b = reachAt(f, to);
  return b >= a || (a > 0 && rnd() < b / a);
}

/** a column picked at random, as likely as its `reach` raised to `pow` —
 *  mostly out by the edges — from `side`'s half, or either */
export function pickCol(f: Field, rnd: () => number, pow = 1, side?: "left" | "right") {
  const lo = side === "right" ? Math.floor(f.width / 2) : 0;
  const hi = side === "left" ? Math.floor(f.width / 2) : f.cols;
  if (pow === 1) {
    const base = lo > 0 ? f.cumulative[lo - 1] : 0;
    const t = base + rnd() * (f.cumulative[hi - 1] - base);
    // the first column whose running total passes t
    let a = lo;
    let b = hi - 1;
    while (a < b) {
      const m = (a + b) >> 1;
      if (f.cumulative[m] < t) a = m + 1;
      else b = m;
    }
    return a;
  }
  // otherwise by rejection: the edges' reach is 1, so a column's kept with
  // its odds outright
  for (let i = 0; i < 200; i++) {
    const c = lo + Math.floor(rnd() * (hi - lo));
    if (rnd() < f.reach[c] ** pow) return c;
  }
  return side === "right" ? f.cols - 1 : 0;
}

/** the pointer over the footer, in art pixels, and how far it moved since
 *  it was last seen */
export type Pointer = { x: number; y: number; dx: number; dy: number };

/** a fill: a grid of shades — `cells[y * cols + x]`, 0 for nothing, else an
 *  index into its spec's `letters` — that steps on a tick at a time */
export interface Sim {
  readonly cells: Uint8Array;
  tick(): void;
  /** where the pointer is, or `null` once it's left the footer */
  pointer?(p: Pointer | null): void;
  /** for the pond: how far open the lotus is (0 the bud, 1 the open
   *  flower), as the lotus beside the sign-off plays its bloom */
  bloom?(open: number): void;
}

export type SimSpec = {
  /** for the pond: seen from `"top"` or `"side"`, and how many rows it
   *  reaches up above the foot of the lotus's pads (for reeds standing up
   *  out of the water, or the cove the lotus floats in). `SimLayer` then
   *  stretches it from there right down to the footer's foot, the bottom
   *  bar too, and tells the lotus which way it's being seen */
  pond?: { view: "top" | "side"; above: number };
  /** the shades a sim's cells number, as the desk's palette letters
   *  (`desk/pixel/palette.ts`): greys `a m b d c e k`, the light `v w x y z`;
   *  index 0 is nothing */
  letters: readonly string[];
  /** ticks a second */
  hz: number;
  /** ticks run before it's first shown, so it arrives already going — and,
   *  under reduced motion, the still it shows */
  warm: number;
  make(f: Field, rnd: () => number): Sim;
};

/** a small shared ramp, hottest → coolest, for fills that glow and cool:
 *  the light's five, then two greys */
export const COOLING = ["", "v", "w", "x", "y", "z", "b", "c"] as const;

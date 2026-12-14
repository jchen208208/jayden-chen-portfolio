/**
 * What the two ponds share (`pondTop`, seen from above, and `pondSide`, cut
 * through from the side): the bottom of the page as the lotus's pond — its
 * surface level with the foot of the lotus's pads beside the sign-off, down
 * to the page's foot.
 *
 * Everything's in the desk's palette (`desk/pixel/palette.ts`): the greys
 * `a m b d c e k`, lit from the upper left, for the pads, stones, plants and
 * water, and the theme's light `v w x y z` for what's alive and bright — the
 * koi, whose red is the light and whose white is its palest, and the lilies.
 *
 * Nothing here touches React or the DOM, so a plain script (`npx jiti`) can
 * run a pond out for a look.
 */

/** the pond's shades, as `cells` numbers them */
export const LETTERS = ["", "a", "m", "b", "d", "c", "e", "k", "v", "w", "x", "y", "z"] as const;
/** each letter's number */
export const P = { a: 1, m: 2, b: 3, d: 4, c: 5, e: 6, k: 7, v: 8, w: 9, x: 10, y: 11, z: 12 } as const;

/** a shade one step darker (greys toward black, the light toward bronze,
 *  bronze into grey) — for edges, shadows and things seen through water */
export const DARKER: Record<number, number> = {
  [P.a]: P.m,
  [P.m]: P.b,
  [P.b]: P.d,
  [P.d]: P.c,
  [P.c]: P.e,
  [P.e]: P.k,
  [P.k]: P.k,
  [P.v]: P.w,
  [P.w]: P.x,
  [P.x]: P.y,
  [P.y]: P.z,
  [P.z]: P.b,
};

/** a shade one step lighter — for the edges that face the light */
export const LIGHTER: Record<number, number> = {
  [P.a]: P.a,
  [P.m]: P.a,
  [P.b]: P.m,
  [P.d]: P.b,
  [P.c]: P.d,
  [P.e]: P.c,
  [P.k]: P.c,
  [P.v]: P.v,
  [P.w]: P.v,
  [P.x]: P.w,
  [P.y]: P.x,
  [P.z]: P.y,
};

/** a 4 × 4 ordered dither: a spot's threshold, 0–1 */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x: number, y: number) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

export type Rnd = () => number;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const between = (r: readonly [number, number], t: number) => r[0] + (r[1] - r[0]) * t;

/** a value along a table of `[at, value]` stops, straight between them */
export function along(table: readonly (readonly [number, number])[], t: number) {
  if (t <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    const [b, vb] = table[i];
    if (t <= b) {
      const [a, va] = table[i - 1];
      return lerp(va, vb, (t - a) / (b - a));
    }
  }
  return table[table.length - 1][1];
}

/** a grid of shades to paint on — the sim's `cells` */
export class Grid {
  constructor(
    readonly cols: number,
    readonly rows: number,
    readonly cells: Uint8Array,
  ) {}

  at(x: number, y: number) {
    const cx = Math.round(x);
    const cy = Math.round(y);
    return cx >= 0 && cx < this.cols && cy >= 0 && cy < this.rows ? this.cells[cy * this.cols + cx] : 0;
  }

  put(x: number, y: number, s: number) {
    const cx = Math.round(x);
    const cy = Math.round(y);
    if (s && cx >= 0 && cx < this.cols && cy >= 0 && cy < this.rows) this.cells[cy * this.cols + cx] = s;
  }

  /** only where nothing's painted yet */
  under(x: number, y: number, s: number) {
    if (!this.at(x, y)) this.put(x, y, s);
  }

  line(x0: number, y0: number, x1: number, y1: number, s: number, onlyEmpty = false) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const y = y0 + ((y1 - y0) * i) / n;
      if (onlyEmpty) this.under(x, y, s);
      else this.put(x, y, s);
    }
  }

  /** a circle's outline, radius `r`, on empty spots only */
  ring(cx: number, cy: number, r: number, s: number) {
    const n = Math.max(8, Math.ceil(r * 7));
    let px = NaN;
    let py = NaN;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const x = Math.round(cx + Math.cos(a) * r);
      const y = Math.round(cy + Math.sin(a) * r);
      if (x === px && y === py) continue;
      px = x;
      py = y;
      this.under(x, y, s);
    }
  }
}

/* ── koi ─────────────────────────────────────────────────────────────── */

/** a koi's markings: its body's shade, patches over it (ellipses in the
 *  fish's own frame — `s` 0 at the nose to 1 at the tail's root, `u` −1 to
 *  1 side to side, or top to belly seen side on) and its fins' shade */
export type Koi = {
  base: number;
  patches: { s: number; u: number; rs: number; ru: number; shade: number }[];
  fin: number;
  /** the darker shade along its edges, for roundness */
  edge: (shade: number) => number;
};

/** white edges darken to a pale grey, not toward the light */
const KOI_EDGE = (s: number) => (s === P.v ? P.a : s === P.k ? P.k : DARKER[s]);

type Variety = { weight: number; make: (rnd: Rnd) => Koi };

const blobs = (rnd: Rnd, n: number, shade: number, s: [number, number], size: [number, number]) =>
  Array.from({ length: n }, () => ({
    s: between(s, rnd()),
    u: (rnd() - 0.5) * 0.7,
    rs: between(size, rnd()),
    ru: 0.55 + rnd() * 0.6,
    shade,
  }));

/** the koi there are, as a pond would have them */
const VARIETIES: Variety[] = [
  // kohaku: white, with red over the back, often a red cap on the head
  {
    weight: 3,
    make: (rnd) => ({
      base: P.v,
      patches: [
        ...(rnd() < 0.6 ? [{ s: 0.06, u: 0, rs: 0.09, ru: 0.9, shade: P.x }] : []),
        ...blobs(rnd, 2 + Math.floor(rnd() * 2), P.x, [0.2, 0.75], [0.08, 0.15]),
      ],
      fin: P.a,
      edge: KOI_EDGE,
    }),
  },
  // sanke: kohaku with a few small black spots, never on the head
  {
    weight: 2,
    make: (rnd) => ({
      base: P.v,
      patches: [
        ...blobs(rnd, 2, P.x, [0.15, 0.7], [0.08, 0.14]),
        ...Array.from({ length: 3 + Math.floor(rnd() * 3) }, () => ({
          s: 0.25 + rnd() * 0.6,
          u: (rnd() - 0.5) * 1.2,
          rs: 0.035 + rnd() * 0.03,
          ru: 0.3,
          shade: P.k,
        })),
      ],
      fin: P.a,
      edge: KOI_EDGE,
    }),
  },
  // showa: black, wrapped in red and white
  {
    weight: 2,
    make: (rnd) => ({
      base: P.k,
      patches: [
        { s: 0.07, u: 0, rs: 0.1, ru: 0.9, shade: rnd() < 0.5 ? P.x : P.v },
        ...blobs(rnd, 2, P.x, [0.25, 0.7], [0.1, 0.16]),
        ...blobs(rnd, 1 + Math.floor(rnd() * 2), P.v, [0.3, 0.85], [0.06, 0.1]),
      ],
      fin: P.c,
      edge: KOI_EDGE,
    }),
  },
  // tancho: white, but for one round red spot on the head
  {
    weight: 1,
    make: () => ({ base: P.v, patches: [{ s: 0.09, u: 0, rs: 0.06, ru: 0.55, shade: P.x }], fin: P.a, edge: KOI_EDGE }),
  },
  // ogon: one metallic shade all over, brighter down the back
  {
    weight: 1.5,
    make: (rnd) => {
      const platinum = rnd() < 0.4;
      return {
        base: platinum ? P.a : P.w,
        patches: [{ s: 0.45, u: 0, rs: 0.45, ru: 0.32, shade: P.v }],
        fin: platinum ? P.m : P.x,
        edge: (s) => (s === P.v ? (platinum ? P.a : P.w) : DARKER[s]),
      };
    },
  },
  // chagoi: plain bronze, the big friendly one
  {
    weight: 1,
    make: () => ({ base: P.z, patches: [{ s: 0.45, u: 0, rs: 0.45, ru: 0.3, shade: P.y }], fin: P.b, edge: (s) => DARKER[s] }),
  },
];

/** a koi's markings, picked as a pond would have them */
export function pickKoi(rnd: Rnd): Koi {
  const total = VARIETIES.reduce((n, v) => n + v.weight, 0);
  let t = rnd() * total;
  for (const v of VARIETIES) if ((t -= v.weight) < 0) return v.make(rnd);
  return VARIETIES[0].make(rnd);
}

/** a koi's markings at (`s`, `u`) of its body */
export function koiPatch(k: Koi, s: number, u: number) {
  let shade = k.base;
  for (const p of k.patches) {
    const ds = (s - p.s) / p.rs;
    const du = (u - p.u) / p.ru;
    if (ds * ds + du * du < 1) shade = p.shade;
  }
  return shade;
}

/** a koi's shade at (`s`, `u`) of its body, seen from above: its markings,
 *  darker down its sides */
export function koiShade(k: Koi, s: number, u: number) {
  const shade = koiPatch(k, s, u);
  return Math.abs(u) > 0.72 ? k.edge(shade) : shade;
}

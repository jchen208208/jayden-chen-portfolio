import { BLACK, packed, type Inks, type Raster } from "./stage";

/**
 * A giant trophy, seen from anywhere (`cup.ts` says where). It's the cup on
 * the awards' own shelf (`awardArt.ts`), in the same units, with its lip
 * flared, its handles drawn out in a curl and an inside: that goes down in
 * ledges, to a floor for the awards.
 *
 * All of it but the handles is turned on a lathe, so it's a stack of rings,
 * and a ring's simple to see from anywhere: on each row of the window it
 * reaches so far either side of the middle. So the cup's drawn afresh for
 * wherever the camera is, never as a picture scaled up, and its pixels stay
 * the desk's however near it comes.
 */

/** where the camera is, in the cup's units */
export type View = {
  /** how far it's tipped, radians: 0 is level, a quarter turn straight down */
  tilt: number;
  /** how far off the middle of the rim it is. Under 0 it's down inside */
  far: number;
  /** where the middle of the rim is on the window, art px */
  x: number;
  y: number;
  /** how big something a unit wide is from a unit away, art px */
  lens: number;
};

/* ── its shape ─────────────────────────────────────────────────────────────── */

/** the lip's own radius, and the inside's at its top and its floor */
const LIP = 17.2;
const MOUTH = 15;
export const FLOOR = { r: 8.4, deep: 42 };
const LEDGES = 6;
const LEDGE = 0.75;
/** how far the handles stand above the rim and out from the middle, and how
 *  far down its foot is */
export const REACH = { up: 5.2, out: 26.8, down: 64 };

const bowl = (row: number) => 3 + 12.5 * Math.sqrt(Math.max(0, 1 - (row / 31) ** 2.4));

/** the outside, from the lip down: how far each part goes, how wide it is on
 *  the way, and how it's lit (`BANDS`) */
const OUTSIDE: readonly (readonly [to: number, r: (deep: number) => number, band: string])[] = [
  [1.5, (y) => LIP + 0.5 * Math.sin((Math.PI * y) / 1.5), "lip"],
  [3.3, (y) => LIP - 1.8 * Math.sqrt((y - 1.5) / 1.8), "under"],
  [6, (y) => bowl(y - 3.3), "bowl"],
  [7.2, (y) => bowl(y - 3.3) + 0.45, "bead"],
  [34, (y) => bowl(y - 3.3), "bowl"],
  // the stem: a collar, a knob, and out to the foot
  [36, (y) => 4.6 + 0.5 * Math.sin((Math.PI * (y - 34)) / 2), "bead"],
  [38, () => 2.2, "under"],
  [42, (y) => 2.2 + 2.2 * Math.sin((Math.PI * (y - 38)) / 4), "bowl"],
  [48, (y) => 2.2 + 7.3 * ((y - 42) / 6) ** 2, "bowl"],
  [48.02, () => 11, "step"],
  [51, () => 11, "bowl"],
  [51.02, () => 14.5, "step"],
  [54, () => 14.5, "bowl"],
  // the plate, engraved
  [54.6, () => 14.5, "plateTop"],
  [56.4, () => 14.5, "plate"],
  [57.2, () => 14.5, "wide"],
  [58.4, () => 14.5, "plate"],
  [59.2, () => 14.5, "narrow"],
  [60.6, () => 14.5, "plate"],
  [61.2, () => 14.5, "plateFoot"],
  [REACH.down, () => 14.5, "bowl"],
];

/** the handles, up from the bowl, out and over in a curl to the lip: how far
 *  out, how deep, and how thick */
const HANDLE = (() => {
  const through = [[11.5, 25], [16.5, 21.5], [21.5, 16], [24.6, 9], [25.2, 2], [23, -3.2], [19.4, -3.6], [17.6, -0.6], [18.4, 1.6]];
  const at = (i: number) => through[Math.min(through.length - 1, Math.max(0, i))];
  const points = through.slice(1).flatMap((_, i) =>
    Array.from({ length: 14 }, (_, k) => {
      // a smooth curve through each four in turn
      const t = k / 14;
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      return [0, 1].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3));
    }),
  );
  return points.map(([out, deep], i) => ({ out, deep, thick: 1.05 + 0.75 * Math.sin((Math.PI * i) / points.length) + (i > points.length - 5 ? 0.35 : 0) }));
})();

/* ── its shine ─────────────────────────────────────────────────────────────── */

/** a tone, and how far round it goes (degrees), one after another from the
 *  front of the cup to the back */
type Arcs<T> = readonly (readonly [until: number, tone: T])[];
/** …by the right, and by the left */
type Band<T> = readonly [right: Arcs<T>, left: Arcs<T>];

/** polished metal lit from the upper left, as on the shelf: a streak of the
 *  light down one side, the far side in shadow */
const BANDS: Record<string, Band<string>> = {
  lip: [
    [[10, "m"], [34, "b"], [60, "c"], [180, "e"]],
    [[20, "m"], [26, "v"], [36, "n"], [41, "v"], [58, "a"], [180, "m"]],
  ],
  under: [
    [[30, "e"], [180, "k"]],
    [[24, "e"], [40, "z"], [180, "e"]],
  ],
  bowl: [
    [[7, "c"], [40, "e"], [180, "k"]],
    [[20, "c"], [24, "b"], [28, "y"], [35, "x"], [39, "y"], [50, "b"], [180, "c"]],
  ],
  bead: [
    [[7, "b"], [40, "c"], [180, "e"]],
    [[20, "b"], [24, "m"], [39, "v"], [50, "a"], [180, "b"]],
  ],
  step: [
    [[50, "b"], [180, "c"]],
    [[24, "m"], [50, "v"], [180, "m"]],
  ],
  // the lip's top is rounded: its outer edge is lit at the upper left, its
  // inner one across from there
  lipTop: [
    [[50, "b"], [120, "b"], [150, "m"], [180, "a"]],
    [[40, "b"], [75, "m"], [105, "a"], [116, "v"], [146, "x"], [158, "v"], [180, "a"]],
  ],
  lipIn: [
    [[14, "b"], [22, "m"], [30, "v"], [50, "x"], [59, "v"], [84, "m"], [130, "b"], [180, "d"]],
    [[25, "b"], [180, "d"]],
  ],
};
/** a plate let into the front of a band, `half` degrees either side */
const plated = (half: number, ink: string, over = BANDS.bowl): Band<string> => {
  const [right, left] = over.map((arcs) => [[half, ink] as const, ...arcs.filter(([until]) => until > half)]);
  return [right, left];
};
BANDS.plateTop = plated(34, "a");
BANDS.plate = plated(34, "m");
BANDS.wide = plated(22, "c", BANDS.plate);
BANDS.narrow = plated(14, "c", BANDS.plate);
BANDS.plateFoot = plated(34, "b");

/** the inside: how light it is all the way round, a step of `LADDER` each.
 *  It's brightest at the lower right, facing the light, with a streak across
 *  from there that answers it */
const WALL: Band<number> = [
  [[14, 4], [28, 5], [40, 6], [52, 7], [64, 6], [84, 5], [116, 4], [150, 3], [180, 2]],
  [[20, 4], [52, 3], [104, 2], [126, 3], [133, 4], [143, 5], [150, 4], [160, 3], [180, 2]],
];
const LADDER = [..."01k3ecdbma"];
/** the same where the light catches a ledge */
const GOLD = [..."ssttzyyxxv"];
/** from here up a ledge catches it */
const CATCHES = 6;

/** a band made ready to draw: where its tones change, and their colours */
type Side = { sin: number[]; cos: number[]; inks: number[] };
type Lit = readonly [right: Side, left: Side];
const edges = (arcs: Arcs<unknown>) => {
  const turns = arcs.map(([until]) => (until * Math.PI) / 180);
  return { sin: turns.map(Math.sin), cos: turns.map(Math.cos) };
};
const WALL_EDGES = WALL.map(edges);

/** the cup's colours, in this light */
export type Metal = { bands: Record<string, Lit>; ladder: number[]; gold: number[]; handle: number[]; floor: number };
export function metalOf(inks: Inks): Metal {
  const ink = (letter: string) => packed(inks[letter]);
  const side = (arcs: Arcs<string>): Side => ({ ...edges(arcs), inks: arcs.map(([, letter]) => ink(letter)) });
  return {
    bands: Object.fromEntries(Object.entries(BANDS).map(([name, [right, left]]) => [name, [side(right), side(left)]])),
    ladder: LADDER.map(ink),
    gold: GOLD.map(ink),
    handle: [..."ambce"].map(ink),
    floor: packed(BLACK),
  };
}

/* ── drawing it ────────────────────────────────────────────────────────────── */

/** nearer the camera than this is behind it */
const NEAR = 1.2;
/** art px: what's thinner goes in with whatever's next to it, or it'd be drawn
 *  on some rows and not on others, a line of dots */
const THIN = 1;

/** a ring as the camera sees it. A point on it, `cos` round from its front,
 *  is `off - near * cos` away and `up - rise * cos` over where it's aimed */
type Ring = { r: number; off: number; near: number; up: number; rise: number };

export function drawCup({ w, h, pixels }: Raster, view: View, metal: Metal) {
  const { far, x: midX, y: midY, lens } = view;
  const [sin, cos] = [Math.sin(view.tilt), Math.cos(view.tilt)];
  pixels.fill(0);

  const ringAt = (deep: number, r: number): Ring => ({ r, off: far + deep * sin, near: r * cos, up: -deep * cos, rise: r * sin });
  const rowOf = (q: Ring, c: number) => midY - (lens * (q.up - q.rise * c)) / (q.off - q.near * c);
  const outOf = (q: Ring, s: number, c: number) => (lens * q.r * s) / (q.off - q.near * c);

  // Where a ring crosses each row: how far out, or -1 where it doesn't, and
  // the cosine of how far round it that is. The last two are kept: what's
  // painted is always between one ring and the next
  let [was, now] = [0, 1].map(() => ({ x: new Float32Array(h).fill(-1), c: new Float32Array(h) }));
  /** finds the next ring's, and says which rows it's on */
  const cross = (q: Ring) => {
    [was, now] = [now, was];
    now.x.fill(-1);
    const from = Math.max(0, Math.ceil(rowOf(q, -1) - 0.5));
    const to = Math.min(h - 1, Math.floor(rowOf(q, 1) - 0.5));
    for (let row = from; row <= to; row++) {
      const m = (midY - row - 0.5) / lens;
      const c = (q.up - m * q.off) / (q.rise - m * q.near);
      if (!(c >= -1 && c <= 1)) continue;
      now.x[row] = (lens * q.r * Math.sqrt(1 - c * c)) / (q.off - q.near * c);
      now.c[row] = c;
    }
    return [from, to] as const;
  };

  const run = (row: number, from: number, to: number, ink: number) => {
    const a = Math.max(0, Math.round(midX + from));
    const b = Math.min(w, Math.round(midX + to));
    if (b - a > 32) pixels.fill(ink, row * w + a, row * w + b);
    else for (let i = row * w + a, end = row * w + b; i < end; i++) pixels[i] = ink;
  };

  /** where a band's tones change, between ring `a` and ring `b`: on each row,
   *  `x + slope * row` */
  const seams = (a: Ring, b: Ring, lit: Lit) =>
    lit.map(({ sin: s, cos: c }) =>
      c.map((_, i) => {
        const [ax, ay, bx, by] = [outOf(a, s[i], c[i]), rowOf(a, c[i]), outOf(b, s[i], c[i]), rowOf(b, c[i])];
        const slope = Math.abs(by - ay) < 1e-6 ? 0 : (bx - ax) / (by - ay);
        return { x: bx - slope * (by - 0.5), slope };
      }),
    );

  /** paints a row of what's between two rings, both sides of the middle, where
   *  it's from `lo` to `hi` out. `inX` and `outX` are where the rings cross it
   *  and `inC` and `outC` how far round that is. (Between them's all there is of
   *  it, but for what was too thin to draw before: see `THIN`) */
  const paint = (row: number, inX: number, inC: number, outX: number, outC: number, lo: number, hi: number, lit: Lit, seam: ReturnType<typeof seams>) => {
    for (let k = 0; k < 2; k++) {
      const { cos: ends, inks } = lit[k];
      const last = ends.length - 1;
      const toneAt = (c: number) => {
        let i = 0;
        while (i < last && c <= ends[i]) i++;
        return i;
      };
      const put = (from: number, to: number, ink: number) => {
        const [a, b] = [Math.max(from, lo), Math.min(to, hi)];
        if (b <= a) return;
        if (k === 0) run(row, a, b, ink);
        else run(row, -b, -a, ink);
      };
      let i = toneAt(inC);
      const end = toneAt(outC);
      const way = Math.sign(end - i);
      let x = Math.min(inX, lo);
      for (; i !== end; i += way) {
        const cut = seam[k][way > 0 ? i : i - 1];
        const next = Math.min(outX, Math.max(x, cut.x + cut.slope * row));
        put(x, next, inks[i]);
        x = next;
      }
      put(x, Math.max(outX, hi), inks[end]);
    }
  };

  // (once the camera's past the lip there's only the inside)
  const inside = far - LIP * cos < NEAR;
  let last = ringAt(0, LIP);
  if (!inside) cross(last);
  // how far out what's been drawn reaches on each row, but for the handles:
  // the lip, to start with
  const reach = Float32Array.from(now.x);
  // (and once that's all round the window there's none of the outside to see)
  if (!inside && reach.some((x) => x < w / 2)) {
    drawHandles({ w, h, pixels }, view, reach, metal.handle);

    // ── the outside, from the lip down: each ring shows where it reaches out
    // past all those above it ──
    let deep = 0;
    part: for (const [to, r, band] of OUTSIDE) {
      const lit = metal.bands[band];
      // rings are a pixel or two apart, or its sides would be jagged
      const apart = Math.max(0.15, (1.6 * (far + deep * sin)) / (lens * Math.max(0.2, cos)));
      const rings = Math.max(1, Math.ceil((to - deep) / Math.min(1.5, apart)));
      for (let i = 1; i <= rings; i++) {
        const y = deep + ((to - deep) * i) / rings;
        const next = ringAt(y, r(y));
        const [from, until] = cross(next);
        if (rowOf(next, -1) > h) break part;
        const seam = seams(last, next, lit);
        for (let row = from; row <= until; row++) {
          const x = now.x[row];
          if (x - Math.max(0, reach[row]) < THIN) continue;
          const over = was.x[row] >= 0 && was.x[row] <= x;
          paint(row, over ? was.x[row] : 0, over ? was.c[row] : Math.sign(now.c[row]), x, now.c[row], Math.max(0, reach[row]), x, lit, seam);
          reach[row] = x;
        }
        last = next;
      }
      deep = to;
    }
  }

  // ── the inside, from the lip in: each ring shows inside all those above it,
  // and there's always one more to see through the last ──
  const rings: { deep: number; r: number; lit: Lit }[] = [
    { deep: 0, r: LIP, lit: metal.bands.lipTop },
    { deep: -0.6, r: LIP - 1, lit: metal.bands.lipTop },
    { deep: 0.2, r: MOUTH, lit: metal.bands.lipIn },
  ];
  const wall = (dim: number, more: number, gold = false): Lit => {
    const side = (k: number): Side => ({
      ...WALL_EDGES[k],
      inks: WALL[k].map(([, light]) => (gold && light >= CATCHES ? metal.gold : metal.ladder)[Math.min(LADDER.length - 1, Math.max(0, Math.round(light + more - dim)))]),
    });
    return [side(0), side(1)];
  };
  const drop = FLOOR.deep / LEDGES;
  const narrows = (MOUTH - FLOOR.r) / LEDGES - LEDGE;
  for (let i = 0; i < LEDGES; i++) {
    const foot = MOUTH - i * (LEDGE + narrows) - narrows;
    const deep = drop * (i + 1);
    // the further off, the darker
    const dim = Math.max(-0.4, (far + deep - drop / 2) / 22 - 1.6);
    rings.push({ deep: deep - 0.5, r: foot, lit: wall(dim, 0) }, { deep, r: foot, lit: wall(dim, -1.6) }, { deep, r: foot - LEDGE, lit: wall(dim, 1.7, true) });
  }
  const away = ({ deep, r }: { deep: number; r: number }) => far + deep * sin - r * cos;
  // it starts from the first that's in front of the camera, or just in front of it
  let first = 0;
  while (first < rings.length - 2 && away(rings[first + 1]) < NEAR) first++;
  const [a, b] = [rings[first], rings[first + 1]];
  const t = away(a) < NEAR ? (NEAR - away(a)) / (away(b) - away(a)) : 0;
  last = ringAt(a.deep + (b.deep - a.deep) * t, a.r + (b.r - a.r) * t);
  let [from, until] = cross(last);
  // how far in it's been drawn, on each row
  reach.set(now.x);
  for (const { deep, r, lit } of rings.slice(first + 1)) {
    const next = ringAt(deep, r);
    const seam = seams(last, next, lit);
    cross(next);
    for (let row = from; row <= until; row++) {
      if (reach[row] <= 0) continue;
      const x = now.x[row];
      const stop = x < 0 ? 0 : Math.min(reach[row], x);
      if (stop > 0 && reach[row] - stop < THIN) continue;
      const under = x >= 0 && x <= was.x[row];
      paint(row, under ? x : 0, under ? now.c[row] : Math.sign(was.c[row]), was.x[row], was.c[row], stop, reach[row], lit, seam);
      reach[row] = stop;
    }
    while (from <= until && reach[from] <= 0) from++;
    while (until >= from && reach[until] <= 0) until--;
    last = next;
  }
  // the floor, which the awards are on
  for (let row = from; row <= until; row++) if (reach[row] > 0) run(row, -reach[row], reach[row], metal.floor);
}

/** the handles are tubes, seen as a string of balls: they're filled in first,
 *  and lit after, by how far in from its edges each pixel is, but for what's
 *  behind the rim (which reaches so far out on each row) */
function drawHandles({ w, h, pixels }: Raster, { tilt, far, x: midX, y: midY, lens }: View, rim: Float32Array, [lit, pale, mid, body, dark]: number[]) {
  const [sin, cos] = [Math.sin(tilt), Math.cos(tilt)];
  for (const side of [1, -1]) {
    const balls = HANDLE.flatMap(({ out, deep, thick }) => {
      const off = far + deep * sin;
      return off < NEAR ? [] : [{ x: midX + (side * lens * out) / off, y: midY + (lens * deep * cos) / off, r: (lens * thick) / off }];
    });
    // the part of the window they're in, and a little past its edges
    const left = Math.max(-6, Math.floor(Math.min(...balls.map(({ x, r }) => x - r))) - 1);
    const top = Math.max(-6, Math.floor(Math.min(...balls.map(({ y, r }) => y - r))) - 1);
    const right = Math.min(w + 6, Math.ceil(Math.max(...balls.map(({ x, r }) => x + r))) + 1);
    const bottom = Math.min(h + 6, Math.ceil(Math.max(...balls.map(({ y, r }) => y + r))) + 1);
    const wide = right - left;
    if (wide <= 0 || bottom <= top) continue;
    const filled = new Uint8Array(wide * (bottom - top));
    for (const { x, y, r } of balls) {
      for (let row = Math.max(top, Math.floor(y - r)); row < Math.min(bottom, y + r); row++) {
        const half = Math.sqrt(Math.max(0, r * r - (row + 0.5 - y) ** 2));
        const start = (row - top) * wide - left;
        filled.fill(1, start + Math.min(right, Math.max(left, Math.round(x - half))), start + Math.min(right, Math.max(left, Math.round(x + half))));
      }
    }
    const on = (x: number, y: number) => x >= left && y >= top && x < right && y < bottom && filled[(y - top) * wide + x - left] === 1;
    for (let y = Math.max(0, top); y < Math.min(h, bottom); y++) {
      const from = side > 0 ? Math.floor(midX + rim[y]) - 1 : 0;
      const to = side > 0 ? w : Math.ceil(midX - rim[y]) + 1;
      for (let x = Math.max(0, left, from); x < Math.min(w, right, to); x++) {
        if (!on(x, y)) continue;
        let near = 1;
        while (near < 5 && on(x, y - near) && on(x - near, y) && on(x - Math.ceil(near * 0.7), y - Math.ceil(near * 0.7))) near++;
        let past = 1;
        while (past < 4 && on(x, y + past) && on(x + past, y)) past++;
        pixels[y * w + x] = near === 1 ? lit : past === 1 ? mid : near === 2 ? pale : near < 5 ? mid : past < 4 ? dark : body;
      }
    }
  }
}

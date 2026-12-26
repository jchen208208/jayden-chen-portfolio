import { mulberry32 } from "@/lib/svg";

/**
 * Film burning through in a projector's gate (`burn.ts`): holes open in the
 * middle of it and eat outwards till they're one and it's gone. It runs on
 * `heat`, which only ever goes up with the scroll: each art pixel is worked
 * out once as the heat that burns it away (`heatMap`), and at any moment
 * what it looks like is how far off that it still is (`EDGE`).
 *
 * The holes' outlines are smooth ones (`holeAt`), so what's behind can be
 * cut to them with a clip; the raggedness is in the burning edge drawn over
 * the cut, which is always wide enough to cover it.
 */

/** a hole, in art pixels from the middle of the film: when it opens (heat),
 *  how fast it spreads, and the waves in its outline */
type Hole = { x: number; y: number; opens: number; speed: number; waves: readonly (readonly [many: number, deep: number, turn: number])[] };

const HOLES: readonly Hole[] = [
  { x: 0, y: 0, opens: 0, speed: 1, waves: [[2, 0.1, 0.6], [3, 0.12, 2.1], [5, 0.07, 4.4], [9, 0.035, 1.2]] },
  { x: 58, y: -16, opens: 26, speed: 0.92, waves: [[2, 0.12, 2.6], [3, 0.1, 0.4], [7, 0.06, 3.3]] },
  { x: -72, y: 13, opens: 40, speed: 0.94, waves: [[2, 0.08, 1.1], [4, 0.13, 5.2], [7, 0.05, 0.9]] },
];

const reach = ({ speed, waves }: Hole, angle: number) =>
  speed * (1 + waves.reduce((sum, [many, deep, turn]) => sum + deep * Math.sin(many * angle + turn), 0));

/** what the edge goes through, from the hole outwards: each ink, and how much
 *  heat short of burning away it lasts to */
export const EDGE: readonly (readonly [ink: string, to: number])[] = [
  ["n", 1.6],
  ["v", 3.2],
  ["x", 6],
  ["y", 8.6],
  ["z", 11],
  ["s", 17],
];
/** past that the film's only scorched, less and less */
export const SCORCH = 44;
/** how ragged the edge is, either way */
const RAGGED = 4;

/** how many ways round from a hole its outline's worked out for */
const ROUND = 4096;

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** for each art pixel of a `w` × `h` window with the film's middle at `cx`,
 *  `cy`: the heat it burns away at. A few rows at a time (`Player.ready`) */
export function* heatMap(w: number, h: number, cx: number, cy: number): Generator<void, Float32Array<ArrayBuffer>> {
  const random = mulberry32(41);
  // raggedness: noise on two scales, the coarser one smoothed
  const COARSE = 7;
  const [gw, gh] = [Math.ceil(w / COARSE) + 2, Math.ceil(h / COARSE) + 2];
  const coarse = Float32Array.from({ length: gw * gh }, () => random() * 2 - 1);
  const outlines = HOLES.map((hole) => Float32Array.from({ length: ROUND }, (_, i) => reach(hole, (i / ROUND) * Math.PI * 2)));
  const map = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    if (y % 8 === 0) yield;
    for (let x = 0; x < w; x++) {
      let heat = Infinity;
      for (let i = 0; i < HOLES.length; i++) {
        const dx = x - cx - HOLES[i].x;
        const dy = y - cy - HOLES[i].y;
        const way = Math.round((Math.atan2(dy, dx) * ROUND) / (Math.PI * 2)) & (ROUND - 1);
        heat = Math.min(heat, HOLES[i].opens + Math.sqrt(dx * dx + dy * dy) / outlines[i][way]);
      }
      const [u, v] = [x / COARSE, y / COARSE];
      const [i, j] = [Math.floor(u), Math.floor(v)];
      const [s, t] = [u - i, v - j];
      const at = (a: number, b: number) => coarse[(j + b) * gw + i + a];
      const soft = (at(0, 0) * (1 - s) + at(1, 0) * s) * (1 - t) + (at(0, 1) * (1 - s) + at(1, 1) * s) * t;
      map[y * w + x] = heat + RAGGED * (soft * 0.72 + (random() * 2 - 1) * 0.28);
    }
  }
  return map;
}

/** the art pixels in the order they burn away, so that only the ones alight
 *  have to be looked at. Returns a way to get those that go from one heat to
 *  another, to the nearest degree outside them */
export function inOrder(map: Float32Array) {
  const degree = (heat: number) => Math.max(0, Math.floor(heat) + RAGGED);
  const starts = new Uint32Array(degree(map.reduce((most, heat) => Math.max(most, heat), 0)) + 2);
  for (let i = 0; i < map.length; i++) starts[degree(map[i]) + 1]++;
  for (let d = 1; d < starts.length; d++) starts[d] += starts[d - 1];
  const next = starts.slice();
  const order = new Uint32Array(map.length);
  for (let i = 0; i < map.length; i++) order[next[degree(map[i])]++] = i;
  const start = (d: number) => starts[Math.min(d, starts.length - 1)];
  return (from: number, to: number) => order.subarray(start(degree(from)), start(degree(to) + 1));
}

/** the heat at which there's nothing left */
export const lastHeat = (map: Float32Array) => map.reduce((most, heat) => Math.max(most, heat), 0) + SCORCH;

/** the holes at `heat`, as closed outlines in art pixels from the middle of the
 *  film: just inside the burning edge's outer side, so it covers the cut */
export function holeAt(heat: number): (readonly [number, number])[][] {
  const spread = heat + EDGE[EDGE.length - 1][1] / 2;
  return HOLES.filter((hole) => spread > hole.opens).map((hole) =>
    Array.from({ length: 80 }, (_, i) => {
      const angle = (i / 80) * Math.PI * 2;
      const r = (spread - hole.opens) * reach(hole, angle);
      return [hole.x + Math.cos(angle) * r, hole.y + Math.sin(angle) * r] as const;
    }),
  );
}

/** what a pixel `left` short of burning away looks like: an index into the
 *  inks, or -1 for nothing drawn. Scorching is dithered, thinning outwards */
export function edgeInk(left: number, x: number, y: number): number {
  if (left < 0) return -1;
  for (let i = 0; i < EDGE.length; i++) if (left < EDGE[i][1]) return i;
  if (left > SCORCH) return -1;
  const near = 1 - (left - EDGE[EDGE.length - 1][1]) / (SCORCH - EDGE[EDGE.length - 1][1]);
  return near * near * 0.85 > (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 ? EDGE.length - 1 : -1;
}

/** the sparks off the edge: where each comes from, and when (heat) */
export type Spark = { x: number; y: number; born: number; lives: number; drift: number };

export function sparksOf(map: Float32Array, w: number, h: number, many: number): Spark[] {
  const random = mulberry32(97);
  return Array.from({ length: many }, () => {
    const [x, y] = [Math.floor(random() * w), Math.floor(random() * h)];
    return { x, y, born: map[y * w + x] - 4, lives: 16 + random() * 26, drift: random() * 2 - 1 };
  });
}

/** a spark at `heat`: where it's risen to and its ink, or nothing */
export function sparkAt({ x, y, born, lives, drift }: Spark, heat: number) {
  const age = (heat - born) / lives;
  if (age < 0 || age >= 1) return null;
  return {
    x: Math.round(x + drift * age * 14 + Math.sin(age * 9 + drift * 5) * 2),
    y: Math.round(y - age * (26 + lives)),
    ink: age < 0.2 ? 0 : age < 0.45 ? 1 : age < 0.7 ? 2 : age < 0.88 ? 3 : 4,
  };
}

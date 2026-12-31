import { clamp } from "@/lib/svg";
import { AWAY, EYE } from "./camera";

/**
 * What's round in the desk's room, as if it were turned on a lathe (`solid.ts`): the
 * bin, the plant's pot, the lamp's shade, the speaker. Each band of rows of its picture
 * goes round it, so from in front it's the picture, and as you go round you see over
 * its rim and into it, or up inside it. What's marked on it is stuck to it, and the
 * light stays where it is while you move.
 *
 * Across from its middle, toward you from there, and down, in art pixels.
 */

/** some rows of it that are the same: how big round they are, how far their middle is
 *  from its own, and the colours across them, each from and to */
export type Band = { y0: number; y1: number; r: number; off: number; across: { from: number; to: number; ink: number }[] };
/** what's marked on it: `at` and `to` are how far round it is, in the picture, and
 *  `is` and `till` are, really. `rib`: a groove, a shade lighter than what it's in */
export type Mark = { y0: number; y1: number; at: number; to: number; is: number; till: number; ink: number | null };
/** an open end: seen from over it, or from under. Its rim, the wall inside (its edge,
 *  and the rest) and how far down that there's something, and what */
export type Mouth = { from: "over" | "under"; rim: number; edge: number; wall: number; deep: number; floor: number };
export type Lathe = {
  bands: Band[];
  marks: Mark[];
  mouth: Mouth | null;
  /** its shading goes round it as you do. If not, it's as its picture's columns are */
  sun: boolean;
  /** its edges, left and right, once it's round */
  sides: readonly [number, number];
  /** its steps are its own, and stay */
  steps: boolean;
  /** a shade lighter */
  lighter: ReadonlyMap<number, number>;
};

/** `lift`: how much nearer than what it's on, so that it's seen */
export type Put = (across: number, near: number, y: number, colour: { u: number; v: number }, lift?: number) => void;

const Q = Math.PI / 2;
/** it's flat for this much of the way round at a time */
const STEP = Math.PI / 18;
/** how much further over it you are than you'd be, so that you see it's round */
const OVER = 1.3;
/** how far down a row of it goes for coming that much nearer */
export const dips = (y: number, near: number) => ((y - EYE) * near * OVER) / AWAY;
/** how far round the light still gets, at the back of it on the lit side */
const DARK = (-146 * Math.PI) / 180;
/** how thick the rim of an open end is */
const RIM = 1.5;

const round = (a: number) => ((((a + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
const angleOf = (x: number, r: number) => Math.asin(clamp(x / r, -1, 1));

/** a step in how big round it is that's only there for being drawn in pixels: once
 *  it's round, it slopes */
const STEPS = 1.1;
/** how much of its depth it has by when its edges are those of something round */
export const ROUND = 0.35;

/** how big round each band is at its top and its foot, `thick` of the way to having
 *  no steps */
function slopes({ bands, steps }: Lathe, thick: number) {
  const edge = (i: number, by: number) => {
    const [one, other] = [bands[i], bands[i + by]];
    return !steps && other && Math.abs(other.r - one.r) <= STEPS ? one.r + ((other.r - one.r) / 2) * thick : one.r;
  };
  return bands.map((_, i) => [edge(i, -1), edge(i, 1)] as const);
}

/** the colours round a band, each from how far round it starts, all the way round */
function roundOf({ r, across }: Band) {
  // (without its rims, which are its edges, wherever those are)
  const inside = across.filter(({ from, to }, i) => across.length < 3 || !(to - from <= 1.01 && (i === 0 || i === across.length - 1)));
  return inside.map(({ from, ink }, i) => ({ at: i ? angleOf(from, r) : DARK, ink }));
}
const inkAt = (colours: ReturnType<typeof roundOf>, a: number) => {
  const at = round(a);
  return (colours.findLast((c) => c.at <= at) ?? colours[colours.length - 1]).ink;
};

/** puts all of it down as it's seen from `angle` round it. `thick`: how much of its
 *  depth it has. `picture`: where a column and row of its picture is on the sheet */
export function turn(lathe: Lathe, angle: number, thick: number, flat: (ink: number) => { u: number; v: number }, picture: (x: number, y: number) => { u: number; v: number }, put: Put) {
  const { bands, marks, mouth, sun, lighter, sides } = lathe;
  /** `u`: how far across its picture that is, if it's not as far across it */
  type Point = readonly [x: number, near: number, y: number, u?: number];
  const quad = (a: Point, b: Point, c: Point, d: Point, colour: { u: number; v: number } | null, lift = 0) => {
    const point = (at: Point) => put(at[0], at[1], at[2], colour ?? picture(at[3] ?? at[0], at[2]), lift);
    point(a);
    point(b);
    point(c);
    point(a);
    point(c);
    point(d);
  };
  const sloping = slopes(lathe, thick);
  /** how far across and how near something is on it, that far round, as shares of how
   *  big round it is: along the flat of it */
  const facet = (a: number) => {
    const k = clamp(Math.floor((a + Q) / STEP + 1e-6), 0, 17);
    const [left, right] = [k * STEP - Q, (k + 1) * STEP - Q];
    const t = (Math.sin(a) - Math.sin(left)) / (Math.sin(right) - Math.sin(left));
    return [Math.sin(a), Math.cos(left) * (1 - t) + Math.cos(right) * t] as const;
  };
  type Ends = readonly [top: number, foot: number];
  /** some of a band, from `from` to `to` round it at its top and at its foot, a flat bit
   *  at a time */
  const wall = (i: number, from: Ends, to: Ends, y0: number, y1: number, colour: { u: number; v: number } | null, lift = 0) => {
    const { r, off, y0: top, y1: foot, across: inks } = bands[i];
    // (its rims aren't part of what's inside them, however it slopes)
    const [first, last] = [inks[0], inks[inks.length - 1]].map(({ from, to }) => (inks.length > 2 && to - from <= 1.01 ? 1 : 0));
    const u = (a: readonly [number, number]) => off + clamp(r * a[0], first - r, r - last);
    const [r0, r1] = [y0, y1].map((y) => sloping[i][0] + ((sloping[i][1] - sloping[i][0]) * (y - top)) / (foot - top));
    const across: Ends[] = [from];
    const [least, most] = [Math.max(...from) + 1e-5, Math.min(...to) - 1e-5];
    for (let k = 1; k < 18; k++) {
      const a = k * STEP - Q;
      if (a > least && a < most) across.push([a, a]);
    }
    across.push(to);
    let [a, b] = [facet(from[0]), facet(from[1])];
    for (let n = 1; n < across.length; n++) {
      const c = facet(across[n][0]);
      const d = across[n][1] === across[n][0] ? c : facet(across[n][1]);
      quad([off + r0 * a[0], r0 * a[1], y0, u(a)], [off + r0 * c[0], r0 * c[1], y0, u(c)], [off + r1 * d[0], r1 * d[1], y1, u(d)], [off + r1 * b[0], r1 * b[1], y1, u(b)], colour, lift);
      [a, b] = [c, d];
    }
  };
  const same = (a: number): Ends => [a, a];
  const [start, end]: [Ends, Ends] = [same(-Q), same(Q)];

  // what's seen through its open end, before what's in front of that
  if (mouth && thick) {
    const over = mouth.from === "over";
    const { r, off, ...end } = over ? bands[0] : bands[bands.length - 1];
    const y = over ? end.y0 : end.y1;
    const [way, inner] = [over ? 1 : -1, r - RIM];
    const ring = Array.from({ length: 37 }, (_, k) => [Math.sin(k * STEP), Math.cos(k * STEP)] as const);
    ring.slice(1).forEach(([sin, cos], k) => {
      const [was, near] = ring[k];
      quad([off + was * r, near * r, y], [off + sin * r, cos * r, y], [off + sin * inner, cos * inner, y], [off + was * inner, near * inner, y], flat(mouth.rim));
      if (near + cos < 0) {
        quad([off + was * inner, near * inner, y], [off + sin * inner, cos * inner, y], [off + sin * inner, cos * inner, y + way], [off + was * inner, near * inner, y + way], flat(mouth.edge));
        quad([off + was * inner, near * inner, y + way], [off + sin * inner, cos * inner, y + way], [off + sin * inner, cos * inner, y + way * mouth.deep], [off + was * inner, near * inner, y + way * mouth.deep], flat(mouth.wall));
      }
      const foot = y + way * mouth.deep;
      quad([off, 0, foot], [off + was * inner, near * inner, foot], [off + sin * inner, cos * inner, foot], [off, 0, foot], flat(mouth.floor));
    });
  }

  bands.forEach((band, i) => {
    const { r, y0, y1, across } = band;
    const at = (x: number) => same(angleOf(x, r));
    if (!sun && across.length < 3) return wall(i, start, end, y0, y1, null);
    if (across.length < 3) return across.forEach(({ from, to, ink }) => wall(i, at(from), at(to), y0, y1, flat(ink)));
    const [left, right] = [across[0], across[across.length - 1]];
    // (its rims are a pixel wide all the way down it)
    const rim = (way: 1 | -1): Ends => [angleOf(way * (sloping[i][0] - 1), sloping[i][0]), angleOf(way * (sloping[i][1] - 1), sloping[i][1])];
    const [l, w] = [left.to - left.from <= 1.01 ? rim(-1) : start, right.to - right.from <= 1.01 ? rim(1) : end];
    if (l !== start) wall(i, start, l, y0, y1, flat(thick > ROUND ? sides[0] : left.ink));
    if (w !== end) wall(i, w, end, y0, y1, flat(thick > ROUND ? sides[1] : right.ink));
    if (!sun) return wall(i, l, w, y0, y1, null);
    // from where each colour starts, as you see it, to where the next does
    const colours = roundOf(band);
    const [least, most] = [Math.max(...l), Math.min(...w)];
    const starts = colours.map((c) => ({ at: round(c.at + angle), ink: c.ink })).filter((c) => c.at > least && c.at < most).sort((a, b) => a.at - b.at);
    starts.unshift({ at: least, ink: inkAt(colours, least - angle) });
    starts.forEach((c, n) => wall(i, n ? same(c.at) : l, n < starts.length - 1 ? same(starts[n + 1].at) : w, y0, y1, flat(c.ink)));
  });

  let n = 0;
  for (const mark of marks) {
    while (mark.y0 < bands[n].y0 || mark.y0 >= bands[n].y1) n = (n + 1) % bands.length;
    const band = bands[n];
    const [a, b] = [mark.at + (mark.is - mark.at) * thick, mark.to + (mark.till - mark.to) * thick];
    const middle = round((a + b) / 2 + angle);
    // (a rib's not over its edge, which has a rim to it)
    const most = mark.ink === null ? angleOf(band.r - 1, band.r) : Q;
    const [from, to] = [Math.max(-most, middle - (b - a) / 2), Math.min(most, middle + (b - a) / 2)];
    if (from >= to) continue;
    let ink = mark.ink;
    if (ink === null) {
      const under = inkAt(roundOf(band), (a + b) / 2);
      ink = lighter.get(under) ?? under;
    }
    wall(n, same(from), same(to), mark.y0, mark.y1, flat(ink), 0.05);
  }
}

/** a ball, as it is from anywhere: how far across it goes at each of a few rows */
export function ball(r: number, y: number, row: (l: number, r: number, y0: number, y1: number) => void) {
  const many = 24;
  for (let k = 0; k < many; k++) {
    const [a, b] = [k, k + 1].map((n) => (n / many) * Math.PI);
    const half = r * Math.sin((a + b) / 2);
    row(-half, half, y - r * Math.cos(a), y - r * Math.cos(b));
  }
}

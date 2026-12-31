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
 *  from its own, and the colours across them, each from and to: without its outline, if
 *  its shading goes round it, as that's wherever its edges are (`gl.ts`) */
export type Band = { y0: number; y1: number; r: number; off: number; across: { from: number; to: number; ink: number }[] };
/** what's marked on it: `at` and `to` are how far round it is, in the picture, and
 *  `is` and `till` are, really. No `ink`: a groove, a shade lighter than what it's in */
export type Mark = { y0: number; y1: number; at: number; to: number; is: number; till: number; ink: number | null };
/** an open end: seen from over it, or from under. Its rim, the wall inside, how
 *  far down that there's something, and what */
export type Mouth = { from: "over" | "under"; rim: number; wall: number; deep: number; floor: number };
export type Lathe = {
  bands: Band[];
  marks: Mark[];
  mouth: Mouth | null;
  /** its shading goes round it as you do. If not, it's as its picture's columns are */
  sun: boolean;
  /** a shade lighter */
  lighter: ReadonlyMap<number, number>;
};

/** `lift`: how much nearer than what it's on, so that it's seen */
export type Put = (across: number, near: number, y: number, colour: { u: number; v: number }, lift?: number) => void;

const Q = Math.PI / 2;
/** it's flat for this much of the way round at a time */
const STEP = Math.PI / 18;
/** how much further over it you are than you'd be, so that you see it's round */
const OVER = 1.8;
/** how far down a row of it goes for coming that much nearer */
export const dips = (y: number, near: number) => ((y - EYE) * near * OVER) / AWAY;
/** how far round the light still gets, at the back of it on the lit side */
const DARK = (-146 * Math.PI) / 180;
/** how thick the rim of an open end is */
const RIM = 1.5;

const round = (a: number) => ((((a + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
const angleOf = (x: number, r: number) => Math.asin(clamp(x / r, -1, 1));

/** the colours round a band, each from how far round it starts, all the way round */
const roundOf = ({ r, across }: Band) => across.map(({ from, ink }, i) => ({ at: i ? angleOf(from, r) : DARK, ink }));
const inkAt = (colours: ReturnType<typeof roundOf>, a: number) => {
  const at = round(a);
  return (colours.findLast((c) => c.at <= at) ?? colours[colours.length - 1]).ink;
};

/** puts all of it down as it's seen from `angle` round it. `thick`: how much of its
 *  depth it has. `picture`: where a column and row of its picture is on the sheet */
export function turn({ bands, marks, mouth, sun, lighter }: Lathe, angle: number, thick: number, flat: (ink: number) => { u: number; v: number }, picture: (x: number, y: number) => { u: number; v: number }, put: Put) {
  type Point = readonly [x: number, near: number, y: number];
  const quad = (a: Point, b: Point, c: Point, d: Point, colour: { u: number; v: number } | null, lift = 0) => {
    const point = ([x, near, y]: Point) => put(x, near, y, colour ?? picture(x, y), lift);
    point(a);
    point(b);
    point(c);
    point(a);
    point(c);
    point(d);
  };
  /** some of a band, from `from` to `to` round it, a flat bit at a time */
  const wall = ({ r, off }: Band, from: number, to: number, y0: number, y1: number, colour: { u: number; v: number } | null, lift = 0) => {
    let [x, near] = [r * Math.sin(from), r * Math.cos(from)];
    for (let k = Math.floor((from + Q) / STEP + 1e-6) + 1; from < to; k++) {
      from = Math.min(to, k * STEP - Q);
      const [nextX, nextNear] = [r * Math.sin(from), r * Math.cos(from)];
      quad([off + x, near, y0], [off + nextX, nextNear, y0], [off + nextX, nextNear, y1], [off + x, near, y1], colour, lift);
      [x, near] = [nextX, nextNear];
    }
  };

  // what's seen through its open end, before what's in front of that
  if (mouth && thick) {
    const over = mouth.from === "over";
    const { r, off, ...end } = over ? bands[0] : bands[bands.length - 1];
    const y = over ? end.y0 : end.y1;
    const [foot, inner] = [y + (over ? 1 : -1) * mouth.deep, r - RIM];
    const ring = Array.from({ length: 37 }, (_, k) => [Math.sin(k * STEP), Math.cos(k * STEP)] as const);
    ring.slice(1).forEach(([sin, cos], k) => {
      const [was, near] = ring[k];
      const behind = near + cos < 0;
      // (at the back it's all edge, and that's its outline)
      quad([off + was * r, near * r, y], [off + sin * r, cos * r, y], [off + sin * inner, cos * inner, y], [off + was * inner, near * inner, y], flat(behind ? mouth.wall : mouth.rim));
      if (behind) quad([off + was * inner, near * inner, y], [off + sin * inner, cos * inner, y], [off + sin * inner, cos * inner, foot], [off + was * inner, near * inner, foot], flat(mouth.wall));
      quad([off, 0, foot], [off + was * inner, near * inner, foot], [off + sin * inner, cos * inner, foot], [off, 0, foot], flat(mouth.floor));
    });
  }

  for (const band of bands) {
    const { y0, y1 } = band;
    if (!sun || !thick) {
      wall(band, -Q, Q, y0, y1, null);
      continue;
    }
    // from where each colour starts, as you see it, to where the next does
    const colours = roundOf(band);
    const starts = colours.map((c) => ({ at: round(c.at + angle), ink: c.ink })).filter((c) => c.at > -Q && c.at < Q).sort((a, b) => a.at - b.at);
    starts.unshift({ at: -Q, ink: inkAt(colours, -Q - angle) });
    starts.forEach((c, n) => wall(band, c.at, starts[n + 1]?.at ?? Q, y0, y1, flat(c.ink)));
  }

  let n = 0;
  for (const mark of marks) {
    while (mark.y0 < bands[n].y0 || mark.y0 >= bands[n].y1) n = (n + 1) % bands.length;
    const band = bands[n];
    const [a, b] = [mark.at + (mark.is - mark.at) * thick, mark.to + (mark.till - mark.to) * thick];
    const middle = round((a + b) / 2 + angle);
    // (a groove's not over its edge, which has a rim to it)
    const most = mark.ink === null ? angleOf(band.r - 1, band.r) : Q;
    const [from, to] = [Math.max(-most, middle - (b - a) / 2), Math.min(most, middle + (b - a) / 2)];
    if (from >= to) continue;
    let ink = mark.ink;
    if (ink === null) {
      const under = inkAt(roundOf(band), (a + b) / 2);
      ink = lighter.get(under) ?? under;
    }
    wall(band, from, to, mark.y0, mark.y1, flat(ink), 0.05);
  }
}

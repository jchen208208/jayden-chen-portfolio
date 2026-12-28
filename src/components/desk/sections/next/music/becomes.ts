import { easeInOut, share } from "../../passage/stage";
import type { Join } from "../chain/links";
import { PX } from "../easel";
import { crateIn } from "./crateArt";
import { ONTO } from "./disc";
import { BECOMES, players } from "./music";
import { tapeIn } from "./tapeArt";
import { reelAt } from "./winding";

/**
 * The places become the music: the route on the map runs on past the last of them
 * as one line, off across the paper, and is wound up. On a reel it's the cassette's
 * tape, and round a record it's its groove.
 */

type Pt = readonly [x: number, y: number];
/** what it's wound up on, px: it comes onto it where `ONTO` is, and goes round as a clock does */
type Spool = { x: number; y: number; r: number };

/** when the map's gone from under it */
const GONE = [0.1, 0.4] as const;
/** and its other end's taken in, as it goes round */
const TAKEN = [0.36, BECOMES.wind[1]] as const;
/** px from one point of it to the next, near enough */
const STEP = 7;

/** a curve from `a` to `b`, towards `p` and then from `q` (without the first of it) */
function curve(a: Pt, p: Pt, q: Pt, b: Pt): Pt[] {
  const many = Math.max(6, Math.ceil((Math.hypot(p[0] - a[0], p[1] - a[1]) + Math.hypot(q[0] - p[0], q[1] - p[1]) + Math.hypot(b[0] - q[0], b[1] - q[1])) / STEP));
  return Array.from({ length: many }, (_, n): Pt => {
    const t = (n + 1) / many;
    const u = 1 - t;
    const on = (k: 0 | 1) => u ** 3 * a[k] + 3 * u * u * t * p[k] + 3 * u * t * t * q[k] + t ** 3 * b[k];
    return [on(0), on(1)];
  });
}

/** a line that can be drawn from anywhere along it to anywhere else */
function lineOf(points: readonly Pt[]) {
  const at = [0];
  for (let n = 1; n < points.length; n++) at.push(at[n - 1] + Math.hypot(points[n][0] - points[n - 1][0], points[n][1] - points[n - 1][1]));
  const spot = (long: number, n: number): Pt => {
    const t = (long - at[n - 1]) / (at[n] - at[n - 1] || 1);
    return [points[n - 1][0] + (points[n][0] - points[n - 1][0]) * t, points[n - 1][1] + (points[n][1] - points[n - 1][1]) * t];
  };
  return {
    long: at[at.length - 1],
    drawn(from: number, to: number) {
      if (to - from < 0.5) return "";
      const first = Math.max(1, at.findIndex((long) => long > from));
      const past = at.findIndex((long) => long >= to);
      const last = past < 0 ? points.length - 1 : Math.max(1, past);
      return [spot(from, first), ...points.slice(first, last), spot(Math.min(to, at[last]), last)].map(([x, y], n) => `${n ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join("");
    },
  };
}

/** the route as it is on the map, in the layer's px, and how thick its line is */
function routeOf(layer: HTMLElement, map: HTMLElement) {
  const stage = layer.getBoundingClientRect();
  const hops = [...map.querySelectorAll<SVGPathElement>("path.map-hop")];
  const board = hops[0]?.ownerSVGElement;
  if (!board) return { points: [[0, stage.height / 2]] as Pt[], thick: 4 };
  const { left, top, width } = board.getBoundingClientRect();
  const scale = width / board.viewBox.baseVal.width;
  const points = hops.flatMap((hop, n): Pt[] => {
    const long = hop.getTotalLength();
    const many = Math.max(4, Math.ceil((long * scale) / STEP));
    return Array.from({ length: many + 1 }, (_, i) => hop.getPointAtLength((long * i) / many))
      .slice(n ? 1 : 0)
      .map(({ x, y }): Pt => [left - stage.left + x * scale, top - stage.top + y * scale]);
  });
  return { points, thick: parseFloat(getComputedStyle(hops[0]).strokeWidth) * scale };
}

/** on from the last place, once round itself on its way, to the spool. Where it
 *  comes onto that depends on how big it's got, so the last bit of it's apart */
function runOf(route: readonly Pt[], { x, y, r }: Spool, w: number) {
  const from = route[route.length - 1];
  const before = route[Math.max(0, route.length - 5)];
  const long = Math.hypot(from[0] - before[0], from[1] - before[1]) || 1;
  const way: Pt = [(from[0] - before[0]) / long, (from[1] - before[1]) / long];
  // (in a phone's window that's nearly over it, and it goes out to the side first)
  const wide = Math.max(x - r - from[0], w * 0.5);
  const size = Math.min(92, wide * 0.14);
  // the loop, by its foot, where it's come to and gone on from: written, like an e
  const foot: Pt = [from[0] + wide * 0.38, Math.max(from[1] + size * 0.9, y + size)];
  const on: Pt = [foot[0] + size * 1.1, foot[1]];
  const loop = Array.from({ length: 48 }, (_, n): Pt => {
    const t = (n + 1) / 48;
    const up = size * (1 - Math.cos(t * Math.PI * 2));
    return [foot[0] + (on[0] - foot[0]) * t + size * 0.92 * Math.sin(t * Math.PI * 2) + up * 0.16, foot[1] - up];
  });
  const reach = Math.max(60, wide * 0.16);
  return {
    points: [...curve(from, [from[0] + way[0] * reach * 0.8, from[1] + way[1] * reach * 0.8], [foot[0] - reach, foot[1]], foot), ...loop],
    /** and from there onto the spool */
    onto({ x, y, r }: Spool) {
      const [c, s] = [Math.cos(ONTO * Math.PI * 2), Math.sin(ONTO * Math.PI * 2)];
      const end: Pt = [x + c * r, y + s * r];
      const back = Math.min(320, Math.max(40, Math.abs(on[1] - end[1]) * 0.7));
      return curve(on, [on[0] + Math.max(reach * 1.6, Math.abs(on[1] - end[1]) * 0.35, (end[0] - on[0]) * 0.65), on[1]], [end[0] + s * back, end[1] - c * back], end);
    },
  };
}

const svg = <K extends "svg" | "path">(name: K) => document.createElementNS("http://www.w3.org/2000/svg", name) as SVGElementTagNameMap[K];

export const becomes: Join = {
  screens: 1.8,
  begin({ layer, from, to, music }) {
    const sheet = svg("svg");
    const line = svg("path");
    sheet.classList.add("ink", "route-on");
    sheet.append(line);
    layer.append(sheet);
    const player = () => players.get(to);
    player()?.arrive("becomes");
    let [w, h] = [1, 1];
    let route: ReturnType<typeof routeOf> | null = null;

    const spool = (q: number): Spool => {
      const [across, down] = [Math.ceil(w / PX), Math.ceil(h / PX)];
      if (music === "crate") {
        const { record } = crateIn(across, down);
        return { x: record.x * PX, y: record.y * PX, r: record.r * PX - 2 };
      }
      const tape = tapeIn(across, down);
      return { x: tape.hubs[0] * PX, y: tape.hubY * PX, r: reelAt(tape, share(q, ...BECOMES.wind)) * PX - 2 };
    };
    return {
      size(nw, nh) {
        [w, h] = [nw, nh];
        route = null;
      },
      play(q) {
        player()?.arrive("becomes");
        from.style.opacity = q > 0 && q < 1 ? (1 - easeInOut(share(q, ...GONE))).toFixed(3) : "";
        if (q <= 0 || q >= TAKEN[1]) return line.setAttribute("d", "");
        route ??= routeOf(layer, from);
        const run = runOf(route.points, spool(0), w);
        const known = lineOf(route.points).long;
        const whole = lineOf([...route.points, ...run.points, ...run.onto(spool(q))]);
        const head = known + easeInOut(share(q, ...BECOMES.run)) * (whole.long - known);
        const t = share(q, ...TAKEN);
        line.style.strokeWidth = `${route.thick}px`;
        line.setAttribute("d", whole.drawn(whole.long * t * t * (3 - 2 * t), head));
      },
      remove() {
        from.style.opacity = "";
        sheet.remove();
      },
    };
  },
};

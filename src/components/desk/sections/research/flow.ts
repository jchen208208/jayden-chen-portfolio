import type { FlowEdge, FlowRoute, Pipeline } from "@/lib/research";

/** the board every version of the diagram is drawn on */
export const BOARD = { w: 1200, h: 520 } as const;

export type Pt = [number, number];

/** a wire's corners cut at 45°, `cut` units back from each corner (less on a
 *  short leg), the way a trace is routed on a board */
export function chamfer(pts: Pt[], cut = 8): Pt[] {
  if (pts.length < 3) return pts;
  const out: Pt[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i - 1];
    const [x, y] = pts[i];
    const [nx, ny] = pts[i + 1];
    const back = Math.hypot(x - px, y - py);
    const fwd = Math.hypot(nx - x, ny - y);
    const c = Math.min(cut, back / 2, fwd / 2);
    out.push([x + ((px - x) / back) * c, y + ((py - y) / back) * c]);
    out.push([x + ((nx - x) / fwd) * c, y + ((ny - y) / fwd) * c]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

export function toPath(pts: Pt[]) {
  return pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
}

export function lengthOf(pts: Pt[]) {
  let n = 0;
  for (let i = 1; i < pts.length; i++) n += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return n;
}

/** the point `d` units along a wire (clamped to its ends) */
export function pointAt(pts: Pt[], d: number): Pt {
  let left = Math.max(0, d);
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const seg = Math.hypot(bx - ax, by - ay);
    if (left <= seg) {
      const t = seg ? left / seg : 0;
      return [ax + (bx - ax) * t, ay + (by - ay) * t];
    }
    left -= seg;
  }
  return pts[pts.length - 1];
}

/** where a wire's label goes: beside the middle of its longest leg */
export function labelAt(pts: Pt[]): { x: number; y: number; anchor: "start" | "middle" } {
  let best = 1;
  let bestLen = -1;
  for (let i = 1; i < pts.length; i++) {
    const len = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (len > bestLen) {
      bestLen = len;
      best = i;
    }
  }
  const [ax, ay] = pts[best - 1];
  const [bx, by] = pts[best];
  const vertical = Math.abs(bx - ax) < Math.abs(by - ay);
  return vertical
    ? { x: ax + 8, y: (ay + by) / 2 + 4, anchor: "start" }
    : { x: (ax + bx) / 2, y: ay - 8, anchor: "middle" };
}

/** each wire's chamfered corner points, by id */
export function wires(pipeline: Pipeline) {
  return new Map<string, Pt[]>(pipeline.edges.map((e: FlowEdge) => [e.id, chamfer(e.pts as Pt[])]));
}

/** how many claims each wire carries: every route that runs along it */
export function edgeCounts(pipeline: Pipeline) {
  const counts = new Map<string, number>();
  for (const r of pipeline.routes) {
    for (const id of new Set(r.stages.flat())) counts.set(id, (counts.get(id) ?? 0) + r.claims);
  }
  return counts;
}

/** the wires on a route, all of them, and which of its steps comes first on
 *  each (for staggering a draw-in) */
export function routeEdges(route: FlowRoute) {
  const step = new Map<string, number>();
  route.stages.forEach((stage, i) => stage.forEach((id) => step.has(id) || step.set(id, i)));
  return step;
}

/** the colour a route ends in: the theme's light on the device, white in the cloud */
export function routeColour(to: FlowRoute["to"]) {
  return to === "local" ? "var(--glow)" : "#f4f6f8";
}

/** "1,700" */
export function thousands(n: number) {
  return n.toLocaleString("en-US");
}

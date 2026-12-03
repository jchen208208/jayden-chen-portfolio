"use client";

import { useEffect, useMemo, useRef, type CSSProperties } from "react";
import type { FlowRoute } from "@/lib/research";
import { BOARD, routeColour, thousands } from "./flow";
import type { VariantProps } from "./RouteMap";

/**
 * Version C, the claims themselves: all 1,700 held-out claims as one stream
 * that splits where the pipeline splits them, each route a lane as wide as
 * its share. The lanes are stacked so they come apart cleanly: at the
 * arithmetic trigger, at the routing rule (disagree / agree), and at the two
 * rechecks, ending in the cloud or on the device. Particles, one for every
 * ten claims, run along their own lane in the colour of where they end up,
 * so the stream starts mixed and sorts itself out.
 */

/** the columns: all claims · the trigger's split · the routing rule's split · where they end */
const COL = [150, 440, 730, 1010] as const;
const BAR = 12;
/** board units per claim */
const K = 0.22;
/** one particle for every this many claims */
const PER_PARTICLE = 10;
/** seconds for a particle to cross the board */
const CROSS_S = 9;
const P = 5;

/** the order the routes stack in, top to bottom, so no two cross before they must */
const STACK = ["arithmetic", "disagree-cloud", "disagree-local", "agree-cloud", "agree-local"];

type Station = { x0: number; x1: number; top: number; bot: number };
type Lane = { route: FlowRoute; stations: Station[] };

/** stack `ids` (in STACK order) from `top`, each as tall as its claims */
function stackFrom(top: number, ids: string[], routes: Map<string, FlowRoute>) {
  const at = new Map<string, [number, number]>();
  let y = top;
  for (const id of STACK.filter((s) => ids.includes(s))) {
    const h = routes.get(id)!.claims * K;
    at.set(id, [y, y + h]);
    y += h;
  }
  return at;
}

/** each route's lane: where it sits in every column it passes through */
function layout(routes: FlowRoute[]) {
  const byId = new Map(routes.map((r) => [r.id, r]));
  const all = STACK.filter((id) => byId.has(id));
  const local = all.filter((id) => byId.get(id)!.to === "local");
  const cloud = all.filter((id) => byId.get(id)!.to === "cloud");
  const totalH = routes.reduce((n, r) => n + r.claims, 0) * K;

  const col0 = stackFrom(BOARD.h / 2 - totalH / 2, all, byId);
  const col1a = stackFrom(34, ["arithmetic"], byId);
  const col1b = stackFrom(170, all.filter((id) => id !== "arithmetic"), byId);
  const col2a = stackFrom(150, ["disagree-cloud", "disagree-local"], byId);
  const col2b = stackFrom(296, ["agree-cloud", "agree-local"], byId);
  const col3a = stackFrom(40, cloud, byId);
  const col3b = stackFrom(262, local, byId);

  const station = (x: number, span?: [number, number]): Station | null =>
    span ? { x0: x, x1: x + BAR, top: span[0], bot: span[1] } : null;

  const lanes: Lane[] = all.map((id) => ({
    route: byId.get(id)!,
    stations: [
      station(COL[0], col0.get(id)),
      station(COL[1], col1a.get(id) ?? col1b.get(id)),
      station(COL[2], col2a.get(id) ?? col2b.get(id)),
      station(COL[3], col3a.get(id) ?? col3b.get(id)),
    ].filter((s): s is Station => s !== null),
  }));

  const bars = [
    { x: COL[0], span: [col0.get(all[0])![0], col0.get(all[all.length - 1])![1]], label: "" },
    { x: COL[1], span: [col1a.get("arithmetic")![0], col1a.get("arithmetic")![1]], label: `arithmetic ${thousands(byId.get("arithmetic")!.claims)}` },
    ...spanOf(col1b, `both local models ${thousands(sum(byId, [...col1b.keys()]))}`, COL[1]),
    ...spanOf(col2a, `disagree ${thousands(sum(byId, [...col2a.keys()]))}`, COL[2]),
    ...spanOf(col2b, `agree ${thousands(sum(byId, [...col2b.keys()]))}`, COL[2]),
    ...spanOf(col3a, "", COL[3]),
    ...spanOf(col3b, "", COL[3]),
  ];
  const ends = {
    cloud: { span: outer(col3a), claims: sum(byId, cloud) },
    local: { span: outer(col3b), claims: sum(byId, local) },
  };
  return { lanes, bars, ends, all: outer(col0) };
}

function outer(m: Map<string, [number, number]>): [number, number] {
  const v = [...m.values()];
  return [v[0][0], v[v.length - 1][1]];
}
function sum(byId: Map<string, FlowRoute>, ids: string[]) {
  return ids.reduce((n, id) => n + byId.get(id)!.claims, 0);
}
function spanOf(m: Map<string, [number, number]>, label: string, x: number) {
  return [{ x, span: outer(m), label }];
}

const smooth = (t: number) => t * t * (3 - 2 * t);

/** a lane's top or bottom edge at `x` */
function edgeAt(st: Station[], x: number, side: "top" | "bot") {
  if (x <= st[0].x1) return st[0][side];
  for (let i = 0; i < st.length - 1; i++) {
    const a = st[i];
    const b = st[i + 1];
    if (x <= b.x0) return a[side] + (b[side] - a[side]) * smooth((x - a.x1) / (b.x0 - a.x1));
    if (x <= b.x1) return b[side];
  }
  return st[st.length - 1][side];
}

/** a lane as a filled shape: its top edge out, its bottom edge back */
function lanePath(st: Station[]) {
  const x0 = st[0].x0;
  const x1 = st[st.length - 1].x1;
  const n = 90;
  const xs = Array.from({ length: n + 1 }, (_, i) => x0 + ((x1 - x0) * i) / n);
  const top = xs.map((x) => `${x.toFixed(1)} ${edgeAt(st, x, "top").toFixed(1)}`);
  const bot = xs.reverse().map((x) => `${x.toFixed(1)} ${edgeAt(st, x, "bot").toFixed(1)}`);
  return `M${top.join("L")}L${bot.join("L")}Z`;
}

/** a small seeded random, so the particles sit the same on every render */
function seeded(n: number) {
  let s = n * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export function ClaimFlow({ pipeline, active, running, onPick }: VariantProps) {
  const route = pipeline.routes.find((r) => r.id === active) ?? pipeline.routes[0];
  const { lanes, bars, ends, all } = useMemo(() => layout(pipeline.routes), [pipeline.routes]);

  const particles = useMemo(() => {
    const rnd = seeded(7);
    return lanes.flatMap((lane) =>
      Array.from({ length: Math.round(lane.route.claims / PER_PARTICLE) }, () => ({
        lane,
        across: 0.12 + rnd() * 0.76,
        phase: rnd(),
        speed: 0.85 + rnd() * 0.3,
      })),
    );
  }, [lanes]);
  const els = useRef<(SVGRectElement | null)[]>([]);

  useEffect(() => {
    const x0 = COL[0];
    const x1 = COL[3] + BAR;
    const place = (t: number) => {
      particles.forEach((p, i) => {
        const el = els.current[i];
        if (!el) return;
        const f = (t / CROSS_S) * p.speed + p.phase;
        const u = f - Math.floor(f);
        const x = x0 + (x1 - x0) * u;
        const st = p.lane.stations;
        const y = edgeAt(st, x, "top") + (edgeAt(st, x, "bot") - edgeAt(st, x, "top")) * p.across;
        el.setAttribute("x", (x - P / 2).toFixed(1));
        el.setAttribute("y", (y - P / 2).toFixed(1));
        el.style.setProperty("--fade", String(Math.min(1, u * 25, (1 - u) * 25)));
      });
    };
    if (!running) {
      place(0);
      return;
    }
    let raf = 0;
    let start: number | null = null;
    const frame = (ts: number) => {
      if (start === null) start = ts;
      place((ts - start) / 1000);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [running, particles]);

  const pctOf = (n: number) => ((n / pipeline.total) * 100).toFixed(1);

  return (
    <div className="rs-board rs-flow" style={{ aspectRatio: `${BOARD.w} / ${BOARD.h}` }}>
      <svg viewBox={`0 0 ${BOARD.w} ${BOARD.h}`} className="absolute inset-0 h-full w-full" aria-hidden>
        {lanes.map((l) => (
          <path
            key={l.route.id}
            d={lanePath(l.stations)}
            className={`rs-lane ${l.route.id === route.id ? "is-on" : ""}`}
            style={{ "--route": routeColour(l.route.to) } as CSSProperties}
            onClick={() => onPick(l.route.id)}
          />
        ))}

        {particles.map((p, i) => (
          <rect
            key={i}
            ref={(el) => {
              els.current[i] = el;
            }}
            width={P}
            height={P}
            className={`rs-particle ${p.lane.route.id === route.id ? "is-on" : ""}`}
            style={{ fill: routeColour(p.lane.route.to) }}
          />
        ))}

        {bars.map((b, i) => (
          <g key={i}>
            <rect x={b.x} y={b.span[0]} width={BAR} height={b.span[1] - b.span[0]} className="rs-bar" />
            {b.label && (
              <text x={b.x - 2} y={b.span[0] - 9} className="rs-flow-label">
                {b.label}
              </text>
            )}
          </g>
        ))}

        <text x={COL[0] - 16} y={(all[0] + all[1]) / 2 - 4} textAnchor="end" className="rs-flow-big">
          {thousands(pipeline.total)}
        </text>
        <text x={COL[0] - 16} y={(all[0] + all[1]) / 2 + 18} textAnchor="end" className="rs-flow-label">
          held-out claims
        </text>

        {(["cloud", "local"] as const).map((where) => {
          const e = ends[where];
          const mid = (e.span[0] + e.span[1]) / 2;
          return (
            <g key={where} style={{ "--route": routeColour(where) } as CSSProperties}>
              <text x={COL[3] + BAR + 16} y={mid - 6} className="rs-flow-end">
                {where === "cloud" ? "to the cloud" : "on the device"}
              </text>
              <text x={COL[3] + BAR + 16} y={mid + 22} className="rs-flow-big rs-flow-tint">
                {thousands(e.claims)} · {pctOf(e.claims)}%
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

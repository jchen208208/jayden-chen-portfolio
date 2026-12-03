"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useInView } from "@/hooks/useInView";
import type { FlowNode, FlowRoute } from "@/lib/research";
import { BOARD, lengthOf, pointAt, routeColour, routeEdges, toPath, wires, type Pt } from "./flow";
import type { VariantProps } from "./RouteMap";

/** how fast a signal runs, in board units a second */
const SPEED = 300;
/** one signal for every this many claims on a route (at least one) */
const CLAIMS_PER_PULSE = 110;
const PULSE = 8;
const PAD_R = 6.5;
const HOLE_R = 2.4;
/** each step of the draw-in starts this long after the one before */
const STEP_MS = 150;

/** a step's designator, as a board would print it: J for the connectors
 *  (what goes in and comes out), U for the chips */
function designators(nodes: FlowNode[]) {
  let u = 0;
  let j = 0;
  return new Map(nodes.map((n) => [n.id, n.where === "io" ? `J${++j}` : `U${++u}`]));
}

/** one signal's whole run along a route: the wires it takes in order (the
 *  `k`th signal takes the `k`th of two wires run side by side), joined end to
 *  end, so it crosses each chip under its body */
function runFor(route: FlowRoute, k: number, wireMap: Map<string, Pt[]>): Pt[] {
  const out: Pt[] = [];
  for (const stage of route.stages) out.push(...wireMap.get(stage[k % stage.length])!);
  return out;
}

/**
 * Version B, a circuit board: the pipeline routed as copper, in the grammar
 * of the Projects title (`PcbTitle`): traces with their corners cut at 45°, a
 * through-hole pad at each end, each step a chip in a white silkscreen
 * outline with its designator. The traces route themselves in once when the
 * board comes into view; then signals run along every route, more on the
 * busier ones, in the colour of where they end up. The lit route's copper
 * turns that colour too.
 */
export function CircuitBoard({ pipeline, active, running, onPick }: VariantProps) {
  const route = pipeline.routes.find((r) => r.id === active) ?? pipeline.routes[0];
  const wireMap = useMemo(() => wires(pipeline), [pipeline]);
  const lit = useMemo(() => routeEdges(route), [route]);
  const refs = useMemo(() => designators(pipeline.nodes), [pipeline.nodes]);
  const [boardRef, seen] = useInView<HTMLDivElement>();
  const [drawn, setDrawn] = useState(false);

  // the order each trace routes in: the earliest step any route takes it at
  const order = useMemo(() => {
    const first = new Map<string, number>();
    for (const r of pipeline.routes) {
      r.stages.forEach((stage, i) => stage.forEach((id) => first.set(id, Math.min(first.get(id) ?? i, i))));
    }
    return first;
  }, [pipeline.routes]);
  const lastStep = Math.max(...order.values());

  useEffect(() => {
    if (!seen) return;
    const t = window.setTimeout(() => setDrawn(true), (lastStep + 4) * STEP_MS);
    return () => window.clearTimeout(t);
  }, [seen, lastStep]);

  // the signals: a few per route, spaced evenly along it
  const pulses = useMemo(
    () =>
      pipeline.routes.flatMap((r) => {
        const n = Math.max(1, Math.round(r.claims / CLAIMS_PER_PULSE));
        return Array.from({ length: n }, (_, k) => {
          const pts = runFor(r, k, wireMap);
          return { route: r, pts, len: lengthOf(pts), phase: k / n };
        });
      }),
    [pipeline.routes, wireMap],
  );
  const pulseEls = useRef<(SVGRectElement | null)[]>([]);

  useEffect(() => {
    if (!running || !drawn) return;
    let raf = 0;
    let start: number | null = null;
    const frame = (ts: number) => {
      if (start === null) start = ts;
      const t = (ts - start) / 1000;
      pulses.forEach((p, i) => {
        const el = pulseEls.current[i];
        if (!el) return;
        const dur = p.len / SPEED;
        const f = (t / dur + p.phase) % 1;
        const [x, y] = pointAt(p.pts, f * p.len);
        el.setAttribute("x", (x - PULSE / 2).toFixed(1));
        el.setAttribute("y", (y - PULSE / 2).toFixed(1));
        // fade in and out at the two ends of the run
        el.style.setProperty("--fade", String(Math.min(1, f * 12, (1 - f) * 12)));
      });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [running, drawn, pulses]);

  return (
    <div
      ref={boardRef}
      className={`rs-board rs-pcb ${seen ? "is-seen" : ""}`}
      style={{ aspectRatio: `${BOARD.w} / ${BOARD.h}`, "--route": routeColour(route.to) } as CSSProperties}
    >
      <svg viewBox={`0 0 ${BOARD.w} ${BOARD.h}`} className="absolute inset-0 h-full w-full" aria-hidden>
        {/* copper */}
        {pipeline.edges.map((e) => (
          <path
            key={e.id}
            d={toPath(wireMap.get(e.id)!)}
            pathLength={1}
            className={`rs-trace ${lit.has(e.id) ? "is-on" : ""}`}
            style={{ animationDelay: `${(order.get(e.id) ?? 0) * STEP_MS}ms` }}
            onClick={() => {
              const r = pipeline.routes.find((x) => x.id !== route.id && x.stages.flat().includes(e.id));
              if (r) onPick(r.id);
            }}
          />
        ))}

        {/* signals, under the chips so they pass beneath them */}
        {drawn &&
          pulses.map((p, i) => (
            <rect
              key={`${p.route.id}-${i}`}
              ref={(el) => {
                pulseEls.current[i] = el;
              }}
              width={PULSE}
              height={PULSE}
              x={-20}
              y={-20}
              className={`rs-pulse ${p.route.id === route.id ? "is-on" : ""}`}
              style={{ fill: routeColour(p.route.to) }}
            />
          ))}

        {/* pads at the ends of every trace */}
        {pipeline.edges.flatMap((e) => {
          const pts = wireMap.get(e.id)!;
          return [pts[0], pts[pts.length - 1]].map(([x, y], i) => (
            <g
              key={`${e.id}-${i}`}
              className="rs-pad"
              style={{ animationDelay: `${((order.get(e.id) ?? 0) + 1) * STEP_MS}ms` }}
            >
              <circle cx={x} cy={y} r={PAD_R} />
              <circle cx={x} cy={y} r={HOLE_R} className="rs-hole" />
            </g>
          ));
        })}

        {/* chips and connectors */}
        {pipeline.nodes.map((n) => {
          const x0 = n.x - n.w / 2;
          const y0 = n.y - n.h / 2;
          const pins = n.where === "io" ? 2 : 3;
          return (
            <g key={n.id} className="rs-chip">
              <rect x={x0} y={y0} width={n.w} height={n.h} className="rs-chip-body" />
              {Array.from({ length: pins }, (_, i) => {
                const py = y0 + ((i + 1) * n.h) / (pins + 1) - 2.5;
                return (
                  <g key={i} className="rs-chip-pin">
                    <rect x={x0 - 7} y={py} width={7} height={5} />
                    <rect x={x0 + n.w} y={py} width={7} height={5} />
                  </g>
                );
              })}
              <rect x={x0 - 4} y={y0 - 4} width={n.w + 8} height={n.h + 8} className="rs-silk" />
              <circle cx={x0 + 5} cy={y0 + 5} r={1.8} className="rs-silk-dot" />
              <text x={x0 - 4} y={y0 - 9} className="rs-refdes">
                {refs.get(n.id)}
              </text>
              <text x={n.x} y={n.sub ? n.y - 2 : n.y + 6} textAnchor="middle" className="rs-chip-label">
                {n.label}
              </text>
              {n.sub && (
                <text x={n.x} y={n.y + 15} textAnchor="middle" className="rs-chip-sub">
                  {n.sub}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

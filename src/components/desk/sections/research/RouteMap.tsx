"use client";

import { useEffect, useMemo, useRef, type CSSProperties } from "react";
import type { FlowNodeId, Pipeline } from "@/lib/research";
import { BOARD, labelAt, lengthOf, pointAt, routeColour, routeEdges, thousands, toPath, wires } from "./flow";

export type VariantProps = {
  pipeline: Pipeline;
  /** the route that's lit */
  active: string;
  /** on screen, and motion allowed */
  running: boolean;
  onPick: (id: string) => void;
};

/** how fast the token runs, in board units a second */
const SPEED = 560;
/** the token waits at the verdict this long before it runs again */
const HOLD_MS = 900;
const TOKEN = 11;

/** a share of the board, for placing a step over the drawing */
const pct = (v: number, of: number) => `${(v / of) * 100}%`;

/**
 * Version A, a route map: the pipeline as a clean schematic after the
 * paper's own figure, every wire a hairline, its corners cut at 45°. The lit
 * route draws itself in its colour (the theme's light if it ends on the
 * device, white if in the cloud) and a token runs along it, splitting across
 * the two local models and meeting again at the routing rule. Its count sits
 * in the board's empty corner.
 */
export function RouteMap({ pipeline, active, running, onPick }: VariantProps) {
  const route = pipeline.routes.find((r) => r.id === active) ?? pipeline.routes[0];
  const wireMap = useMemo(() => wires(pipeline), [pipeline]);
  const steps = useMemo(() => routeEdges(route), [route]);
  const colour = routeColour(route.to);
  const tokens = useRef<(SVGRectElement | null)[]>([]);

  // the steps the route passes through, and its inputs
  const lit = useMemo(() => {
    const on = new Set<FlowNodeId>(["claim", "filing"]);
    for (const e of pipeline.edges) {
      if (steps.has(e.id)) {
        on.add(e.from);
        on.add(e.to);
      }
    }
    return on;
  }, [pipeline.edges, steps]);

  useEffect(() => {
    const els = tokens.current;
    const hide = () => els.forEach((el) => el?.style.setProperty("opacity", "0"));
    if (!running) {
      hide();
      return;
    }
    const stages = route.stages.map((stage) => stage.map((id) => wireMap.get(id)!));
    const lens = stages.map((stage) => stage.map(lengthOf));
    const durs = lens.map((l) => (Math.max(...l) / SPEED) * 1000);
    const total = durs.reduce((a, b) => a + b, 0) + HOLD_MS;
    let raf = 0;
    let start: number | null = null;

    const frame = (ts: number) => {
      if (start === null) start = ts;
      let t = (ts - start) % total;
      let s = 0;
      while (s < stages.length && t > durs[s]) {
        t -= durs[s];
        s++;
      }
      els.forEach((el, k) => {
        if (!el) return;
        const pts = stages[s]?.[k];
        if (!pts) {
          el.style.opacity = "0";
          return;
        }
        const [x, y] = pointAt(pts, (t / durs[s]) * lens[s][k]);
        el.setAttribute("x", (x - TOKEN / 2).toFixed(1));
        el.setAttribute("y", (y - TOKEN / 2).toFixed(1));
        el.style.opacity = "1";
      });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      hide();
    };
  }, [route, running, wireMap]);

  return (
    <div className="rs-board rs-map" style={{ aspectRatio: `${BOARD.w} / ${BOARD.h}`, "--route": colour } as CSSProperties}>
      <svg viewBox={`0 0 ${BOARD.w} ${BOARD.h}`} className="absolute inset-0 h-full w-full" aria-hidden>
        {pipeline.edges.map((e) => (
          <path key={e.id} d={toPath(wireMap.get(e.id)!)} className="rs-wire" />
        ))}

        {/* the lit route, drawn in step by step; keyed so a new route draws afresh */}
        <g key={route.id}>
          {pipeline.edges
            .filter((e) => steps.has(e.id) || e.from === "claim")
            .map((e) => (
              <path
                key={e.id}
                d={toPath(wireMap.get(e.id)!)}
                pathLength={1}
                className="rs-route-wire"
                style={{ animationDelay: `${(steps.get(e.id) ?? 0) * 120}ms` }}
              />
            ))}
        </g>

        {pipeline.edges
          .filter((e) => e.label)
          .map((e) => {
            const at = e.at ? { x: e.at[0], y: e.at[1], anchor: e.anchor ?? "start" } : labelAt(wireMap.get(e.id)!);
            return (
              <text
                key={e.id}
                x={at.x}
                y={at.y}
                textAnchor={at.anchor}
                className={`rs-wire-label ${steps.has(e.id) ? "is-on" : ""}`}
              >
                {e.label}
              </text>
            );
          })}

        {[0, 1].map((k) => (
          <rect
            key={k}
            ref={(el) => {
              tokens.current[k] = el;
            }}
            width={TOKEN}
            height={TOKEN}
            className="rs-token"
            style={{ opacity: 0 }}
          />
        ))}
      </svg>

      {pipeline.nodes.map((n) => (
        <button
          key={n.id}
          type="button"
          tabIndex={-1}
          aria-hidden
          className={`rs-node rs-node-${n.where} ${lit.has(n.id) ? "is-on" : ""}`}
          style={{
            left: pct(n.x - n.w / 2, BOARD.w),
            top: pct(n.y - n.h / 2, BOARD.h),
            width: pct(n.w, BOARD.w),
            height: pct(n.h, BOARD.h),
          }}
          onClick={() => {
            // a step picks the first route through it after the lit one
            const order = pipeline.routes;
            const i = order.findIndex((r) => r.id === route.id);
            for (let j = 1; j <= order.length; j++) {
              const r = order[(i + j) % order.length];
              if (r.stages.flat().some((id) => pipeline.edges.find((e) => e.id === id && (e.from === n.id || e.to === n.id)))) {
                onPick(r.id);
                return;
              }
            }
          }}
        >
          <span className="rs-node-label font-screen">{n.label}</span>
          {n.sub && <span className="rs-node-sub">{n.sub}</span>}
        </button>
      ))}

      <div className="rs-readout" aria-live="polite">
        <span className="rs-readout-count font-screen">{thousands(route.claims)}</span>
        <span className="text-xs uppercase tracking-wide text-white/55">
          claims · {((route.claims / pipeline.total) * 100).toFixed(1)}% · {route.to === "local" ? "on the device" : "to the cloud"}
        </span>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useInView } from "@/hooks/useInView";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import type { Pipeline } from "@/lib/research";
import { CircuitBoard } from "./CircuitBoard";
import { ClaimFlow } from "./ClaimFlow";
import { thousands } from "./flow";
import { RouteMap, type VariantProps } from "./RouteMap";

/** the lit route moves on to the next this often, until a visitor picks one */
const TOUR_MS = 6500;

// TEMPORARY: the versions being tried, chosen from a dev-only switch. After
// the pick, delete the others and the switch.
const VERSIONS: { id: string; name: string; View: (p: VariantProps) => ReactNode }[] = [
  { id: "A", name: "Route map", View: RouteMap },
  { id: "B", name: "Circuit board", View: CircuitBoard },
  { id: "C", name: "Claim flow", View: ClaimFlow },
];
const SHOW_SWITCH = process.env.NODE_ENV !== "production";

/**
 * "How it works": the pipeline drawn across more of the page than the
 * column, with the five ways a claim can go through it listed underneath.
 * One route is lit at a time; while the section is on screen the light tours
 * the routes, until a visitor picks one, by its row or on the drawing.
 */
export function PipelineSection({ pipeline }: { pipeline: Pipeline }) {
  const [version, setVersion] = useState(VERSIONS[0].id);
  const [active, setActive] = useState(pipeline.routes[0].id);
  const [picked, setPicked] = useState(false);
  const [ref, onScreen] = useInView<HTMLElement>({ once: false, rootMargin: "0px" });
  const reduced = usePrefersReducedMotion();
  const running = onScreen && !reduced;

  useEffect(() => {
    if (!running || picked) return;
    const t = window.setInterval(() => {
      setActive((id) => {
        const i = pipeline.routes.findIndex((r) => r.id === id);
        return pipeline.routes[(i + 1) % pipeline.routes.length].id;
      });
    }, TOUR_MS);
    return () => window.clearInterval(t);
  }, [running, picked, pipeline.routes]);

  const pick = (id: string) => {
    setActive(id);
    setPicked(true);
  };
  const route = pipeline.routes.find((r) => r.id === active)!;
  const { View } = VERSIONS.find((v) => v.id === version)!;

  return (
    <section ref={ref} className="rs-wide flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-2">
          <h2 className="rs-label">How it works</h2>
          <p className="max-w-2xl text-base leading-relaxed text-white/75">
            Retrieval and two small models run on the device. A router sends a claim to the cloud only
            when it involves arithmetic or a recheck can&rsquo;t confirm the local answer.
          </p>
        </div>
        {SHOW_SWITCH && (
          <div className="tl-dev" role="group" aria-label="Diagram version (dev only)">
            <span>dev · version</span>
            {VERSIONS.map((v) => (
              <button key={v.id} type="button" aria-pressed={version === v.id} onClick={() => setVersion(v.id)}>
                {v.id} · {v.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* the drawing, the routes and the lit one's story, as one instrument */}
      <div className="rs-stage flex flex-col gap-5">
        <View pipeline={pipeline} active={active} running={running} onPick={pick} />

        <div className="rs-routes" role="tablist" aria-label="Routes through the pipeline">
          {pipeline.routes.map((r) => (
            <button
              key={r.id}
              type="button"
              role="tab"
              aria-selected={r.id === active}
              className={`rs-route rs-route-${r.to} ${r.id === active ? "is-on" : ""}`}
              onClick={() => pick(r.id)}
            >
              <span className="flex items-baseline justify-between gap-2">
                <span className="rs-route-count font-screen">{thousands(r.claims)}</span>
                <span className="rs-route-to">{r.to === "local" ? "on device" : "cloud"}</span>
              </span>
              <span className="rs-route-bar" aria-hidden>
                <span style={{ width: `${(r.claims / pipeline.total) * 100}%` }} />
              </span>
              <span className="rs-route-title">{r.title}</span>
            </button>
          ))}
        </div>

        <div key={route.id} className="rs-route-detail" role="tabpanel" aria-live="polite">
          <p className="text-sm leading-relaxed text-white/80">{route.note}</p>
          {route.stat && <p className="rs-route-stat font-screen">{route.stat}</p>}
        </div>
      </div>

      <p className="text-xs leading-relaxed text-white/45">{pipeline.caption}</p>
    </section>
  );
}

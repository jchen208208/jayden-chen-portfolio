"use client";

import { useState } from "react";
import type { ResultRow } from "@/lib/research";

const W = 560;
const H = 360;
const M = { l: 52, r: 24, t: 30, b: 56 };
/** the accuracy range shown, in %: every system lands inside it */
const Y_MIN = 55;
const Y_MAX = 80;
const Y_TICKS = [55, 60, 65, 70, 75, 80];
const X_TICKS = [0, 25, 50, 75, 100];

const x = (v: number) => M.l + (v / 100) * (W - M.l - M.r);
const y = (v: number) => H - M.b - ((v - Y_MIN) / (Y_MAX - Y_MIN)) * (H - M.t - M.b);

/** where each system's name sits beside its point, so none of them collide */
const LABELS: Record<string, { dx: number; dy: number; anchor: "start" | "end" }> = {
  "3B alone": { dx: 13, dy: 4, anchor: "start" },
  "7B alone": { dx: 13, dy: 4, anchor: "start" },
  "Gate only": { dx: 12, dy: 20, anchor: "start" },
  "Full system": { dx: -14, dy: -12, anchor: "end" },
  "Cloud only": { dx: -12, dy: 22, anchor: "end" },
};

/**
 * Every system on two axes: how often it is right, and how much of the
 * benchmark it sends to the cloud. The full system is the one point in the
 * theme's light; it sits just under the cloud on less than half its calls.
 * Each point names itself, and hovering or focusing one gives its figures.
 */
export function ResultsChart({ rows }: { rows: ResultRow[] }) {
  const [hover, setHover] = useState<string | null>(null);
  const shown = rows.find((r) => r.system === hover);

  return (
    <figure className="rs-chart">
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-labelledby="rs-chart-title">
          <title id="rs-chart-title">
            Accuracy against the share of claims sent to the cloud, for each system
          </title>
          {Y_TICKS.map((t) => (
            <g key={t}>
              <line x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} className="rs-grid" />
              <text x={M.l - 10} y={y(t) + 4} textAnchor="end" className="rs-tick">
                {t}
              </text>
            </g>
          ))}
          {X_TICKS.map((t) => (
            <text key={t} x={x(t)} y={H - M.b + 20} textAnchor="middle" className="rs-tick">
              {t}%
            </text>
          ))}
          <line x1={M.l} x2={W - M.r} y1={H - M.b} y2={H - M.b} className="rs-axis" />
          <text x={M.l - 10} y={M.t - 14} className="rs-axis-title">
            accuracy, %
          </text>
          <text x={(M.l + W - M.r) / 2} y={H - 10} textAnchor="middle" className="rs-axis-title">
            claims sent to the cloud
          </text>

          {rows.map((r) => {
            const l = LABELS[r.system] ?? { dx: 12, dy: 4, anchor: "start" as const };
            const cx = x(r.toCloud);
            const cy = y(r.all);
            return (
              <g
                key={r.system}
                className={`rs-point ${r.ours ? "is-ours" : ""}`}
                tabIndex={0}
                role="button"
                aria-label={`${r.system}: ${r.all}% accurate, ${r.toCloud}% sent to the cloud`}
                onMouseEnter={() => setHover(r.system)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(r.system)}
                onBlur={() => setHover(null)}
              >
                <circle cx={cx} cy={cy} r={18} className="rs-hit" />
                {r.ours && <circle cx={cx} cy={cy} r={15} className="rs-halo" />}
                <circle cx={cx} cy={cy} r={r.ours ? 7 : 5} className="rs-dot" />
                <text x={cx + l.dx} y={cy + l.dy} textAnchor={l.anchor} className="rs-point-label">
                  {r.ours ? `${r.system} (ours)` : r.system}
                </text>
              </g>
            );
          })}
        </svg>

        {shown && (
          <div
            className="rs-tip"
            style={{ left: `${(x(shown.toCloud) / W) * 100}%`, top: `${(y(shown.all) / H) * 100}%` }}
          >
            <p className="font-screen text-lg leading-none text-white">{shown.system}</p>
            <p>accuracy {shown.all.toFixed(1)}%</p>
            <p>to the cloud {shown.toCloud}%</p>
            {shown.p && <p>p = {shown.p} against cloud only</p>}
          </div>
        )}
      </div>
    </figure>
  );
}

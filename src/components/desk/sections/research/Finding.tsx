"use client";

import { useInView } from "@/hooks/useInView";
import type { ResearchPaper } from "@/lib/research";

/** the bars run to this many points */
const SCALE = 10;

/**
 * The paper's sharpest finding, with the gap it's about drawn: how far the
 * device's answers fall behind the cloud's on the fact-lookup claims kept
 * local, with the gate alone and then with the agreement recheck. The bars
 * grow in when the panel comes into view.
 */
export function Finding({ finding }: { finding: ResearchPaper["finding"] }) {
  const [ref, inView] = useInView<HTMLElement>();
  const rows = [
    { label: "gate only", ...finding.before, note: "significant", ours: false },
    { label: "with the agreement recheck", ...finding.after, note: "not significant", ours: true },
  ];

  return (
    <section ref={ref} className={`rs-panel rs-finding ${inView ? "is-in" : ""}`}>
      <h3 className="font-title text-xl uppercase leading-tight tracking-wide text-white">{finding.title}</h3>
      <p className="text-sm leading-relaxed text-white/75">{finding.text}</p>
      <p className="rs-label">IE claims kept on the device, points below the cloud</p>
      <div className="flex flex-col gap-3">
        {rows.map((r) => (
          <div key={r.label} className={`rs-gap ${r.ours ? "is-ours" : ""}`}>
            <span className="rs-gap-value font-screen">{r.gap.toFixed(1)}</span>
            <span className="rs-gap-track" aria-hidden>
              <span style={{ width: `${(r.gap / SCALE) * 100}%` }} />
            </span>
            <span className="text-xs leading-snug text-white/60">
              {r.label} · p = {r.p}, {r.note}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

/** what didn't work, the limits, and what's next, side by side */
export function Lessons({ lessons }: { lessons: ResearchPaper["lessons"] }) {
  return (
    <section className="rs-wide rs-lessons">
      {lessons.map((l) => (
        <div key={l.title} className="flex flex-col gap-3">
          <h3 className="rs-label">{l.title}</h3>
          <ul className="flex flex-col gap-2 text-sm leading-relaxed text-white/75">
            {l.items.map((item) => (
              <li key={item} className="flex gap-2">
                <span aria-hidden className="text-white/35">
                  —
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

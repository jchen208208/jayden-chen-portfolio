"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useInView } from "@/hooks/useInView";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import type { ResearchPaper } from "@/lib/research";

/** each character types in this fast… */
const CHAR_MS = 14;
/** …and each line waits this long after the one before */
const LINE_GAP_MS = 140;

type Milestone = NonNullable<ResearchPaper["milestones"]>[number];

/** today, as YYYY-MM-DD, in the browser; the server has none, so the
 *  server and the first render agree */
const noChanges = () => () => {};
const todayInBrowser = () => new Date().toISOString().slice(0, 10);
const noToday = () => null;

/** a milestone as one fixed-width line of the run log */
function lineOf(m: Milestone, i: number, n: number) {
  const step = `[${i + 1}/${n}]`;
  return { step, date: m.date.padEnd(10, " "), what: m.what };
}

/**
 * The work as a run log, in the same shape as the run on the role's own
 * picture (`[1661/1700] … status=ok`): one line a milestone, typed in, one
 * after another, when the log first comes into view. The last line is still
 * to come until its date has passed.
 */
export function RunLog({ milestones }: { milestones: Milestone[] }) {
  const [ref, inView] = useInView<HTMLElement>();
  const reduced = usePrefersReducedMotion();
  const lines = useMemo(() => milestones.map((m, i) => lineOf(m, i, milestones.length)), [milestones]);
  const lengths = useMemo(() => lines.map((l) => `${l.step} ${l.date} ${l.what}`.length), [lines]);
  const total = lengths.reduce((a, b) => a + b, 0);
  // where each line starts, counted in characters typed
  const starts = useMemo(() => lengths.map((_, i) => lengths.slice(0, i).reduce((a, b) => a + b, 0)), [lengths]);
  const [typing, setTyping] = useState(0);
  const typed = reduced ? total : typing;
  const today = useSyncExternalStore(noChanges, todayInBrowser, noToday);

  useEffect(() => {
    if (!inView || reduced) return;
    let raf = 0;
    let start: number | null = null;
    const frame = (ts: number) => {
      if (start === null) start = ts;
      const t = ts - start;
      // characters typed by now, with a pause between lines
      let budget = t;
      let n = 0;
      for (const len of lengths) {
        const lineMs = len * CHAR_MS;
        if (budget >= lineMs + LINE_GAP_MS) {
          n += len;
          budget -= lineMs + LINE_GAP_MS;
        } else {
          n += Math.min(len, Math.floor(budget / CHAR_MS));
          break;
        }
      }
      setTyping(n);
      if (n < total) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [inView, reduced, lengths, total]);

  return (
    <section ref={ref} className="flex flex-col gap-3">
      <h2 className="rs-label">How it got here</h2>
      <div className="rs-log" role="list">
        <p className="rs-log-bar" aria-hidden>
          ~/claim-verification · run.log
        </p>
        {lines.map((l, i) => {
          const full = `${l.step} ${l.date} ${l.what}`;
          const shown = Math.max(0, Math.min(full.length, typed - starts[i]));
          const done = shown === full.length;
          const m = milestones[i];
          const upcoming = m.result === "upcoming" && (today === null || today < m.date);
          return (
            <p key={l.step} role="listitem" className="rs-log-line" aria-label={`${m.date}: ${m.what}`}>
              <span aria-hidden>
                <span className="text-white/35">{full.slice(0, Math.min(shown, l.step.length))}</span>
                <span className="rs-log-date">{full.slice(l.step.length, Math.min(shown, l.step.length + 1 + l.date.length))}</span>
                <span className="text-white/85">{full.slice(l.step.length + 1 + l.date.length, shown)}</span>
                {done && (
                  <span className={`rs-log-status ${upcoming ? "is-upcoming" : ""}`}>
                    {" "}
                    status={upcoming ? "upcoming" : "ok"}
                  </span>
                )}
                {!done && shown > 0 && <span className="rs-log-caret" />}
              </span>
            </p>
          );
        })}
      </div>
    </section>
  );
}

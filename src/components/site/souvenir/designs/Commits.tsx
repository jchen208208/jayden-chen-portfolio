"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { MESSAGE_MAX, NAME_MAX, type Souvenir } from "@/lib/souvenirs/types";
import { Send } from "../Card";
import Frame, { type DesignSpec, type ShowProps } from "../Frame";
import Spots, { PX, STAGE } from "../Spots";
import { dayOf } from "../when";

/** the graph: a column a week, as GitHub's is. A square and its gap, px */
const WEEKS = 27;
const PITCH = 15;
const CELL = 12;
/** the months, over it */
const TOP = 17;
const LEFT = Math.round((STAGE.w * PX - (WEEKS * PITCH - (PITCH - CELL))) / 2);
/** how many a day it takes to reach each shade */
const LEVELS = [1, 2, 3, 5];
/** the most of a day's shown when it's pointed at */
const LISTED = 3;
/** how long (ms) a new one takes to spread, and to type out */
const DONE = 1100;

const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const keyOf = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const MONTH = new Intl.DateTimeFormat(undefined, { month: "short" });

type Day = { key: string; date: Date; week: number; row: number; left: Souvenir[] };

/** half a year of days up to today, and what was left on each */
function lay(items: Souvenir[], today: Date) {
  const byDay = new Map<string, Souvenir[]>();
  for (const s of items) {
    const key = keyOf(new Date(s.at));
    byDay.set(key, [...(byDay.get(key) ?? []), s]);
  }
  const days: Day[] = [];
  const months: { week: number; name: string }[] = [];
  for (let i = 0; i <= (WEEKS - 1) * 7 + today.getDay(); i++) {
    // by the calendar, not by adding hours: some days have 23 or 25
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay() - (WEEKS - 1) * 7 + i);
    const [week, row] = [Math.floor(i / 7), i % 7];
    if (date.getDate() === 1 && week < WEEKS - 1) months.push({ week: row ? week + 1 : week, name: MONTH.format(date) });
    days.push({ key: keyOf(date), date, week, row, left: byDay.get(keyOf(date)) ?? [] });
  }
  return { days, months };
}

/** as short as git's own */
const hashOf = (s: Souvenir) => {
  let h = 2166136261;
  for (const c of s.id + s.at) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0).toString(16).padStart(8, "0").slice(0, 7);
};

/**
 * A contribution graph like the one on GitHub, but what fills it is the
 * visitors: a message is a commit, and lights up the day it was left. Under
 * it, the last one, as `git log` would have it.
 */
function Show({ items, fresh, played, reduced }: ShowProps) {
  const [today] = useState(() => midnight(new Date()));
  const { days, months } = useMemo(() => lay(items, today), [items, today]);
  const done = useRef(played);
  useEffect(() => {
    done.current = played;
  });
  useEffect(() => {
    if (!fresh) return;
    const end = window.setTimeout(() => done.current(), reduced ? 0 : DONE);
    return () => window.clearTimeout(end);
  }, [fresh, reduced]);

  const now = days[days.length - 1];
  const last = items[0];
  return (
    <>
      <svg aria-hidden className="sv-graph" width={STAGE.w * PX} height={TOP + 7 * PITCH} data-fresh={fresh ? "" : undefined}>
        {months.map((m) => (
          <text key={m.name} x={LEFT + m.week * PITCH} y={11}>
            {m.name}
          </text>
        ))}
        {days.map((d) => {
          const away = Math.max(Math.abs(d.week - now.week), Math.abs(d.row - now.row));
          return (
            <rect
              key={d.key}
              x={LEFT + d.week * PITCH}
              y={TOP + d.row * PITCH}
              width={CELL}
              height={CELL}
              rx={2}
              data-level={LEVELS.filter((n) => d.left.length >= n).length}
              data-today={d === now || undefined}
              data-near={(away < 9 && away) || undefined}
              style={{ "--d": away } as CSSProperties}
            />
          );
        })}
      </svg>
      <p aria-hidden className="sv-log" key={last?.id} data-fresh={fresh ? "" : undefined}>
        {last ? (
          <>
            <i>{hashOf(last)}</i> <b>{last.name}</b> {last.message}
          </>
        ) : (
          "No commits yet"
        )}
      </p>
      <Spots
        spots={days
          .filter((d) => d.left.length)
          .map((d) => ({
            id: d.key,
            x: (LEFT + d.week * PITCH) / PX,
            y: (TOP + d.row * PITCH) / PX,
            w: CELL / PX,
            h: CELL / PX,
            label: (
              <>
                <time>
                  {dayOf(d.date)} · {d.left.length} {d.left.length === 1 ? "commit" : "commits"}
                </time>
                {d.left.slice(0, LISTED).map((s) => (
                  <span key={s.id} className="sv-said">
                    <b>{s.name}</b> {s.message}
                  </span>
                ))}
                {d.left.length > LISTED && <time>and {d.left.length - LISTED} more</time>}
              </>
            ),
          }))}
      />
    </>
  );
}

function Form({ busy }: { busy: boolean }) {
  return (
    <div className="sv-git">
      <label>
        <span>$ git commit -m</span>
        <input name="message" aria-label="Message" placeholder="your message" maxLength={MESSAGE_MAX} autoComplete="off" data-first="" />
      </label>
      <label>
        <span>&nbsp;&nbsp;--author</span>
        <input name="name" aria-label="Your name" placeholder="your name" maxLength={NAME_MAX} autoComplete="given-name" />
      </label>
      <Send busy={busy}>Commit</Send>
    </div>
  );
}

const SPEC: DesignSpec = { kind: "commit", leave: "Commit a message", per: Infinity, Show, Form };
export default function Commits() {
  return <Frame {...SPEC} />;
}

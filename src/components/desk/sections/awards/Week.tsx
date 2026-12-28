import { useMemo, type CSSProperties } from "react";
import { SCHEDULE } from "@/lib/site";
import { Drawn, px } from "./Drawn";
import { block, hourOf, layOut, ruling, whenOf } from "./schedule";

/**
 * My week (`schedule.ts`), on a whiteboard. Every block says what it is; hovering one goes over it
 * again in a brighter pen, and says when it is at the top.
 */

export function Week({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const { wide, across, days, hours, slots } = useMemo(() => layOut(SCHEDULE, w, h), [w, h]);
  const lines = useMemo(() => ruling(w, h), [w, h]);
  const blocks = useMemo(
    () => slots.map(({ slot, w: bw, h: bh }) => [false, true].map((lit) => block(bw, bh, !!slot.tennis, lit))),
    [slots],
  );
  return (
    <div className="week" data-pen="marker" style={{ left: px(x), top: px(y), width: px(w), height: px(h) }}>
      <h4 className="week-title">My week</h4>
      <Drawn art={lines} className="scene-thing" style={{ left: 0, top: 0 }} />
      {days.map((day) => (
        <span key={day.name} aria-hidden className="week-day" style={{ left: px(day.x), width: px(wide) }}>
          {day.name}
        </span>
      ))}
      {hours.map(({ hour, y: at }) => (
        <span key={hour} aria-hidden className="week-hour" style={{ top: px(at) }}>
          {hourOf(hour)}
        </span>
      ))}
      <ul>
        {slots.map(({ slot, x: bx, y: by, w: bw, h: bh }, i) => (
          <li
            key={i}
            className="week-slot"
            data-tennis={slot.tennis || undefined}
            style={{ left: px(bx), top: px(by), width: px(bw), height: px(bh), "--back-x": px(-bx), "--back-y": px(-by), "--full": px(across) } as CSSProperties}
          >
            <Drawn art={blocks[i][0]} className="scene-thing" />
            <Drawn art={blocks[i][1]} className="scene-thing week-over" />
            <span className="week-what">{slot.what}</span>
            <span className="week-when">{whenOf(slot)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

import { useMemo, type CSSProperties } from "react";
import { SCHEDULE } from "@/lib/site";
import { Ink } from "../hand/Ink";
import type { Drawing, Nib } from "../hand/pen";
import { underline } from "./doodles";
import { px } from "./Drawn";
import { HEAD, SIDE, hourOf, layOut, whenOf } from "./schedule";

/**
 * My week (`schedule.ts`) as I'd draw it in a planner: ruled by hand, each block
 * scribbled in, and tennis's gone over in highlighter. Hovering one scribbles
 * over it again, and says when it is at the top.
 */

const PEN: Nib = { ink: "rgb(255 255 255 / 0.72)", width: 0.6 };
const FAINT = "rgb(255 255 255 / 0.3)";
const HIGHLIGHT = "color-mix(in srgb, var(--glow) 50%, transparent)";

/** its lines: one under the days' names, there and back, and one between each
 *  of them */
const ruling =
  (w: number, h: number, wide: number, days: number): Drawing =>
  (pen) => {
    pen.line([SIDE - 3, HEAD + 0.4], [w + 1, HEAD - 0.2], { shake: 1.2 });
    pen.line([w - 1, HEAD + 1.4], [SIDE + 2, HEAD + 1.6], { ink: FAINT, shake: 1.2 });
    for (let n = 1; n < days; n++) pen.line([SIDE + n * wide - 0.5, 1.6 + pen.off(1)], [SIDE + n * wide - 0.5 + pen.off(0.6), h - 1 + pen.off(2)], { ink: FAINT, shake: 1.2 });
  };

/** one block: shaded in, then boxed */
const block =
  (w: number, h: number, tennis: boolean): Drawing =>
  (pen) => {
    if (tennis) pen.scribble({ x: 2.2, y: 2.2, w: w - 4.4, h: h - 4.4 }, { gap: 4.1, slope: 0.12, ink: HIGHLIGHT, width: 4.8, shake: 1.4 });
    else pen.scribble({ x: 1, y: 1, w: w - 2, h: h - 2 }, { gap: 3.4, slope: 1.1, ink: FAINT, width: 0.5 });
    pen.box(0.5, 0.5, w - 1, h - 1, { past: 1.6, ink: tennis ? "var(--glow-pale)" : PEN.ink });
  };

/** and what goes over it: closer together, and harder */
const again =
  (w: number, h: number, tennis: boolean): Drawing =>
  (pen) => {
    if (tennis) pen.scribble({ x: 2, y: 2, w: w - 4, h: h - 4 }, { gap: 3.4, slope: 0.3, ink: HIGHLIGHT, width: 4.6, shake: 1.6 });
    else pen.scribble({ x: 0.6, y: 0.6, w: w - 1.2, h: h - 1.2 }, { gap: 2.2, slope: 0.8, ink: "rgb(255 255 255 / 0.36)", width: 0.6, shake: 1.4 });
  };

export function HandWeek({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const { wide, across, days, hours, slots } = useMemo(() => layOut(SCHEDULE, w, h), [w, h]);
  const lines = useMemo(() => ruling(across, h, wide, days.length), [across, h, wide, days.length]);
  const blocks = useMemo(() => slots.map(({ slot, w: bw, h: bh }) => [block(bw, bh, !!slot.tennis), again(bw, bh, !!slot.tennis)]), [slots]);
  return (
    <div className="week hand" data-pen="hand" style={{ left: px(x), top: px(y), width: px(w), height: px(h) }}>
      <h4 className="planner-title">
        My week
        <Ink drawing={TITLE_LINE} w={42} h={4} seed={12} className="planner-line" />
      </h4>
      <Ink drawing={lines} w={across} h={h} seed={5} nib={PEN} step={9} className="week-lines" style={{ width: px(across), height: px(h) }} />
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
            {/* (a day after another) */}
            <Ink drawing={blocks[i][0]} w={bw} h={bh} seed={i + 1} nib={PEN} takes={420} after={300 + slot.day * 90 + by} className="scene-thing" />
            <Ink drawing={blocks[i][1]} w={bw} h={bh} seed={i + 60} nib={PEN} takes={300} className="scene-thing week-again" />
            <span className="week-what">{slot.what}</span>
            <span className="week-when">{whenOf(slot)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const TITLE_LINE = underline(42);

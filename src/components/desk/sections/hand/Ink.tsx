import { useMemo, type CSSProperties } from "react";
import { drawn, merged, type Drawing, type Nib, type Stroke } from "./pen";
import "./hand.css";

/**
 * Something drawn by hand (`pen.ts`). It draws itself in once whatever it's in
 * says it's been got to (`data-drawing`, see `hand.css`), a line after another,
 * and one that's `alive` wobbles while it's hovered: it's the same drawing
 * drawn three times over, one after another, as in a hand-drawn cartoon.
 */

const NIB: Nib = { ink: "var(--pen, #ececee)", width: 0.6 };
/** how long the pen takes over a whole drawing, ms, and what's left of it for
 *  going from one line to the next */
const TAKES = 1100;
const LIFT = 0.12;

/** when each line's begun and how long it takes, as shares of the whole: the
 *  longer it is the longer that takes, but not by as much */
function timed(strokes: readonly Stroke[]) {
  const effort = strokes.map(({ length }) => Math.sqrt(length) + 1);
  const all = effort.reduce((sum, e) => sum + e, 0);
  let gone = 0;
  return strokes.map((stroke, i) => {
    const at = gone / all;
    gone += effort[i];
    return { ...stroke, at, lasts: (effort[i] / all) * (1 + LIFT) };
  });
}

export function Ink({
  drawing,
  w,
  h,
  seed = 1,
  nib = NIB,
  step,
  alive = false,
  takes = TAKES,
  after = 0,
  className = "",
  style,
}: {
  drawing: Drawing;
  w: number;
  h: number;
  seed?: number;
  nib?: Nib;
  step?: number;
  alive?: boolean;
  takes?: number;
  /** ms before it starts */
  after?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const first = useMemo(() => timed(drawn(drawing, seed, nib, step)), [drawing, seed, nib, step]);
  const again = useMemo(() => (alive ? [1, 2].map((n) => merged(drawn(drawing, seed + n * 101, nib, step))) : []), [alive, drawing, seed, nib, step]);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} aria-hidden data-alive={alive || undefined} className={`ink ${className}`} style={style}>
      {alive && <rect width={w} height={h} fill="transparent" />}
      <g className="ink-one">
        {first.map(({ d, ink, width, at, lasts }, i) => (
          <path
            key={i}
            d={d}
            pathLength={1}
            className="ink-line"
            style={{ stroke: ink, strokeWidth: width, "--at": `${Math.round(after + at * takes)}ms`, "--lasts": `${Math.max(40, Math.round(lasts * takes))}ms` } as CSSProperties}
          />
        ))}
      </g>
      {again.map((strokes, n) => (
        <g key={n} className="ink-again" data-n={n}>
          {strokes.map(({ d, ink, width }, i) => (
            <path key={i} d={d} style={{ stroke: ink, strokeWidth: width }} />
          ))}
        </g>
      ))}
    </svg>
  );
}

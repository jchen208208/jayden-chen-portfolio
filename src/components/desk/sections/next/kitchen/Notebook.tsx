import type { CSSProperties, ReactNode } from "react";
import { HandWeek } from "../../awards/HandWeek";
import { WALL_FILL } from "../../awards/ink";
import { RING, RINGS } from "../../awards/kit/planner";
import { LEFT_PAGE, PLANNED_WEEK, RIGHT_PAGE } from "../../awards/layouts/planner";
import { Scene as Sheet } from "../../awards/Scene";
import { drawn, type Drawing } from "../../hand/pen";
import "./kitchen.css";

/**
 * The notebook the kitchen's got into from, made again page by page to be turned
 * and torn: each lies exactly over the one that's under all this
 * (`awards/Planner.tsx`), so it's taken over from without a change.
 */

const VARS = { "--rings": RINGS, "--ring-w": RING.w, "--ring-h": RING.h, ...Object.fromEntries(["a", "m", "b", "c", "e", "k"].map((ink) => [`--${ink}`, WALL_FILL[ink]])) } as CSSProperties;

/** its cover, with whatever pages are given */
export const Book = ({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) => (
  <div className={`planner notes ${className}`} style={{ ...VARS, ...style }}>
    {children}
    <div aria-hidden className="planner-rings" />
  </div>
);

/** a page of it, ruled. `part`: what it's found by */
export const Page = ({ side, part, hidden, children }: { side: "left" | "right"; part: string; hidden?: boolean; children?: ReactNode }) => (
  <div className="planner-page" data-side={side} data-part={part} aria-hidden={hidden}>
    <Sheet view={LEFT_PAGE} still>
      {children}
    </Sheet>
    <span className="notes-shade" />
  </div>
);

/** my week, as it is in the notebook */
export const WeekPage = ({ part }: { part: string }) => (
  <div className="planner-page" data-side="right" data-part={part} aria-hidden>
    <Sheet view={RIGHT_PAGE} still>
      <HandWeek {...PLANNED_WEEK} />
    </Sheet>
    <span className="notes-shade" />
  </div>
);

/** something drawn by hand as far as the page has scrolled: whoever plays it sets
 *  `--drawn`, 0 to 1, on it or on what it's in. Its lines are all drawn at once */
export function Mark({ drawing, w, h, seed = 1, className = "", style }: { drawing: Drawing; w: number; h: number; seed?: number; className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox={`0 0 ${w} ${h}`} aria-hidden className={`ink notes-mark ${className}`} style={style}>
      {drawn(drawing, seed, { ink: "rgb(255 255 255 / 0.9)", width: 0.7 }, 3).map(({ d, ink, width }, i) => (
        <path key={i} d={d} pathLength={1} style={{ stroke: ink, strokeWidth: width }} />
      ))}
    </svg>
  );
}

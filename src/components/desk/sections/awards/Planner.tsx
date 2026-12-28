import type { CSSProperties } from "react";
import { Ink } from "../hand/Ink";
import { Writing } from "../hand/Writing";
import { DOODLES, underline } from "./doodles";
import { px } from "./Drawn";
import { HandWeek } from "./HandWeek";
import { RING, RINGS } from "./kit/planner";
import { DOODLED, LEFT_PAGE, PEN, PLANNED_WEEK, RIGHT_PAGE, STORY } from "./layouts/planner";
import { Scene } from "./Scene";

/** What's further in, as an open planner as big as the window
 *  (`layouts/planner.ts`). It's all pixels but what's been written and drawn in
 *  it, which is by hand (`hand/`). */

const TITLE_LINE = underline(33);

export function Planner({ still }: { still: boolean }) {
  return (
    <div className="planner" style={{ "--rings": RINGS, "--ring-w": RING.w, "--ring-h": RING.h } as CSSProperties}>
      <div className="planner-page" data-side="left">
        <Scene view={LEFT_PAGE} still={still}>
          <h4 className="planner-title hand">
            Tennis
            <Ink drawing={TITLE_LINE} w={33} h={4} seed={3} className="planner-line" />
          </h4>
          <p className="planner-story hand" style={{ "--size": PEN.size, "--leading": PEN.leading } as CSSProperties}>
            {STORY.map(({ words, x, y }, i) => (
              <span key={i} className="story-line" style={{ left: px(x), top: px(y) }}>
                <Writing words={words} seed={i} />{" "}
              </span>
            ))}
          </p>
          {DOODLED.map(({ doodle, x, y, seed }) => {
            const { w, h, drawing } = DOODLES[doodle];
            return <Ink key={doodle} drawing={drawing} w={w} h={h} seed={seed} alive className="planner-doodle" style={{ left: px(x), top: px(y), width: px(w), height: px(h) }} />;
          })}
        </Scene>
      </div>
      <div className="planner-page" data-side="right">
        <Scene view={RIGHT_PAGE} still={still}>
          <HandWeek {...PLANNED_WEEK} />
        </Scene>
      </div>
      <div aria-hidden className="planner-rings" />
    </div>
  );
}

import type { CSSProperties } from "react";
import { RING, RINGS } from "./kit/planner";
import { LEFT_PAGE, PEN, PLANNED_WEEK, RIGHT_PAGE, STORY } from "./layouts/planner";
import { Scene } from "./Scene";
import { Week } from "./Week";
import { Words } from "./Words";

/** What's further in, as an open planner as big as the window
 *  (`layouts/planner.ts`). */

export function Planner({ still }: { still: boolean }) {
  return (
    <div className="planner" style={{ "--rings": RINGS, "--ring-w": RING.w, "--ring-h": RING.h } as CSSProperties}>
      <div className="planner-page" data-side="left">
        <Scene view={LEFT_PAGE} still={still}>
          <h4 className="planner-title">Tennis</h4>
          <Words lines={STORY} style={{ "--letter": PEN.letter, "--leading": PEN.leading } as CSSProperties} />
        </Scene>
      </div>
      <div className="planner-page" data-side="right">
        <Scene view={RIGHT_PAGE} still={still}>
          <Week {...PLANNED_WEEK} pen="pencil" />
        </Scene>
      </div>
      <div aria-hidden className="planner-rings" />
    </div>
  );
}

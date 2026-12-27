import type { CSSProperties } from "react";
import { Drawn, px } from "./Drawn";
import { SLAT, SLAT_FILL, slats } from "./kit/wall";
import { BOARD_WEEK, GEAR_WALL, NOTE, NOTES, NOTE_PAD } from "./layouts/gear";
import { Scene } from "./Scene";
import { Week } from "./Week";
import { Words } from "./Words";

/** What's further in, as a sports shop's wall (`layouts/gear.ts`). */

/** how far past its own view the wall goes, either side, and over and under */
const [PAST, SLATS] = [250, 16];
const MANY = GEAR_WALL.h / SLAT + SLATS * 2;
const WIDE = GEAR_WALL.w + PAST * 2;
const WALL = slats(WIDE, MANY);

export function GearWall({ still }: { still: boolean }) {
  return (
    <Scene view={GEAR_WALL} still={still} className="scene-inside gear-wall">
      <svg
        viewBox={`0 0 ${WIDE} ${MANY * SLAT}`}
        shapeRendering="crispEdges"
        aria-hidden
        className="scene-thing gear-slats"
        style={{ left: px(-PAST), top: px(-SLATS * SLAT), width: px(WIDE), height: px(MANY * SLAT) }}
      >
        {WALL.map(({ letter, d }) => (
          <path key={letter} d={d} fill={SLAT_FILL[letter]} />
        ))}
      </svg>
      {NOTES.map(({ x, y, w, h, lines, art }, n) => (
        <div key={n} className="gear-note" style={{ left: px(x), top: px(y), width: px(w), height: px(h) }}>
          <Drawn art={{ w, h: h + 4, rows: () => art.rows() }} cast className="scene-thing" style={{ left: 0, top: px(-4) }} />
          <Words
            lines={lines.map((words, k) => ({ words, x: NOTE_PAD.x, y: NOTE_PAD.y + k * NOTE.leading }))}
            style={{ "--letter": NOTE.letter, "--leading": NOTE.leading } as CSSProperties}
          />
        </div>
      ))}
      <Week {...BOARD_WEEK} pen="marker" />
    </Scene>
  );
}

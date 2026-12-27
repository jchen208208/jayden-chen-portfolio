import type { CSSProperties } from "react";
import { WALL_FILL } from "./ink";
import { gleam, handle, plate } from "./kit/case";
import { Drawn } from "./Drawn";
import { GearWall } from "./GearWall";
import { LOWER, UPPER } from "./layouts/case";
import { Planner } from "./Planner";
import { Scene } from "./Scene";

/**
 * The awards in a glass case as big as the window: school's shelf, and
 * tennis's under it, behind a pair of sliding doors. What's further in is how
 * the tennis came about, and it's got to by scrolling on (`inside.ts`), or with
 * reduced motion is simply under the case.
 */

const PLATE = plate(92, 19);
const HANDLE = handle();
const GLEAM = gleam();

/** the desk's greys, for the edges CSS draws */
const GREYS = Object.fromEntries(["a", "m", "b", "c", "e", "k"].map((letter) => [`--${letter}`, WALL_FILL[letter]]));

/** what it could be, further in */
export const INSIDES = { planner: "Planner", wall: "Gear wall" } as const;
export type InsideId = keyof typeof INSIDES;

export function TrophyCase({ inside, still }: { inside: InsideId; still: boolean }) {
  return (
    <div className="case" style={GREYS as CSSProperties}>
      <div data-front className="case-front">
        <div data-upper className="case-half">
          <Scene view={UPPER} still={still} />
        </div>
        <div data-lower className="case-half">
          <Scene view={LOWER} still={still} />
        </div>
        {["left", "right"].map((side) => (
          <div key={side} data-door={side} aria-hidden className="case-door">
            <Drawn art={GLEAM} className="case-gleam" />
            <Drawn art={HANDLE} className="case-handle" />
          </div>
        ))}
        <div data-frame aria-hidden className="case-frame">
          <Drawn art={PLATE} className="case-plate" />
        </div>
      </div>
      <div data-inside data-kind={inside} className="case-inside">
        {inside === "planner" ? <Planner still={still} /> : <GearWall still={still} />}
      </div>
    </div>
  );
}

import { Grid } from "../../pixel/grid";
import { oval } from "../awardShapes";
import { toPaths } from "../pixelArt";
import { ball } from "../tennisArt";
import { WALL_FILL } from "./ink";

/** the small ball that's served, across, art pixels */
export const BALL = 11;
/** its pictures: a quarter turn in so many, and squashed as it lands */
const TURNS = 4;
export const FLAT = TURNS;

/** brighter than what it lands on */
const BRIGHT: Record<string, string> = { a: "n", m: "x", c: "y", b: "y" };

const PICTURES = Array.from({ length: TURNS + 1 }, (_, k) => {
  const g = new Grid(BALL + 2, BALL);
  if (k === FLAT) g.over(oval(6.5, 7, 6.4, 4), "m").rect(4, 5, 5, 1, "a");
  else ball(g, 6.5, 5.5, 5.4, (k * Math.PI) / TURNS);
  return toPaths(g.rows().map((row) => [...row].map((l) => BRIGHT[l] ?? l).join("")), WALL_FILL);
});

/** which picture it is, turned this far (radians) */
export const pictureOf = (turn: number) => ((Math.floor((turn / Math.PI) * TURNS) % TURNS) + TURNS) % TURNS;

/** the ball in one of its pictures, or in all of them, for a script to show
 *  one at a time */
export function SmallBall({ picture, className = "" }: { picture?: number; className?: string }) {
  return (
    <svg viewBox={`0 0 ${BALL + 2} ${BALL}`} shapeRendering="crispEdges" aria-hidden className={`small-ball ${className}`}>
      {PICTURES.map((strokes, k) =>
        picture === undefined || picture === k ? (
          <g key={k} style={picture === undefined && k ? { display: "none" } : undefined}>
            {strokes.map(({ letter, d }) => (
              <path key={letter} d={d} style={{ fill: WALL_FILL[letter] }} />
            ))}
          </g>
        ) : null,
      )}
    </svg>
  );
}

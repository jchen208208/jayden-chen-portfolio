import { DESK_FILL } from "../pixel/palette";
import { toPaths } from "../sections/pixelArt";
import { PX, SPRITES } from "./ball";

/** the subtitle's tennis ball, in one of its pictures (`ball.ts`) */
export default function BallArt({ sprite }: { sprite: keyof typeof SPRITES }) {
  const rows = SPRITES[sprite];
  const w = rows[0].length;
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${w} ${rows.length}`}
      width={w * PX}
      height={rows.length * PX}
      shapeRendering="crispEdges"
    >
      {toPaths(rows, DESK_FILL).map(({ letter, d }) => (
        <path key={letter} d={d} fill={DESK_FILL[letter]} />
      ))}
    </svg>
  );
}

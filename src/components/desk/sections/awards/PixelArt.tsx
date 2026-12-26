import { toPaths } from "../pixelArt";
import { WALL_FILL } from "./ink";

/** a picture in letters, on the wall's pixels (`--px`), as one SVG. Its
 *  colours are the theme's own tokens, so it follows the theme bar */
export function PixelArt({ rows, fill = WALL_FILL, className }: { rows: readonly string[]; fill?: Record<string, string>; className?: string }) {
  const [w, h] = [rows[0].length, rows.length];
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      aria-hidden
      className={className}
      style={{ width: `calc(${w} * var(--px))`, height: `calc(${h} * var(--px))` }}
    >
      {toPaths(rows, fill).map(({ letter, d }) => (
        <path key={letter} d={d} style={{ fill: fill[letter] }} />
      ))}
    </svg>
  );
}

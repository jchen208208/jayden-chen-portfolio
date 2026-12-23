import { toPaths } from "@/components/desk/sections/pixelArt";

/** a visitor's picture, a figure a pixel, in the light's shades: it follows
 *  the theme bar by itself */
const DARK = "#17171b";
export const PRINT_INK: Record<string, string> = { 1: "var(--glow-pale)", 2: "var(--glow)", 3: "var(--glow-bronze)" };
export const PHOTO_INK: Record<string, string> = {
  0: DARK,
  1: "color-mix(in srgb, var(--glow-deep) 52%, #000)",
  2: "var(--glow-bronze)",
  3: "var(--glow-deep)",
  4: "var(--glow)",
  5: "var(--glow-pale)",
  6: "var(--neon-core)",
};

export default function Pixels({ data, side, ink, px, className }: { data: string; side: number; ink: Record<string, string>; px: number; className?: string }) {
  const rows = Array.from({ length: side }, (_, y) => data.slice(y * side, (y + 1) * side));
  return (
    <svg aria-hidden viewBox={`0 0 ${side} ${side}`} width={side * px} height={side * px} shapeRendering="crispEdges" className={className}>
      {toPaths(rows, ink).map(({ letter, d }) => (
        <path key={letter} d={d} fill={ink[letter]} />
      ))}
    </svg>
  );
}

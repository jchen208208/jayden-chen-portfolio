import { NAME_GREYS } from "../name/art";
import { DESK_FILL } from "../pixel/palette";
import { toPaths } from "../sections/pixelArt";
import "./folder.css";

/**
 * The résumé's button: a paper folder with the résumé in it, in pixel art on the
 * desk's scale, in its greys and the theme's light. The word on the front is
 * real text in the title face, never drawn in pixels.
 */

/** its size, art px, and how many screen px each of those is: the desk's own
 *  scale. (The page in it sticks out past that, and is still drawn) */
const [W, H, PX] = [34, 14, 3];

/** a letter a colour, as in the desk and the name */
const INK: Record<string, string> = { ...DESK_FILL, ...NAME_GREYS };

/** some of it: rows, a letter a pixel, their top left at (x, y) */
const Part = ({ rows, x = 0, y = 0, className }: { rows: readonly string[]; x?: number; y?: number; className?: string }) => (
  <g className={className} transform={`translate(${x} ${y})`}>
    {toPaths(rows, INK).map(({ letter, d }) => (
      <path key={letter} fill={INK[letter]} d={d} />
    ))}
  </g>
);

/** a flat thing with its corners off, lit from the upper left. `tones` are the
 *  edges facing the light, its face, and the edges facing away */
function slab(w: number, h: number, tones: string) {
  const [light, face, shade] = tones;
  return Array.from({ length: h }, (_, y) => {
    if (!y) return `.${light.repeat(w - 2)}.`;
    if (y === h - 1) return `.${shade.repeat(w - 2)}.`;
    return light + face.repeat(w - 2) + shade;
  });
}

const BACK = [".xxxxxxxxx", "xyyyyyyyyyx", "xyyyyyyyyyyxxxxxxxxxxxxxxxxxxxxxx.", "xyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyz", "xyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyz"];

const PAGE = [
  "HHHHHHHHHHHHHHHHHH",
  "HHHHHHHHHHHHHHHHHG",
  "HHkkkkkkHHHHHHHHHG",
  "HHHHHHHHHHHHHHHHHG",
  "HHSSSSSSSSSSSSSHHG",
  "HHHHHHHHHHHHHHHHHG",
  "HHSSSSSSSSSSHHHHHG",
  "HHHHHHHHHHHHHHHHHG",
  "HHHHHHHHHHHHHHHHHG",
];

/** the folder without its word, `px` screen px to a pixel of it */
export const FolderArt = ({ px = PX }: { px?: number }) => (
  <svg aria-hidden viewBox={`0 0 ${W} ${H}`} width={W * px} height={H * px} shapeRendering="crispEdges">
    <Part rows={BACK} y={1} />
    <Part className="hl-page" rows={PAGE} x={13} />
    <Part rows={slab(W, 9, "vxy")} y={5} />
  </svg>
);

export const Folder = () => (
  <span className="hl-folder">
    <FolderArt />
    <span className="font-title">Résumé</span>
  </span>
);

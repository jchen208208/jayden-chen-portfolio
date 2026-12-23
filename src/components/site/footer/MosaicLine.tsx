import type { CSSProperties } from "react";
import { mulberry32 } from "@/lib/svg";
import { layLine } from "./layLine";
import { PX } from "./monitorArt";

/** letters set off rising one after another, this far apart (ms)… */
const STEP_MS = 45;
/** …each tile of one held back by up to this much more */
const LOOSE_MS = 140;

/**
 * The footer's last words, set huge in the desk screens' mosaic: each letter
 * built of tiles in the light's shades (`layLine`). They come up from under
 * the bezel as the screen's reached, a letter at a time, and a letter under
 * the pointer has its tiles drawn a pixel apart, as a hovered desk screen
 * does. All of that is CSS (`footerScreen.css`); this lays the tiles.
 */
export default function MosaicLine({ text, seed }: { text: string; seed: number }) {
  const { tiles, w, h } = layLine(text, seed);
  const rnd = mulberry32(seed);
  const letters = [...text].flatMap((char, i) => {
    const mine = tiles.filter((t) => t.letter === i);
    if (!mine.length) return [];
    const x = Math.min(...mine.map((t) => t.x));
    const right = Math.max(...mine.map((t) => t.x + t.w));
    return [{ key: `${i}${char}`, tiles: mine, x, w: right - x }];
  });
  /** which way a tile's drawn: out from its letter's middle, or neither way
   *  if it's over the middle */
  const out = (at: number, size: number, middle: number) => (at + size <= middle ? -1 : at >= middle ? 1 : 0);

  return (
    <p>
      <span className="sr-only">{text}</span>
      <svg
        aria-hidden
        viewBox={`0 0 ${w} ${h}`}
        width={w * PX}
        height={h * PX}
        shapeRendering="crispEdges"
        className="fs-line"
      >
        {letters.map((letter, i) => (
          <g key={letter.key} className="fs-letter">
            {/* the whole letter answers the pointer, its gaps included */}
            <rect x={letter.x} width={letter.w} height={h} fill="transparent" />
            {letter.tiles.map((t) => (
              <rect
                key={`${t.x},${t.y}`}
                x={t.x}
                y={t.y}
                width={t.w}
                height={t.h}
                className="fs-tile"
                style={
                  {
                    fill: t.fill,
                    "--part-x": `${out(t.x, t.w, letter.x + letter.w / 2)}px`,
                    "--part-y": `${out(t.y, t.h, h / 2)}px`,
                    "--wait": `${Math.round(i * STEP_MS + rnd() * LOOSE_MS)}ms`,
                  } as CSSProperties
                }
              />
            ))}
          </g>
        ))}
      </svg>
    </p>
  );
}

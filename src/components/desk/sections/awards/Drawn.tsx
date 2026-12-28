import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { toPaths } from "../pixelArt";
import { WALL_FILL, inLight } from "./ink";
import { GEAR, type GearId } from "./kit/gear";
import type { Art } from "./layouts";
import { SIDE, TOP, frameOf, type Mover } from "./moves";
import { AT_REST, playMove, type Look, type MovePlayer } from "./player";

/** Things drawn in art pixels (`--px` each), still or with a move of their own
 *  for when they're hovered (`moves.ts`). */

export const px = (n: number) => `calc(${Math.round(n * 100) / 100} * var(--px))`;

type Fill = Record<string, string>;

function Strokes({ rows, fill }: { rows: readonly string[]; fill: Fill }) {
  const strokes = useMemo(() => toPaths(rows, fill), [rows, fill]);
  return (
    <>
      {strokes.map(({ letter, d }) => (
        <path key={letter} d={d} style={{ fill: fill[letter] }} />
      ))}
    </>
  );
}

/** one drawing, in its own place */
export function Drawn({ art, fill = WALL_FILL, className, style }: { art: Art; fill?: Fill; className?: string; style?: CSSProperties }) {
  const rows = useMemo(() => art.rows(), [art]);
  return (
    <svg viewBox={`0 0 ${art.w} ${art.h}`} shapeRendering="crispEdges" aria-hidden className={className} style={{ width: px(art.w), height: px(art.h), ...style }}>
      <Strokes rows={rows} fill={fill} />
    </svg>
  );
}

/** what something looks like as it plays its move, and what starts that */
export function useMove(it: Mover, still: boolean) {
  const [look, setLook] = useState<Look>(AT_REST);
  const player = useRef<MovePlayer>(null);
  useEffect(() => {
    const plays = playMove(it, setLook, still);
    player.current = plays;
    return () => {
      plays.stop();
      player.current = null;
    };
  }, [it, still]);
  const hover = {
    onPointerEnter: (e: PointerEvent) => e.pointerType !== "touch" && player.current?.hover(true),
    onPointerLeave: () => player.current?.hover(false),
  };
  return { look, hover };
}

/** its picture, `top` rows down in the svg it's in: its move goes on past its
 *  own edges */
export function Moving({ it, look, fill = WALL_FILL }: { it: Mover; look: Look; fill?: Fill }) {
  const rows = useMemo(() => inLight(frameOf(it, look.frame), look.step), [it, look.frame, look.step]);
  return (
    <g transform={`translate(${-SIDE} ${-TOP})`}>
      <Strokes rows={rows} fill={fill} />
    </g>
  );
}

/** a piece of gear, its top left at `x`, `y` */
export function Gear({ gear, x, y, still, fill }: { gear: GearId; x: number; y: number; still: boolean; fill?: Fill }) {
  const { w, h } = GEAR[gear];
  const { look, hover } = useMove(gear, still);
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      aria-hidden
      data-gear={gear}
      data-lit={look.step > 0 || undefined}
      className="scene-gear"
      style={{ left: px(x), top: px(y), width: px(w), height: px(h) }}
      {...hover}
    >
      {/* (all of it can be hovered, not just what's drawn) */}
      <rect width={w} height={h} fill="transparent" />
      <Moving it={gear} look={look} fill={fill} />
    </svg>
  );
}

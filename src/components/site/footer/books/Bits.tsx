"use client";

import type { CSSProperties, Ref } from "react";
import { DESK_FILL } from "@/components/desk/pixel/palette";
import { toPaths } from "@/components/desk/sections/pixelArt";
import Figure, { type FigureHandle } from "../cast/Figure";
import { sizeOf, type Name } from "../cast/sprites";
import { base } from "./art";

/** screen px per art pixel: what the desk's come to (2.87) when this is in view */
export const PX = 3;
/** …and per pixel of what's drawn finer than the room is: the figurines, and small print */
export const FIG = 2;

/** the desk's colours, and white for what's to be read */
const FILL = { ...DESK_FILL, "#": "#fff" } as Record<string, string>;

export function Art({ rows, px = PX, className, style }: { rows: readonly string[]; px?: number; className?: string; style?: CSSProperties }) {
  const [w, h] = [rows[0].length, rows.length];
  return (
    <svg aria-hidden viewBox={`0 0 ${w} ${h}`} width={w * px} height={h * px} shapeRendering="crispEdges" className={`bk-art ${className ?? ""}`} style={style}>
      {toPaths(rows, FILL).map(({ letter, d }) => (
        <path key={letter} d={d} fill={FILL[letter]} />
      ))}
    </svg>
  );
}

/** a figurine on its base, the middle of it `x` px along whatever it's on */
export function Stood({ who, x, y = 0, ref }: { who?: Name; x: number; y?: number; ref?: Ref<FigureHandle> }) {
  if (!who) return null;
  const { w } = sizeOf(who);
  // as wide as its feet need, and square under them
  const wide = Math.round((w * 0.78 * FIG) / PX / 2) * 2;
  return (
    <div className="absolute z-[3] flex flex-col items-center" style={{ left: Math.round(x - (w * FIG) / 2), bottom: y, width: w * FIG }}>
      <Figure ref={ref} who={who} px={FIG} className="relative z-[1]" />
      <Art rows={base(wide)} />
    </div>
  );
}

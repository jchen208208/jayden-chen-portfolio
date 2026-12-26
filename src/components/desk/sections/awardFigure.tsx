"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import type { AwardObject } from "@/lib/site";
import { DESK_FILL } from "../pixel/palette";
import { AWARD_ART, TALLEST } from "./awardArt";
import { BACK, GOLD, RISE, SHINE_MS, shineAt } from "./awardShine";
import { toPaths } from "./pixelArt";

/**
 * One award's hover: the clock its shine runs on (`awardShine.ts`), and the
 * object as it's drawn at that moment. It's the whole award that's hovered,
 * its words and what it stands on too, so its `<li>` takes `hover`, with
 * `lit` on it as `data-lit` for the CSS.
 */

const INK: Record<string, string> = {
  ...DESK_FILL,
  g: DESK_FILL.c,
  q: "color-mix(in srgb, var(--glow-deep) 60%, #000)",
};

/** the greys can be tinted to gold where they are, by `--tint` */
const FILL = Object.fromEntries(
  Object.entries(INK).map(([letter, ink]) => [
    letter,
    letter in GOLD ? `color-mix(in srgb, ${INK[GOLD[letter]]} calc(var(--tint) * 100%), ${ink})` : ink,
  ]),
);

export function useAwardHover(object: AwardObject) {
  // reduced motion: it just turns gold, where it stands
  const still = usePrefersReducedMotion();
  const [hovered, setHovered] = useState(false);
  // how far into the shine it is, ms: up while it's hovered, and back after
  const [t, setT] = useState(0);
  const now = useRef(0);

  useEffect(() => {
    if (still) return;
    let raf = 0;
    let last: number | undefined;
    const step = (time: number) => {
      // a tab that's been away doesn't jump ahead
      const dt = Math.min(50, time - (last ?? time));
      last = time;
      now.current = hovered ? Math.min(SHINE_MS, now.current + dt) : Math.max(0, now.current - dt * BACK);
      setT(now.current);
      if (now.current !== (hovered ? SHINE_MS : 0)) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [hovered, still]);

  return {
    lit: hovered || (!still && t > 0),
    /** for `AwardFigure` */
    figure: { object, t: still ? 0 : t, tint: still && hovered },
    hover: {
      onPointerEnter: (e: PointerEvent) => e.pointerType !== "touch" && setHovered(true),
      onPointerLeave: () => setHovered(false),
    },
  };
}

/** the object, in a box as tall as the tallest, so they all stand on its
 *  bottom edge, with the room over that to rise into */
export function AwardFigure({ object, t, tint }: ReturnType<typeof useAwardHover>["figure"]) {
  const { w, h } = AWARD_ART[object];
  const { rows, up } = useMemo(() => shineAt(object, t), [object, t]);
  const strokes = useMemo(() => toPaths(rows, FILL), [rows]);
  return (
    <svg
      viewBox={`0 ${h - TALLEST - RISE} ${w} ${TALLEST + RISE}`}
      shapeRendering="crispEdges"
      aria-hidden
      className="award-art"
      style={{ "--w": w, "--h": TALLEST, "--rise": RISE, "--tint": tint ? 1 : 0 } as CSSProperties}
    >
      <g transform={up ? `translate(0 ${-up})` : undefined}>
        {strokes.map(({ letter, d }) => (
          <path key={letter} d={d} style={{ fill: FILL[letter] }} />
        ))}
      </g>
    </svg>
  );
}

"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { PX } from "@/components/resume/pixel";
import { useSize } from "../footerShared";
import type { Area, Side } from "./art/common";

/**
 * A side gutter of the footer as pixel art — the black either side of the
 * centred text on a wide screen, from the footer's top down to the bottom
 * bar, reaching in through the content's side padding to the text's own edge
 * (the same box `FooterBlocks` fills). It measures itself and hands its fill
 * its size in whole art pixels (`PX` screen px each, the desk's scale).
 *
 * The art's box is anchored at the text's edge, so what's left over from
 * rounding falls at the screen's edge.
 */
export function PixelGutter({
  side,
  interactive = false,
  children,
}: {
  side: Side;
  /** whether it takes the pointer itself (the sand) */
  interactive?: boolean;
  children: (area: Area) => ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const size = useSize(ref);
  const area = size ? { cols: Math.floor(size.w / PX), rows: Math.floor(size.h / PX), side } : null;

  return (
    <div
      ref={ref}
      aria-hidden
      className={`absolute inset-y-0 hidden w-[calc((100%_-_72rem)/2_+_1.5rem)] overflow-x-clip xl:block ${
        side === "left" ? "left-0" : "right-0"
      } ${interactive ? "" : "pointer-events-none"}`}
    >
      {area && area.cols > 0 && area.rows > 0 && (
        <div
          className="absolute top-0"
          style={{ [side === "left" ? "right" : "left"]: 0, width: area.cols * PX, height: area.rows * PX }}
        >
          {children(area)}
        </div>
      )}
    </div>
  );
}

/** both gutters, each with its own fill */
export function BothGutters({
  interactive,
  children,
}: {
  interactive?: boolean;
  children: (area: Area) => ReactNode;
}) {
  return (
    <>
      <PixelGutter side="left" interactive={interactive}>
        {children}
      </PixelGutter>
      <PixelGutter side="right" interactive={interactive}>
        {children}
      </PixelGutter>
    </>
  );
}

/**
 * Whether a fill's in view: on once at least `share` of it shows, off
 * again only once it's gone from the screen altogether — so a timed fill
 * plays when the footer arrives, and resets for next time once it's left.
 */
export function useInView(share = 0.6) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= share) setInView(true);
        else if (!entry.isIntersecting) setInView(false);
      },
      { threshold: [0, share] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [share]);
  return [ref, inView] as const;
}

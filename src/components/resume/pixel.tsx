"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type ReactNode,
} from "react";
import { DESK_FILL } from "@/components/desk/pixel/palette";
import { toPaths } from "@/components/desk/sections/pixelArt";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import type { Pad } from "./art/canvas";

/**
 * What the résumé themes draw with: pixel art as letter grids (`art/`),
 * painted as inline SVG at the desk's scale, one art pixel to `PX` screen
 * pixels, in the desk's palette. The light's letters are the theme's tokens,
 * so all of it follows the theme bar with no script.
 */

/** screen px per art pixel — the desk's and the lotus's scale */
export const PX = 4;

/**
 * The desk's letters, plus those a button brightens when it's hovered: a
 * mushroom cap's lit side `u`, the cap `q`, its rim `r`; and a big cap that's
 * a button itself, `U Q R`, dimmer at rest. `.rt-lit` (in globals.css) moves
 * each up a shade.
 */
export const RT_INK: Record<string, string> = {
  ...DESK_FILL,
  u: "var(--rt-hi)",
  q: "var(--rt-cap)",
  r: "var(--rt-rim)",
  U: "var(--rt-big-hi)",
  Q: "var(--rt-big)",
  R: "var(--rt-big-rim)",
};

function Paths({ rows }: { rows: readonly string[] }) {
  return toPaths(rows, RT_INK).map(({ letter, d }) => <path key={letter} d={d} fill={RT_INK[letter]} />);
}

/** a sprite at its own size */
export function Art({
  rows,
  className,
  style,
}: {
  rows: readonly string[];
  className?: string;
  style?: CSSProperties;
}) {
  const w = rows[0]?.length ?? 0;
  const h = rows.length;
  return (
    <svg
      aria-hidden
      className={className}
      style={style}
      width={w * PX}
      height={h * PX}
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
    >
      <Paths rows={rows} />
    </svg>
  );
}

export type Size = { cols: number; rows: number };

/** about the résumé mat in its 720px column, until it's been measured, so the
 *  server's drawing is near enough that little jumps when it is */
const DEFAULT_SIZE: Size = { cols: 180, rows: 239 };

/**
 * A box (the résumé mat, as `children`) with pixel art painted round it:
 * `paint` gets the box's size in whole art pixels and returns the grid, the
 * box's top-left at (`pad.l`, `pad.t`). The art is redrawn whenever the box
 * changes size, so its pixels stay square. Rounding down means the art's
 * inner edges can overlap the box by up to a pixel, never leave a gap.
 *
 * `pad.t` and `pad.b` are kept clear above and below in the page's flow (a
 * roof, the ground); the sides spill out into the margins. `overlay` draws
 * live things over it — the buttons — placed in the same art pixels, and
 * `underlay` things behind it.
 */
export function PixelArea({
  pad,
  paint,
  children,
  overlay,
  underlay,
}: {
  pad: Pad;
  paint: (size: Size) => string[];
  children: ReactNode;
  overlay?: (size: Size) => ReactNode;
  underlay?: (size: Size) => ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(DEFAULT_SIZE);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const cols = Math.floor(entry.contentRect.width / PX);
      const rows = Math.floor(entry.contentRect.height / PX);
      setSize((s) => (s.cols === cols && s.rows === rows ? s : { cols, rows }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const rows = useMemo(() => paint(size), [paint, size]);

  return (
    <div className="relative" style={{ marginTop: pad.t * PX, marginBottom: pad.b * PX }}>
      {underlay?.(size)}
      <div ref={ref} className="relative">
        {children}
      </div>
      <Art
        rows={rows}
        className="pointer-events-none absolute max-w-none"
        style={{ left: -pad.l * PX, top: -pad.t * PX }}
      />
      {overlay?.(size)}
    </div>
  );
}

/** an art-pixel position as CSS, for something placed over a `PixelArea` */
export const at = (x: number, y: number): CSSProperties => ({
  position: "absolute",
  left: x * PX,
  top: y * PX,
});

/**
 * Whether a button is lit — hovered, or focused from the keyboard — and the
 * handlers that say so, to spread on it.
 */
export function useLit() {
  const [lit, setLit] = useState(false);
  const bind = {
    onPointerEnter: () => setLit(true),
    onPointerLeave: () => setLit(false),
    onFocus: (e: FocusEvent<HTMLElement>) => setLit(e.currentTarget.matches(":focus-visible")),
    onBlur: () => setLit(false),
  };
  return [lit, bind] as const;
}

/**
 * A whole number that walks to `target` one step every `ms` — how far a
 * mushroom has grown, which frame a bud is on — so the art moves a pixel at
 * a time and turns back mid-way if the hover ends. Under reduced motion it's
 * simply `target`.
 */
export function useStep(target: number, ms = 55) {
  const [value, setValue] = useState(target);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced || value === target) return;
    const id = window.setTimeout(() => setValue((v) => v + Math.sign(target - v)), ms);
    return () => window.clearTimeout(id);
  }, [value, target, ms, reduced]);

  return reduced ? target : value;
}

/** where a social link goes, and whether it leaves the site */
export function linkProps(href: string) {
  const away = href.startsWith("http");
  return { href, target: away ? "_blank" : undefined, rel: away ? "noreferrer" : undefined };
}

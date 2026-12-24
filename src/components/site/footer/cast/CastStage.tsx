"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { css, onThemeChange, readColours, type Colours } from "./colours";
import { loadCast, paintCast, paintGrid, type Cast } from "./sprites";

/** what a design is given to draw with; sizes in art pixels */
export type Stage = {
  cast: Cast;
  w: number;
  /** the row under everybody's feet */
  floor: number;
  reduced: boolean;
  /** a prop's letter grid as a picture, in the theme's colours */
  art: (rows: readonly string[]) => HTMLCanvasElement;
  /** a letter as a CSS colour, now */
  ink: (letter: string, alpha?: number) => string;
};

/** a footer design: one of the cast and their props, on a canvas */
export interface Scene {
  step(dt: number): void;
  draw(ctx: CanvasRenderingContext2D): void;
  /** the footer's been reached; `away`: it's gone from view, so set up again */
  arrive(): void;
  away(): void;
  /** the mouse has come onto the stage, or left it */
  near?(on: boolean): void;
  /** who's at a point, if anyone */
  hover(x: number, y: number): object | null;
  /** the mouse has rested on them */
  linger?(): void;
  tap(x: number, y: number, touch: boolean): void;
}

/** the longest a frame may count for, so a hidden tab doesn't jump on return */
const MAX_DT = 40;
/** how long (ms) the mouse rests on one before it counts, so crossing them
 *  doesn't set them off */
const DWELL = 130;

/**
 * Where a footer design's cast is: a canvas with one pixel to an art pixel,
 * scaled up crisp, so whatever's turned stays on the pixel grid. It loads as
 * the footer comes near, and only runs while it can be seen. It's decoration
 * and lets the pointer through, so real links and buttons (`children`) work
 * whether they're drawn over it or behind it.
 */
export default function CastStage({
  px,
  rows,
  below = 0,
  make,
  className = "",
  style,
  children,
}: {
  /** screen px per art pixel */
  px: number;
  /** art pixels above the floor line, and under it */
  rows: number;
  below?: number;
  make: (stage: Stage) => Scene;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const [el, cv] = [box.current, canvas.current];
    if (!el || !cv) return;
    const ctx = cv.getContext("2d")!;
    let scene: Scene | null = null;
    let gone = false;
    let cast: Cast | null = null;
    let colours: Colours = readColours();
    let raf = 0;
    let last = 0;
    let seen = false;
    let reached = false;
    const props = new Map<readonly string[], HTMLCanvasElement>();

    const paint = () => {
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.imageSmoothingEnabled = false;
      scene?.draw(ctx);
    };
    const build = () => {
      if (!cast) return;
      cv.width = Math.floor(el.clientWidth / px);
      cv.height = rows + below;
      cv.style.width = `${cv.width * px}px`;
      cv.style.height = `${cv.height * px}px`;
      scene = make({
        cast,
        w: cv.width,
        floor: rows,
        reduced,
        art: (grid) => {
          if (!props.has(grid)) props.set(grid, paintGrid(grid, colours));
          return props.get(grid)!;
        },
        ink: (letter, alpha) => css(colours[letter], alpha),
      });
      if (reached) scene.arrive();
      paint();
    };
    const tick = (now: number) => {
      raf = seen ? requestAnimationFrame(tick) : 0;
      const dt = Math.min(MAX_DT, now - (last || now));
      last = now;
      scene?.step(dt);
      paint();
    };
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        void loadCast().then((c) => {
          if (gone) return;
          paintCast(c, colours);
          cast = c;
          build();
        });
      },
      { rootMargin: "100% 0px" },
    );
    const view = new IntersectionObserver(
      ([e]) => {
        seen = e.isIntersecting;
        if (seen && !raf) {
          last = 0;
          raf = requestAnimationFrame(tick);
        }
        if (!seen && reached) {
          reached = false;
          scene?.away();
        }
        if (e.intersectionRatio >= 0.6 && !reached) {
          reached = true;
          scene?.arrive();
        }
      },
      { threshold: [0, 0.6] },
    );
    near.observe(el);
    view.observe(el);

    let width = el.clientWidth;
    let settle = 0;
    const sized = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      window.clearTimeout(settle);
      settle = window.setTimeout(build, 200);
    });
    sized.observe(el);
    const unwatch = onThemeChange(() => {
      colours = readColours();
      if (cast) paintCast(cast, colours);
      props.clear();
      paint();
    });

    // the pointer, on the stage but not on anything of its own to press
    const at = (e: MouseEvent) => {
      const r = cv.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * cv.width, ((e.clientY - r.top) / r.height) * cv.height] as const;
    };
    const own = (e: Event) => (e.target as Element).closest("a, button") !== null;
    let over: object | null = null;
    let dwell = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const now = own(e) ? null : (scene?.hover(...at(e)) ?? null);
      el.style.cursor = now ? "pointer" : "";
      if (now === over) return;
      over = now;
      window.clearTimeout(dwell);
      if (now) dwell = window.setTimeout(() => over === now && scene?.linger?.(), DWELL);
    };
    const enter = (e: PointerEvent) => e.pointerType === "mouse" && scene?.near?.(true);
    const leave = (e: PointerEvent) => {
      over = null;
      window.clearTimeout(dwell);
      if (e.pointerType === "mouse") scene?.near?.(false);
    };
    const click = (e: MouseEvent) => {
      if (!own(e)) scene?.tap(...at(e), (e as PointerEvent).pointerType !== "mouse");
    };
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("click", click);

    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(settle);
      window.clearTimeout(dwell);
      near.disconnect();
      view.disconnect();
      sized.disconnect();
      unwatch();
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("click", click);
    };
  }, [px, rows, below, make, reduced]);

  return (
    <div ref={box} className={className} style={{ height: (rows + below) * px, ...style }}>
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute bottom-0 left-0 z-[1] max-w-none [image-rendering:pixelated]" />
      {children}
    </div>
  );
}

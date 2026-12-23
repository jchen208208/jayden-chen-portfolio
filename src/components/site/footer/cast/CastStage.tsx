"use client";

import { useEffect, useImperativeHandle, useRef, type ReactNode, type Ref } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { css, onThemeChange, readColours, type Colours } from "./colours";
import { loadCast, paintCast, paintGrid, type Cast } from "./sprites";

/** screen px per art pixel: the size the desk's are, parked just above */
export const PX = 3;

/** what a design is given to draw with; sizes in art pixels */
export type Stage = {
  cast: Cast;
  w: number;
  h: number;
  /** the row the floor line's drawn on; feet stand on top of it */
  floor: number;
  reduced: boolean;
  /** a prop's letter grid as a picture, repainted with the theme */
  art: (rows: readonly string[]) => HTMLCanvasElement;
  /** a letter as a CSS colour, now */
  ink: (letter: string, alpha?: number) => string;
};

/** a footer design: the cast and its props, moving on a canvas */
export interface Scene {
  step(dt: number): void;
  draw(ctx: CanvasRenderingContext2D): void;
  /** the footer's been reached; `away`: it's gone from view, so set up again */
  arrive(): void;
  away(): void;
  /** the pointer, in art pixels: who it's over, if anyone */
  hover?(x: number, y: number): object | null;
  /** a mouse button down on something; true if it's now held */
  press?(x: number, y: number): boolean;
  drag?(x: number, y: number): void;
  release?(): void;
  tap(x: number, y: number): void;
  destroy?(): void;
}

/** a design's way back to the top */
export interface Leaves extends Scene {
  /** plays its goodbye, then calls `go`. False if there's none to play, or
   *  it's already playing: whoever asked twice would rather just go */
  leave(go: () => void, flash?: () => void): boolean;
}

/** the longest a frame may count for, so a hidden tab doesn't jump on return */
const MAX_DT = 40;
/** how long (ms) the mouse rests on one before they play their move, so
 *  crossing the floor doesn't set everyone off */
const DWELL = 130;

/**
 * The floor the footer's cast is on: a canvas with one pixel to an art pixel,
 * scaled up crisp, so whatever's turned or thrown stays on the pixel grid.
 * It loads as the footer comes near, and only runs while it can be seen.
 * What it shows is decoration: anything to press is a real button in
 * `children`, laid over it.
 */
export default function CastStage<S extends Scene>({
  rows,
  below = 0,
  make,
  ref,
  children,
}: {
  /** art pixels above the floor line, and under it */
  rows: number;
  below?: number;
  make: (stage: Stage) => S | Promise<S>;
  ref?: Ref<S | null>;
  children?: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<S | null>(null);
  const reduced = usePrefersReducedMotion();
  useImperativeHandle(ref, () => new Proxy({} as S, { get: (_, key) => {
    const s = scene.current as Record<PropertyKey, unknown> | null;
    const v = s?.[key];
    return typeof v === "function" ? v.bind(s) : (v ?? (() => undefined));
  } }), []);

  useEffect(() => {
    const [el, cv] = [box.current, canvas.current];
    if (!el || !cv) return;
    const ctx = cv.getContext("2d")!;
    let gone = false;
    let cast: Cast | null = null;
    let colours: Colours = readColours();
    let raf = 0;
    let last = 0;
    let seen = false;
    let reached = false;
    const props = new Map<readonly string[], HTMLCanvasElement>();

    const build = async () => {
      if (!cast) return;
      const w = Math.floor(el.clientWidth / PX);
      const h = rows + 1 + below;
      const old = scene.current;
      scene.current = null;
      old?.destroy?.();
      cv.width = w;
      cv.height = h;
      cv.style.width = `${w * PX}px`;
      cv.style.height = `${h * PX}px`;
      const made = await make({
        cast,
        w,
        h,
        floor: rows,
        reduced,
        art: (grid) => {
          if (!props.has(grid)) props.set(grid, paintGrid(grid, colours));
          return props.get(grid)!;
        },
        ink: (letter, alpha) => css(colours[letter], alpha),
      });
      if (gone) return made.destroy?.();
      scene.current = made;
      if (reached) made.arrive();
      paint();
    };
    const paint = () => {
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.imageSmoothingEnabled = false;
      scene.current?.draw(ctx);
    };
    const tick = (now: number) => {
      raf = seen ? requestAnimationFrame(tick) : 0;
      const dt = Math.min(MAX_DT, now - (last || now));
      last = now;
      scene.current?.step(dt);
      paint();
    };
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || cast) return;
        near.disconnect();
        void loadCast().then((c) => {
          if (gone) return;
          paintCast(c, colours);
          cast = c;
          void build();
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
          scene.current?.away();
        }
        if (e.intersectionRatio >= 0.55 && !reached) {
          reached = true;
          scene.current?.arrive();
        }
      },
      { threshold: [0, 0.55] },
    );
    near.observe(el);
    view.observe(el);

    let width = el.clientWidth;
    let settle = 0;
    const size = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      window.clearTimeout(settle);
      settle = window.setTimeout(() => void build(), 200);
    });
    size.observe(el);
    const unwatch = onThemeChange(() => {
      colours = readColours();
      if (cast) paintCast(cast, colours);
      props.forEach((c, grid) => c.getContext("2d")!.drawImage(paintGrid(grid, colours), 0, 0));
      paint();
    });

    // the pointer
    const at = (e: MouseEvent) => {
      const r = cv.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * cv.width, ((e.clientY - r.top) / r.height) * cv.height] as const;
    };
    let held = false;
    let from: readonly [number, number] = [0, 0];
    let over: object | null = null;
    let dwell = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const p = at(e);
      if (held) return scene.current?.drag?.(...p);
      const now = (e.target === cv && scene.current?.hover?.(...p)) || null;
      cv.style.cursor = now ? (scene.current?.press ? "grab" : "pointer") : "";
      if (now === over) return;
      over = now;
      window.clearTimeout(dwell);
      // where they can be picked up, a move takes a click
      if (now && !scene.current?.press) dwell = window.setTimeout(() => scene.current?.hover?.(...p) === now && scene.current.tap(...p), DWELL);
    };
    const leave = () => {
      over = null;
      window.clearTimeout(dwell);
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button) return;
      from = at(e);
      held = !!scene.current?.press?.(...from);
      if (!held) return;
      e.preventDefault();
      cv.setPointerCapture(e.pointerId);
      cv.style.cursor = "grabbing";
    };
    const letGo = () => {
      if (!held) return;
      held = false;
      cv.style.cursor = "";
      scene.current?.release?.();
    };
    /** a click that didn't go anywhere, or a finger's tap */
    const click = (e: MouseEvent) => {
      const p = at(e);
      const mouse = (e as PointerEvent).pointerType === "mouse";
      if (mouse && Math.hypot(p[0] - from[0], p[1] - from[1]) > 3) return;
      scene.current?.tap(...p);
    };
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerleave", leave);
    cv.addEventListener("pointerdown", down);
    cv.addEventListener("pointerup", letGo);
    cv.addEventListener("pointercancel", letGo);
    cv.addEventListener("click", click);

    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(settle);
      window.clearTimeout(dwell);
      near.disconnect();
      view.disconnect();
      size.disconnect();
      unwatch();
      cv.removeEventListener("pointermove", move);
      cv.removeEventListener("pointerleave", leave);
      cv.removeEventListener("pointerdown", down);
      cv.removeEventListener("pointerup", letGo);
      cv.removeEventListener("pointercancel", letGo);
      cv.removeEventListener("click", click);
      scene.current?.destroy?.();
      scene.current = null;
    };
  }, [rows, below, make, reduced]);

  return (
    <div ref={box} className="relative" style={{ height: (rows + 1 + below) * PX }}>
      <canvas ref={canvas} aria-hidden className="block [image-rendering:pixelated]" />
      {children}
    </div>
  );
}

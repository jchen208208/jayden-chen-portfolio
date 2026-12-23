"use client";

import { useEffect, useImperativeHandle, useRef, type Ref, type RefObject } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { css, onThemeChange, readColours } from "../cast/colours";
import { loadCast, paintCast, paintGrid, type Cast } from "../cast/sprites";
import { DECK } from "./machineArt";
import { makeMachine, type MachineScene } from "./machineScene";

/** screen px per art pixel */
export const PX = 2;

/** the longest a frame may count for, so a hidden tab doesn't jump on return */
const MAX_DT = 40;
/** how long (ms) the mouse rests on one before they play their move */
const DWELL = 130;

/**
 * The machine and whoever's out of it, on one canvas laid over the footer's
 * columns: a pixel of it to an art pixel, scaled up crisp. It loads as the
 * footer comes near and only runs while it's in view. It's decoration, and
 * lets the pointer through: what's pressed are real buttons over it, and the
 * cast answer to the pointer on the `walk`, the bare strip over the columns.
 */
export default function MachineCanvas({
  columns,
  walk,
  ref,
}: {
  /** the columns whose tops they're on */
  columns: RefObject<(HTMLElement | null)[]>;
  walk: RefObject<HTMLElement | null>;
  ref?: Ref<MachineScene | null>;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<MachineScene | null>(null);
  const reduced = usePrefersReducedMotion();
  // it's remade as the footer changes size, so the handle looks it up
  useImperativeHandle(
    ref,
    () => ({ turn: () => scene.current?.turn(), point: () => scene.current?.point(), call: (i: number) => scene.current?.call(i), leave: (then: () => void) => scene.current?.leave(then) ?? false }) as MachineScene,
    [],
  );

  useEffect(() => {
    const [cv, strip] = [canvas.current, walk.current];
    const box = cv?.parentElement;
    if (!cv || !box || !strip) return;
    const ctx = cv.getContext("2d")!;
    let gone = false;
    let cast: Cast | null = null;
    let colours = readColours();
    let raf = 0;
    let last = 0;
    let seen = false;
    let reached = false;
    const props = new Map<readonly string[], HTMLCanvasElement>();

    const paint = () => {
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.imageSmoothingEnabled = false;
      scene.current?.draw(ctx);
    };
    const build = () => {
      if (!cast) return;
      const every = columns.current.filter((c) => c !== null);
      const below = Math.round(every[0].parentElement!.offsetHeight / PX);
      // where they've wrapped, only the first row's level with the spout
      const tops = every.filter((c) => c.offsetTop === every[0].offsetTop);
      cv.width = Math.floor(box.clientWidth / PX);
      cv.height = DECK + below;
      cv.style.width = `${cv.width * PX}px`;
      cv.style.height = `${cv.height * PX}px`;
      props.clear();
      for (const c of every) {
        c.style.transform = "";
        c.removeAttribute("data-lit");
      }
      scene.current = makeMachine({
        cast,
        w: cv.width,
        below,
        columns: tops.map((c) => ({ l: Math.round(c.offsetLeft / PX), r: Math.round((c.offsetLeft + c.offsetWidth) / PX) })),
        reduced,
        art: (grid) => {
          if (!props.has(grid)) props.set(grid, paintGrid(grid, colours));
          return props.get(grid)!;
        },
        ink: (letter, alpha) => css(colours[letter], alpha),
        give: (i, down, lit) => {
          tops[i].style.transform = down ? `translateY(${down * PX}px)` : "";
          tops[i].toggleAttribute("data-lit", lit);
        },
      });
      if (reached) scene.current.arrive();
      paint();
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
          scene.current?.away();
        }
        if (e.intersectionRatio >= 0.6 && !reached) {
          reached = true;
          scene.current?.arrive();
        }
      },
      { threshold: [0, 0.6] },
    );
    near.observe(box);
    view.observe(box);

    let size = `${box.clientWidth} ${box.clientHeight}`;
    let settle = 0;
    const sized = new ResizeObserver(() => {
      const now = `${box.clientWidth} ${box.clientHeight}`;
      if (now === size) return;
      size = now;
      window.clearTimeout(settle);
      settle = window.setTimeout(build, 200);
    });
    sized.observe(box);
    const unwatch = onThemeChange(() => {
      colours = readColours();
      if (cast) paintCast(cast, colours);
      props.clear();
      paint();
    });

    const at = (e: MouseEvent) => {
      const r = cv.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * cv.width, ((e.clientY - r.top) / r.height) * cv.height] as const;
    };
    let over: object | null = null;
    let dwell = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const p = at(e);
      const now = scene.current?.hover(...p) ?? null;
      strip.style.cursor = now ? "pointer" : "";
      if (now === over) return;
      over = now;
      window.clearTimeout(dwell);
      if (now) dwell = window.setTimeout(() => over === now && scene.current?.tap(...p), DWELL);
    };
    const leave = () => {
      over = null;
      window.clearTimeout(dwell);
    };
    const click = (e: MouseEvent) => scene.current?.tap(...at(e));
    strip.addEventListener("pointermove", move);
    strip.addEventListener("pointerleave", leave);
    strip.addEventListener("click", click);

    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(settle);
      window.clearTimeout(dwell);
      near.disconnect();
      view.disconnect();
      sized.disconnect();
      unwatch();
      strip.removeEventListener("pointermove", move);
      strip.removeEventListener("pointerleave", leave);
      strip.removeEventListener("click", click);
      scene.current = null;
    };
  }, [columns, walk, reduced]);

  return <canvas ref={canvas} aria-hidden className="pointer-events-none absolute bottom-0 left-0 max-w-none [image-rendering:pixelated]" />;
}

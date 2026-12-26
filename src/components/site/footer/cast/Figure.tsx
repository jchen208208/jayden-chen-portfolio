"use client";

import { useEffect, useImperativeHandle, useRef, type CSSProperties, type Ref } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { onThemeChange, readColours } from "./colours";
import { drawSprite, frameAt, lasts, loadCast, paintCast, sizeOf, unlit, type Cast, type Name } from "./sprites";

/* one cast between all the figures on the page, repainted with the theme */
let cast: Promise<Cast> | null = null;
let ready: Cast | null = null;
let unwatch: (() => void) | null = null;
const shown = new Set<() => void>();

const repaint = () => {
  if (ready) paintCast(ready, readColours());
  shown.forEach((paint) => paint());
};
const load = () =>
  (cast ??= loadCast().then(
    (c) => {
      ready = c;
      repaint();
      return c;
    },
    (e) => {
      cast = null;
      throw e;
    },
  ));
function show(paint: () => void) {
  shown.add(paint);
  if (!unwatch) {
    unwatch = onThemeChange(repaint);
    // the theme may have changed while there were none to see it
    repaint();
  }
  return () => {
    shown.delete(paint);
    if (shown.size) return;
    unwatch?.();
    unwatch = null;
  };
}

export type FigureHandle = {
  /** does its move, once. False if it's in the middle of it, or there's none (reduced motion) */
  play(): boolean;
  /** straight back to being a figurine, if it's in the middle of it */
  stop(): void;
};

/**
 * One of the cast as a figurine: it stands quite still until it's touched,
 * does its move, and is a figurine again. The element is as big as the figure
 * standing, its feet along the bottom edge, so it can be laid out among the
 * words like any box; the move spills over that without pushing anything, or
 * getting in the way of what's under it. Decoration, so hidden from readers.
 */
export default function Figure({
  who,
  px = 3,
  lit = true,
  pose,
  touch = true,
  onPlay,
  className = "",
  style,
  ref,
}: {
  who: Name;
  /** screen px per art pixel: a whole number */
  px?: number;
  /** in the light; if not, in the desk's greys, like everything else in the room */
  lit?: boolean;
  /** stands frozen this far (ms) into its move, not at rest */
  pose?: number;
  /** does its move when it's pointed at or tapped */
  touch?: boolean;
  /** it's started its move, or finished */
  onPlay?: (playing: boolean) => void;
  className?: string;
  style?: CSSProperties;
  ref?: Ref<FigureHandle>;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const run = useRef<(FigureHandle & { paint(): void }) | null>(null);
  const look = useRef({ lit, pose, onPlay });
  const reduced = usePrefersReducedMotion();
  const size = sizeOf(who);

  useEffect(() => {
    look.current = { lit, pose, onPlay };
    run.current?.paint();
  }, [lit, pose, onPlay]);

  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const { left, up } = sizeOf(who);
    let raf = 0;
    /** how far into its move, if it's in it */
    let t: number | null = null;
    let last = 0;

    const paint = () => {
      if (!ready) return;
      const { lit, pose } = look.current;
      const s = lit ? ready[who] : unlit(ready[who]);
      const frame = t !== null ? frameAt(s, "move", t, false) : pose !== undefined ? frameAt(s, "move", pose, false) : s.anims.idle![0][0];
      ctx.clearRect(0, 0, cv.width, cv.height);
      drawSprite(ctx, s, frame, left, up);
    };
    const tick = (now: number) => {
      t = (t ?? 0) + Math.min(40, now - (last || now));
      last = now;
      const done = !ready || t >= lasts(ready[who], "move");
      if (done) t = null;
      paint();
      raf = done ? 0 : requestAnimationFrame(tick);
      if (done) look.current.onPlay?.(false);
    };
    run.current = {
      paint,
      play() {
        if (!ready || reduced || t !== null) return false;
        t = last = 0;
        raf = requestAnimationFrame(tick);
        look.current.onPlay?.(true);
        return true;
      },
      stop() {
        if (t === null) return;
        cancelAnimationFrame(raf);
        raf = 0;
        t = null;
        paint();
        look.current.onPlay?.(false);
      },
    };
    const leave = show(paint);
    paint();
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        load().catch(() => {});
      },
      { rootMargin: "100% 0px" },
    );
    near.observe(cv);
    return () => {
      leave();
      near.disconnect();
      cancelAnimationFrame(raf);
      run.current = null;
    };
  }, [who, reduced]);

  const play = () => run.current?.play() ?? false;
  useImperativeHandle(ref, () => ({ play, stop: () => run.current?.stop() }), []);

  return (
    <div
      aria-hidden
      data-figure={who}
      className={className}
      // (inline, so a `className` that places it — absolute, say — still wins)
      style={{ width: size.w * px, height: size.h * px, pointerEvents: touch ? undefined : "none", ...style }}
      onPointerEnter={touch ? (e) => e.pointerType === "mouse" && play() : undefined}
      onClick={touch ? play : undefined}
    >
      <div className="relative h-full w-full">
        <canvas
          ref={canvas}
          width={size.left + size.right}
          height={size.up + size.down}
          className="pointer-events-none absolute max-w-none [image-rendering:pixelated]"
          style={{
            left: (size.foot - size.left) * px,
            top: (size.h - size.up) * px,
            width: (size.left + size.right) * px,
            height: (size.up + size.down) * px,
          }}
        />
      </div>
    </div>
  );
}

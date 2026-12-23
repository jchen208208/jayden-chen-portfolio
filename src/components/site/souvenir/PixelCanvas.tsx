"use client";

import { useEffect, useRef } from "react";
import { css, onThemeChange, readColours } from "../footer/cast/colours";
import { paintGrid } from "../footer/cast/sprites";
import { PX, STAGE } from "./Spots";

/** what a scene's given to draw with; sizes in art pixels */
export type Stage = {
  /** a letter grid as a picture, repainted with the theme */
  art: (rows: readonly string[]) => HTMLCanvasElement;
  /** a letter as a CSS colour, now */
  ink: (letter: string, alpha?: number) => string;
  /** something's to move: call `step` again */
  wake: () => void;
};

export interface Scene {
  /** on by `dt` ms; false once there's nothing moving */
  step(dt: number): boolean;
  draw(ctx: CanvasRenderingContext2D): void;
}

/** the longest a frame may count for, so a hidden tab doesn't jump on return */
const MAX_DT = 40;

/**
 * The spot as a canvas, a pixel of it to an art pixel, scaled up crisp. It
 * only runs while something in it moves. `make` is called once, so it has to
 * keep the same identity; what changes is told to the scene itself.
 */
export default function PixelCanvas({ make }: { make: (stage: Stage) => Scene }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = canvas.current!;
    const ctx = cv.getContext("2d")!;
    let colours = readColours();
    let raf = 0;
    let last = 0;
    const props = new Map<readonly string[], HTMLCanvasElement>();
    const paint = () => {
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.imageSmoothingEnabled = false;
      scene.draw(ctx);
    };
    const tick = (now: number) => {
      const dt = Math.min(MAX_DT, now - (last || now));
      last = now;
      raf = scene.step(dt) ? requestAnimationFrame(tick) : 0;
      paint();
    };
    const scene = make({
      art: (rows) => {
        if (!props.has(rows)) props.set(rows, paintGrid(rows, colours));
        return props.get(rows)!;
      },
      ink: (letter, alpha) => css(colours[letter], alpha),
      wake: () => {
        if (raf) return;
        last = 0;
        raf = requestAnimationFrame(tick);
      },
    });
    paint();
    const unwatch = onThemeChange(() => {
      colours = readColours();
      props.clear();
      paint();
    });
    return () => {
      cancelAnimationFrame(raf);
      unwatch();
    };
  }, [make]);
  return <canvas ref={canvas} aria-hidden width={STAGE.w} height={STAGE.h} className="sv-canvas" style={{ width: STAGE.w * PX, height: STAGE.h * PX }} />;
}

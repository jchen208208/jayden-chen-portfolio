"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { useFooterChoice } from "@/components/site/footer/choice";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { LOTUS_AFLOAT, STEM_COL, WATER_ROW } from "./lotusAfloat";
import { LOTUS_H, LOTUS_W, type LOTUS_FRAMES } from "./lotusFrames";
import { LOTUS_POTTED } from "./lotusPotted";
import { onThemeChange, readGlow, type Rgb } from "./pixel/themeRgb";

/**
 * A pixel-art lotus on a still pond, beside the sign-off under the desk,
 * that blooms as the sign-off arrives: eight frames (`lotusFrames`, drawn by
 * `scripts/lotus.mjs`) from a closed bud to the open flower, played once the
 * sign-off has risen fully into view. When it fades away again (scrolling
 * back up to the desk), the flower closes back into its bud, ready to bloom
 * the next time.
 *
 * The petals take the theme's glow shades — a pink lotus on the pink theme,
 * a golden one on amber — and the pads, stem and water fixed greys. Canvas
 * can't read CSS variables, so the shades are read off `<html>` and re-read
 * whenever the theme bar changes them. The canvas holds the art at its own
 * size and CSS scales it up with `image-rendering: pixelated`, so every pixel
 * stays crisp. Under `prefers-reduced-motion` it's simply the open flower.
 *
 * It stands in the footer's pond (`FooterPond`), drawn without its pads
 * (`lotusAfloat`) — the pond floats its leaves on its own surface. It sits
 * low beside the sign-off, the pond's surface at the art's `WATER_ROW`,
 * `LOTUS_WATER` under the sign-off's last line; the art's foot is under the
 * water. The stem hangs on down from there right to the bottom of the
 * screen, behind the pond: above the water it's the stem, and under it the
 * pond's own stem covers it, pixel for pixel. So the flower's always joined
 * to the water — even while the desk's move is still under way, the sign-off
 * pinned with it and the footer scrolling up toward them, which used to
 * leave a gap.
 */

/** how many screen px each of the art's pixels takes */
const SCALE = 4;
/** how long each frame holds before the next, in ms: slow to stir, quicker
 *  through the middle, settling slowly into the open flower */
const HOLDS = [400, 275, 215, 190, 200, 250, 325];
/** the sign-off's opacity (`DeskStage` fades it in as it rises) at which it
 *  counts as arrived, and below which it counts as gone */
const ARRIVED = 0.9;
const GONE = 0.05;

/** where the stem comes down into the water, as a share of the art's width —
 *  the footer's pond (`FooterPond`) carries it on down to the pond's floor */
export const LOTUS_STEM = (STEM_COL + 1.5) / LOTUS_W;
/** where the pond's surface meets it, as a share of the art's height */
export const LOTUS_SURFACE = WATER_ROW / LOTUS_H;
/** how far (px) under the sign-off's last line the pond's surface sits, so
 *  the words have some room above the water */
export const LOTUS_WATER = 40;

/** the pond's greys, light → darkest */
const GREYS: Record<string, Rgb> = {
  a: [0x9c, 0x9c, 0xa2],
  b: [0x5a, 0x5a, 0x60],
  c: [0x3a, 0x3a, 0x40],
  e: [0x26, 0x26, 0x2b],
};

/** the art's letters as colours: the petals pale → glow → deep → bronze in
 *  the theme's shades (`themeRgb`), the rest greys */
function readPalette(): Record<string, Rgb> {
  return { ...readGlow(), ...GREYS };
}

/** every frame as pixels, in the given colours */
function paint(frames: typeof LOTUS_FRAMES, palette: Record<string, Rgb>) {
  return frames.map((rows) => {
    const img = new ImageData(LOTUS_W, LOTUS_H);
    rows.forEach((row, y) => {
      for (let x = 0; x < LOTUS_W; x++) {
        const rgb = palette[row[x]];
        if (!rgb) continue;
        const at = (y * LOTUS_W + x) * 4;
        img.data[at] = rgb[0];
        img.data[at + 1] = rgb[1];
        img.data[at + 2] = rgb[2];
        img.data[at + 3] = 255;
      }
    });
    return img;
  });
}

export default function LotusBloom({ className = "", style }: { className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();
  // without the footer's pond to stand in (the footer's dev board has another
  // scene on) it's in a bowl, stood on that scene's top edge
  const afloat = useFooterChoice().scene === "pond";
  const frames = afloat ? LOTUS_AFLOAT : LOTUS_POTTED;

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const last = frames.length - 1;

    let images = paint(frames, readPalette());
    let frame = reduced ? last : 0;
    let timer = 0;
    let raf = 0;
    const show = () => ctx.putImageData(images[frame], 0, 0);
    show();

    // the theme bar swaps the glow's shades on <html>
    const stopTheme = onThemeChange(() => {
      images = paint(frames, readPalette());
      show();
    });
    if (reduced) return stopTheme;

    /** play on from the current frame to the open flower */
    const bloom = () => {
      if (frame >= last) {
        timer = 0;
        return;
      }
      timer = window.setTimeout(() => {
        frame++;
        show();
        bloom();
      }, HOLDS[frame]);
    };

    // the sign-off's own opacity says whether it's arrived or gone
    const section = canvas.closest("section");
    const check = () => {
      raf = 0;
      const shown = Number(section?.style.opacity || 0);
      if (shown >= ARRIVED && frame === 0 && !timer) bloom();
      else if (shown <= GONE && (frame > 0 || timer)) {
        window.clearTimeout(timer);
        timer = 0;
        frame = 0;
        show();
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      stopTheme();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [reduced, frames]);

  const [b, c] = [GREYS.b, GREYS.c].map((g) => `rgb(${g.join(",")})`);
  return (
    <div
      aria-hidden
      className={`pointer-events-none ${className}`}
      // its foot under the water: the surface `LOTUS_WATER` under the
      // sign-off's last line, which its container ends level with
      style={{
        width: LOTUS_W * SCALE,
        height: LOTUS_H * SCALE,
        bottom: -(LOTUS_WATER + (afloat ? LOTUS_H - WATER_ROW : 1) * SCALE),
        ...style,
      }}
    >
      <canvas
        ref={ref}
        width={LOTUS_W}
        height={LOTUS_H}
        // the footer's pond finds it by this, to meet its foot (`FooterPond`)
        data-pond-lotus=""
        className="block h-full w-full [image-rendering:pixelated]"
      />
      {/* the stem, on down to the bottom of the screen (the pinned stage
          clips it there) — not under reduced motion, where nothing moves
          and the art's own stem already reaches into the water */}
      {!reduced && afloat && (
        <div
          className="absolute top-full"
          style={{
            left: STEM_COL * SCALE,
            width: 2 * SCALE,
            height: "100vh",
            background: `linear-gradient(to right, ${b} 50%, ${c} 50%)`,
          }}
        />
      )}
    </div>
  );
}

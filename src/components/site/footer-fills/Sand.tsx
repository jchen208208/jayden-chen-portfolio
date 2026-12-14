"use client";

import { useEffect, useRef } from "react";
import { PX } from "@/components/resume/pixel";
import { lettersRgb, onThemeChange } from "@/components/desk/pixel/themeRgb";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { mulberry32 } from "@/lib/svg";
import { SHADE_LETTERS, SandBox } from "./art/sand";
import type { Area } from "./art/common";
import { BothGutters, useInView } from "./gutter";

/**
 * The footer's fill as falling sand (`art/sand`), on a canvas a pixel to the
 * grain, scaled up crisp. The streams pour once the footer's in view and the
 * dunes build; the pointer kicks grains up and away, and they slide back
 * down. The loop rests once nothing's moving, and the gutters empty again
 * once the footer's gone from the screen, ready to pour next time. Under
 * reduced motion the dunes are simply there, still.
 *
 * Canvas can't read CSS variables, so the light's shades are read off
 * `<html>` (`themeRgb`), and again whenever the theme bar swaps them.
 */
export default function Sand() {
  return <BothGutters interactive>{(area) => <SandSide area={area} />}</BothGutters>;
}

/** frames with nothing moving before the loop rests */
const REST_AFTER = 20;

const palette = () => lettersRgb(SHADE_LETTERS);

function SandSide({ area }: { area: Area }) {
  const { cols, rows, side } = area;
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();
  const [viewRef, inView] = useInView(0.5);
  const kickAt = useRef<((x: number, y: number) => void) | null>(null);

  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const box = new SandBox({ cols, rows, side }, mulberry32(side === "left" ? 3 : 4));
    const img = ctx.createImageData(cols, rows);
    let colours = palette();
    const draw = () => {
      const d = img.data;
      for (let i = 0; i < box.cells.length; i++) {
        const g = box.cells[i];
        const o = i * 4;
        if (!g) {
          d[o + 3] = 0;
          continue;
        }
        const [r, gg, b] = colours[g];
        d[o] = r;
        d[o + 1] = gg;
        d[o + 2] = b;
        d[o + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    };
    const stopTheme = onThemeChange(() => {
      colours = palette();
      draw();
    });

    if (reduced) {
      box.settle();
      draw();
      return stopTheme;
    }
    if (!inView) {
      box.reset();
      draw();
      return stopTheme;
    }

    box.reset();
    let raf = 0;
    let still = 0;
    const tick = () => {
      box.pour();
      const moved = box.step();
      draw();
      still = moved || box.pouring ? 0 : still + 1;
      raf = still < REST_AFTER ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      still = 0;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    kickAt.current = (x, y) => {
      if (box.kick(x, y)) wake();
    };
    wake();
    return () => {
      cancelAnimationFrame(raf);
      kickAt.current = null;
      stopTheme();
    };
  }, [cols, rows, side, reduced, inView]);

  return (
    <div ref={viewRef} className="absolute inset-0">
      <canvas
        ref={canvas}
        width={cols}
        height={rows}
        className="absolute top-0 left-0 [image-rendering:pixelated]"
        style={{ width: cols * PX, height: rows * PX }}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          kickAt.current?.((e.clientX - r.left) / PX, (e.clientY - r.top) / PX);
        }}
      />
    </div>
  );
}

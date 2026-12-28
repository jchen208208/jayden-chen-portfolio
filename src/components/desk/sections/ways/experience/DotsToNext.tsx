"use client";

import { useCallback, useRef } from "react";
import { EXPERIENCE } from "@/lib/site";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { RoleShot } from "../../experience";
import { LEVELS, STEP } from "../../panorama";
import { onRelight, share } from "../../passage/stage";
import { Board, Row } from "../../scroll/Board";
import { Pinned, type Player } from "../../scroll/Pinned";
import { scrollerOf } from "../../scroll/scrolled";
import { placeAtTop, useOnward } from "../onward";
import { PAGE, lab } from "./lab";
import { crossing, cut, glow, type Dot } from "./skylines";
import "../onward.css";

/**
 * Development only: at the end of a role's page its picture breaks up into the
 * skyline's dots, and they gather again as the next one's, where that page has
 * it. Then that's the page it is.
 */

const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
/** about how much of a picture's dots, whether it's a dark one or a light one */
const EVEN = 0.42;

/** a picture in dots, in a box of the window's */
function dotted(img: HTMLImageElement | null, box: { x: number; y: number; w: number; h: number }): Dot[] {
  const [cols, rows] = [Math.floor(box.w / STEP), Math.floor(box.h / STEP)];
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [cols, rows];
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx || !cols || !rows) return [];
  if (img?.naturalWidth) {
    const k = Math.max(cols / img.naturalWidth, rows / img.naturalHeight);
    const [w, h] = [img.naturalWidth * k, img.naturalHeight * k];
    ctx.drawImage(img, (cols - w) / 2, (rows - h) / 2, w, h);
  } else {
    // (one that's still to come)
    ctx.fillStyle = "#666";
    ctx.fillRect(0, 0, cols, rows);
  }
  const { data } = ctx.getImageData(0, 0, cols, rows);
  const light = Array.from({ length: cols * rows }, (_, i) => (data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11) / 255);
  const mean = Math.min(0.92, Math.max(0.04, light.reduce((sum, v) => sum + v, 0) / light.length));
  const bend = Math.log(EVEN) / Math.log(mean);
  const dots: Dot[] = [];
  light.forEach((v, i) => {
    const [col, row] = [i % cols, Math.floor(i / cols)];
    const lit = v ** bend;
    if (lit > (BAYER[(row % 8) * 8 + (col % 8)] + 0.5) / 64) dots.push({ x: box.x + (col + 0.5) * STEP, y: box.y + (row + 0.5) * STEP, level: Math.min(LEVELS - 1, Math.floor(lit * LEVELS)) });
  });
  return dots;
}

export function DotsToNext({ index }: { index: number }) {
  const { page } = lab.use();
  const reduced = usePrefersReducedMotion();
  const [role, next] = [EXPERIENCE[index], EXPERIENCE[index + 1]];
  const ref = useRef<HTMLDivElement>(null);
  const on = page === "dots" && !reduced && !!next;
  const go = useOnward(on ? `/experience/${next.slug}` : null, ref);

  const begin = useCallback(
    (stage: HTMLElement): Player => {
      const scroller = scrollerOf(stage)!;
      const [ghost, back, hint, words] = [".onward-page", ".onward-back", ".onward-hint", ".onward-words"].map((one) => stage.querySelector<HTMLElement>(one)!);
      const shots = [...stage.querySelectorAll<HTMLElement>(".onward-shots > *")];
      const canvas = stage.querySelector("canvas")!;
      const [hero, heading] = [scroller.querySelector<HTMLElement>("article > div:first-child")!, scroller.querySelector<HTMLElement>("button.section-title")!];
      let view: ReturnType<typeof cut> = null;
      let draw: ReturnType<typeof crossing> | null = null;
      let last = 0;
      const make = () => {
        view = cut(canvas);
        if (!view) return;
        const at = stage.getBoundingClientRect();
        const [a, b] = shots.map((shot) => {
          const box = shot.querySelector(".xp-frame")!.getBoundingClientRect();
          return dotted(shot.querySelector("img"), { x: box.left - at.left, y: box.top - at.top, w: box.width, h: box.height });
        });
        draw = crossing(a, b, view.w);
      };
      const play = (p: number) => {
        last = p;
        const breaks = share(p, 0.04, 0.16);
        const made = share(p, 0.82, 0.95);
        shots[0].style.opacity = String(1 - breaks);
        shots[1].style.opacity = String(made);
        words.style.opacity = back.style.opacity = String(share(p, 0.8, 0.95));
        hint.style.opacity = String(1 - share(p, 0.02, 0.2));
        if (view) {
          const { ctx, w, h } = view;
          ctx.clearRect(0, 0, w, h);
          ctx.fillStyle = glow();
          const seen = Math.min(1, breaks * 1.4) * (1 - made);
          if (seen > 0) draw?.(ctx, share(p, 0.12, 0.84), h, seen);
        }
        if (p >= 1) go();
      };
      const imgs = [...stage.querySelectorAll("img")];
      const loaded = () => {
        make();
        play(last);
      };
      for (const img of imgs) if (!img.complete) img.addEventListener("load", loaded);
      const unlight = onRelight(() => play(last));
      return {
        size() {
          const at = placeAtTop(hero, scroller);
          ghost.style.cssText = `left:${at.x}px;top:${at.y}px;width:${at.w}px`;
          const b = placeAtTop(heading, scroller);
          back.style.cssText = `left:${b.x}px;top:${b.y}px`;
          hint.style.top = `${b.y + 8}px`;
          make();
        },
        play,
        remove() {
          unlight();
          for (const img of imgs) img.removeEventListener("load", loaded);
        },
      };
    },
    [go],
  );

  const meta = next && [next.project, next.place].filter(Boolean).join(" · ");
  return (
    <div ref={ref}>
      {on && (
        <Pinned screens={1.3} begin={begin} label={`Next role: ${next.role}`} className="onward">
          <p className="onward-hint">Next role ↓</p>
          <p aria-hidden className="onward-back skills-heading section-title text-left text-[clamp(1.5rem,5vw,2.25rem)] uppercase leading-none">
            ← Experience
          </p>
          <div aria-hidden inert className="onward-page font-mono">
            <div className="onward-shots pt-10">
              <div className="xp-lit">
                <RoleShot role={role} index={index} sizes="(min-width: 768px) 46rem, 100vw" eager />
              </div>
              <div>
                <RoleShot role={next} index={index + 1} sizes="(min-width: 768px) 46rem, 100vw" eager />
              </div>
            </div>
            <div className="onward-words flex flex-col gap-3">
              <p className="font-title text-[clamp(1.75rem,5vw,2.75rem)] uppercase leading-tight tracking-wide">{next.role}</p>
              {meta && <p className="text-sm text-white/70">{meta}</p>}
              <p className="font-screen text-2xl uppercase leading-none text-[var(--glow)]">
                {next.start} – {next.end}
              </p>
            </div>
          </div>
          <canvas aria-hidden />
        </Pinned>
      )}
      <Board>
        <Row label="The end of the page" options={PAGE} on={page} onPick={(id) => lab.pick({ page: id as keyof typeof PAGE })} />
      </Board>
    </div>
  );
}

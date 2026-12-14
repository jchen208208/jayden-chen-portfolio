"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { PX } from "@/components/resume/pixel";
import { LOTUS_STEM } from "@/components/desk/LotusBloom";
import { lettersRgb, onThemeChange } from "@/components/desk/pixel/themeRgb";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { DESK_SCROLL } from "@/lib/deskScroll";
import { mulberry32 } from "@/lib/svg";
import { useSize } from "../footerShared";
import { fieldOf, type PondGeometry, type SimSpec } from "./art/field";
import { useInView } from "./gutter";

/**
 * A footer fill that runs right across the footer (`art/field`): a canvas a
 * pixel to the art pixel, scaled up crisp, behind the text — which is
 * placed after it in the page, so it paints over it. The sim's stepped at
 * its own rate while the footer's on screen, and started afresh (warmed up,
 * so it arrives already going) each time the footer comes back into view.
 *
 * Each shade's drawn at its spot's `dim`: full in the gutters, turned down
 * behind the text. The pointer's followed over the whole page, so it reaches
 * the fill behind the text without getting in the way of the links. Under
 * reduced motion the fill's simply there, still.
 *
 * The pond (a spec with `pond`) reaches further: up out of the footer to the
 * foot of the lotus's pads beside the sign-off — its water's surface — and
 * down over the bottom bar to the footer's foot, so the whole bottom of the
 * page is the pond (`usePondPlace`). Its grid's set to the lotus's own, so
 * the two meet pixel for pixel; it tells the lotus how it's being seen
 * (`<html data-pond>`), and follows the lotus's bloom (`data-bloom`) so the
 * lotus it draws itself, seen from above, opens with it.
 *
 * Canvas can't read CSS variables, so the light's shades are read off
 * `<html>` (`themeRgb`), and again whenever the theme bar swaps them.
 */
export default function SimLayer({ spec }: { spec: SimSpec }) {
  const [ref, inView] = useInView(0.3);
  const size = useSize(ref);
  const place = usePondPlace(ref, spec.pond?.above);
  const field = useMemo(() => {
    if (!size || size.w <= 0 || size.h <= 0 || (spec.pond && !place)) return null;
    // shifted left to the lotus's grid, so a column wider to still reach
    // the right edge
    return fieldOf(size.w + (place?.shift ?? 0), size.h, place?.geometry);
  }, [size, place, spec.pond]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();
  usePondView(spec.pond?.view);

  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!field || !cv || !ctx || field.rows < 1) return;
    if (!inView && !reduced) return;

    const sim = spec.make(field, mulberry32(11));
    // the lotus's bloom, for a pond's own lotus to keep pace with
    const lotus = spec.pond ? document.querySelector<HTMLElement>("[data-pond-lotus]") : null;
    const bloom = () => {
      if (lotus && sim.bloom) sim.bloom(Number(lotus.dataset.bloom ?? 1));
    };
    bloom();
    for (let i = 0; i < spec.warm; i++) sim.tick();

    const { cols, rows, dim, dimRow } = field;
    // each spot's brightness: its column's `dim`, as far as its row is
    // level with the text
    const bright = new Float32Array(cols * rows);
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) bright[r * cols + c] = 1 - (1 - dim[c]) * dimRow[r];
    const img = ctx.createImageData(cols, rows);
    let rgb = lettersRgb(spec.letters);
    const draw = () => {
      const d = img.data;
      const cells = sim.cells;
      for (let i = 0; i < cells.length; i++) {
        const s = cells[i];
        const o = i * 4;
        if (!s) {
          d[o + 3] = 0;
          continue;
        }
        const c = rgb[s];
        const k = bright[i];
        d[o] = c[0] * k;
        d[o + 1] = c[1] * k;
        d[o + 2] = c[2] * k;
        d[o + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    };
    draw();
    const stopTheme = onThemeChange(() => {
      rgb = lettersRgb(spec.letters);
      draw();
    });
    if (reduced) return stopTheme;

    // the pointer, in art pixels, and how far it's come since last seen
    let last: { x: number; y: number } | null = null;
    const onMove = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      const x = (e.clientX - r.left) / PX;
      const y = (e.clientY - r.top) / PX;
      if (x < 0 || y < 0 || x >= cols || y >= rows) {
        if (last) onLeave();
        return;
      }
      sim.pointer?.({ x, y, dx: last ? x - last.x : 0, dy: last ? y - last.y : 0 });
      last = { x, y };
    };
    const onLeave = () => {
      last = null;
      sim.pointer?.(null);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);

    // stepped at the sim's own rate, however fast the screen refreshes
    const step = 1000 / spec.hz;
    let raf = 0;
    let then = performance.now();
    let owed = 0;
    const frame = (now: number) => {
      owed = Math.min(owed + now - then, step * 4);
      then = now;
      let ran = 0;
      bloom();
      for (; owed >= step; owed -= step, ran++) sim.tick();
      if (ran) draw();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      stopTheme();
    };
  }, [field, spec, reduced, inView]);

  return (
    <div
      ref={ref}
      aria-hidden
      className={`pointer-events-none absolute hidden overflow-hidden xl:block ${place ? "inset-x-0" : "inset-0"}`}
      style={place ? { top: -place.top, bottom: -place.bottom } : undefined}
    >
      {field && (
        <canvas
          ref={canvas}
          width={field.cols}
          height={field.rows}
          className="absolute top-0 [image-rendering:pixelated]"
          style={{ left: -(place?.shift ?? 0), width: field.cols * PX, height: field.rows * PX }}
        />
      )}
    </div>
  );
}

/** for a pond, marks `<html data-pond>` with how it's seen while it's up,
 *  for the lotus to go along with it (`LotusBloom`) */
function usePondView(view: "top" | "side" | undefined) {
  useEffect(() => {
    if (!view) return;
    const html = document.documentElement;
    html.dataset.pond = view;
    return () => {
      if (html.dataset.pond === view) delete html.dataset.pond;
    };
  }, [view]);
}

/** how far (px) the pond reaches past the fill's own box — up above the
 *  footer's top, down below its bottom — how far (px, under one art pixel)
 *  its grid's shifted left to line up with the lotus's, and where things
 *  sit in it */
type Place = { top: number; bottom: number; shift: number; geometry: PondGeometry };

const samePlace = (a: Place | null, b: Place) => !!a && JSON.stringify(a) === JSON.stringify(b);

/**
 * Where the pond goes, for a fill with `above` rows over its water (none for
 * anything but the pond): measured off the page, again on every resize.
 *
 * Its surface is the foot of the lotus's pads — where they *settle*, once
 * the desk's move is over. Till then the sign-off is still rising into
 * place (its section's own transform) and the stage it's on is pinned while
 * the footer scrolls up toward it, so where they'll meet is worked out from
 * how much of the move is left; past it, the two scroll together.
 */
function usePondPlace(ref: RefObject<HTMLDivElement | null>, above: number | undefined) {
  const [place, setPlace] = useState<Place | null>(null);
  useEffect(() => {
    const host = ref.current?.parentElement;
    const footer = host?.closest("footer");
    if (above === undefined || !host || !footer) return;
    let raf = 0;
    const measure = () => {
      raf = 0;
      const next = measurePond(host, footer, above);
      setPlace((p) => (samePlace(p, next) ? p : next));
    };
    const later = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    later();
    const ro = new ResizeObserver(later);
    ro.observe(footer);
    const lotus = document.querySelector("[data-pond-lotus]");
    if (lotus) ro.observe(lotus);
    window.addEventListener("resize", later);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", later);
    };
  }, [ref, above]);
  return above === undefined ? null : place;
}

function measurePond(host: HTMLElement, footer: HTMLElement, above: number): Place {
  const box = host.getBoundingClientRect();
  // the bottom bar, below the fill's own box
  const bottom = Math.max(0, footer.offsetHeight - (host.offsetTop + host.offsetHeight));
  let gap = 0;
  let shift = 0;
  let lotus: number | null = null;
  let words: PondGeometry["words"] = null;
  const art = document.querySelector<HTMLElement>("[data-pond-lotus]");
  if (art?.offsetParent) {
    const pads = art.getBoundingClientRect();
    const section = art.closest("section");
    // what's left of the sign-off's rise, in screen px…
    let rise = 0;
    const t = section ? getComputedStyle(section).transform : "none";
    if (section && t && t !== "none") {
      const scale = section.offsetHeight ? section.getBoundingClientRect().height / section.offsetHeight : 1;
      rise = new DOMMatrixReadOnly(t).m42 * scale;
    }
    // …and of the footer's scroll up toward the pinned stage
    const left = document.querySelector(".desk-runway")
      ? Math.max(0, window.innerHeight * DESK_SCROLL - window.scrollY)
      : 0;
    gap = Math.max(0, Math.round(box.top - left - (pads.bottom - rise)));
    // the grid shifted left to put a column's edge on the lotus's
    const into = pads.left - box.left;
    shift = Math.round((((PX - (into % PX)) % PX) + PX) % PX * 100) / 100;
    lotus = Math.floor((into + shift + pads.width * LOTUS_STEM) / PX);
    // the sign-off's words, where they'll settle, in the pond's grid
    const layerTop = box.top - left - (gap + above * PX);
    for (const el of section?.querySelectorAll("h2, p") ?? []) {
      const r = el.getBoundingClientRect();
      const l = Math.floor((r.left - box.left + shift) / PX);
      const rt = Math.ceil((r.right - box.left + shift) / PX);
      const b = Math.ceil((r.bottom - rise - layerTop) / PX);
      words = words
        ? { left: Math.min(words.left, l), right: Math.max(words.right, rt), bottom: Math.max(words.bottom, b) }
        : { left: l, right: rt, bottom: b };
    }
  }
  const top = gap + above * PX;
  const text = host.querySelector(".footer-content > div")?.getBoundingClientRect();
  return {
    top,
    bottom,
    shift,
    geometry: {
      surface: above,
      lotus,
      words,
      textTop: text ? Math.floor((text.top - box.top + top) / PX) : 0,
      textBottom: text ? Math.ceil((text.bottom - box.top + top) / PX) : 0,
    },
  };
}

"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { PX } from "@/components/resume/pixel";
import { LOTUS_STEM, LOTUS_SURFACE } from "@/components/desk/LotusBloom";
import { lettersRgb, onThemeChange } from "@/components/desk/pixel/themeRgb";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { DESK_SCROLL } from "@/lib/deskScroll";
import { mulberry32 } from "@/lib/svg";
import { fieldOf, type PondGeometry } from "./field";
import { LETTERS } from "./paint";
import { ABOVE, HZ, Pond, WARM } from "./pond";

/**
 * What fills the footer: the whole bottom of the page as the lotus's pond,
 * cut through from the side (`pond.ts`) — reaching up out of the footer to
 * its water's surface, where the lotus beside the sign-off stands in it
 * (`LOTUS_SURFACE`), and down over the bottom bar to the page's foot
 * (`usePondPlace`). Its grid's set to the lotus's own, so the lotus's stem
 * runs on down into the water pixel for pixel.
 *
 * A canvas a pixel to the art pixel, scaled up crisp, behind the footer's
 * text — which comes after it in the page, so it paints over it. The pond's
 * stepped at its own rate while the footer's on screen, and started afresh
 * (run on a little first, so it arrives already going) each time the footer
 * comes back into view. Each shade's drawn at its spot's `dim` (`field.ts`):
 * full in the gutters, turned down behind the text. The pointer's followed
 * over the whole page, so it reaches the koi behind the text without getting
 * in the way of the links. Under reduced motion the pond's simply there,
 * still.
 *
 * Canvas can't read CSS variables, so the light's shades are read off
 * `<html>` (`themeRgb`), and again whenever the theme bar swaps them.
 */
export default function FooterPond() {
  const [ref, inView] = useInView(0.3);
  const size = useSize(ref);
  const place = usePondPlace(ref);
  const field = useMemo(() => {
    if (!size || !place || size.w <= 0 || size.h <= 0) return null;
    // shifted left onto the lotus's grid, so a column wider to still reach
    // the right edge
    return fieldOf(size.w + place.shift, size.h, place.geometry);
  }, [size, place]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!field || !cv || !ctx || field.rows < 1) return;
    if (!inView && !reduced) return;

    const pond = new Pond(field, mulberry32(11));
    for (let i = 0; i < WARM; i++) pond.tick();

    const { cols, rows, dim, dimRow } = field;
    // each spot's brightness: its column's `dim`, as far as its row is
    // level with the text
    const bright = new Float32Array(cols * rows);
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) bright[r * cols + c] = 1 - (1 - dim[c]) * dimRow[r];
    const img = ctx.createImageData(cols, rows);
    let rgb = lettersRgb(LETTERS);
    const draw = () => {
      const d = img.data;
      const cells = pond.cells;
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
      rgb = lettersRgb(LETTERS);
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
      pond.pointer({ x, y, dx: last ? x - last.x : 0, dy: last ? y - last.y : 0 });
      last = { x, y };
    };
    const onLeave = () => {
      last = null;
      pond.pointer(null);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);

    // stepped at the pond's own rate, however fast the screen refreshes
    const step = 1000 / HZ;
    let raf = 0;
    let then = performance.now();
    let owed = 0;
    const frame = (now: number) => {
      owed = Math.min(owed + now - then, step * 4);
      then = now;
      let ran = 0;
      for (; owed >= step; owed -= step, ran++) pond.tick();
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
  }, [field, reduced, inView]);

  return (
    <div
      ref={ref}
      aria-hidden
      className={`pointer-events-none absolute hidden overflow-hidden xl:block ${place ? "inset-x-0" : "inset-0"}`}
      style={place ? { top: -place.top, bottom: -place.bottom } : undefined}
    >
      {field && place && (
        <canvas
          ref={canvas}
          width={field.cols}
          height={field.rows}
          className="absolute top-0 [image-rendering:pixelated]"
          style={{ left: -place.shift, width: field.cols * PX, height: field.rows * PX }}
        />
      )}
    </div>
  );
}

/**
 * Whether the pond's in view: on once at least `share` of it shows, off
 * again only once it's gone from the screen altogether — so it starts up
 * when the footer arrives, and resets for next time once it's left.
 */
function useInView(share: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= share) setInView(true);
        else if (!entry.isIntersecting) setInView(false);
      },
      { threshold: [0, share] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [share]);
  return [ref, inView] as const;
}

/** the size of `ref`'s element, kept up to date as it resizes */
function useSize(ref: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      const w = Math.round(r.width);
      const h = Math.round(r.height);
      setSize((s) => (s && s.w === w && s.h === h ? s : { w, h }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

/** how far (px) the pond reaches past the footer's own fill area — up above
 *  the footer's top, down below its bottom — how far (px, under one art
 *  pixel) its grid's shifted left to line up with the lotus's, and where
 *  things sit in it */
type Place = { top: number; bottom: number; shift: number; geometry: PondGeometry };

const samePlace = (a: Place | null, b: Place) => !!a && JSON.stringify(a) === JSON.stringify(b);

/**
 * Where the pond goes: measured off the page, again on every resize.
 *
 * Its surface is where the lotus beside the sign-off meets the water
 * (`LOTUS_SURFACE`) — where it *settles*, once the desk's move is over. Till then the sign-off is still
 * rising into place (its section's own transform) and the stage it's on is
 * pinned while the footer scrolls up toward it, so where they'll meet is
 * worked out from how much of the move is left; past it, the two scroll
 * together.
 */
function usePondPlace(ref: RefObject<HTMLDivElement | null>) {
  const [place, setPlace] = useState<Place | null>(null);
  useEffect(() => {
    const host = ref.current?.parentElement;
    const footer = host?.closest("footer");
    if (!host || !footer) return;
    let raf = 0;
    const measure = () => {
      raf = 0;
      const next = measurePond(host, footer);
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
  }, [ref]);
  return place;
}

function measurePond(host: HTMLElement, footer: HTMLElement): Place {
  const box = host.getBoundingClientRect();
  // the bottom bar, below the fill area
  const bottom = Math.max(0, footer.offsetHeight - (host.offsetTop + host.offsetHeight));
  let gap = 0;
  let shift = 0;
  let lotus: number | null = null;
  let words: PondGeometry["words"] = null;
  const art = document.querySelector<HTMLElement>("[data-pond-lotus]");
  if (art?.offsetParent) {
    const foot = art.getBoundingClientRect();
    const section = art.closest("section");
    // the sign-off's scale on screen (under 1 where a phone shrinks the desk
    // to fit), and what's left of its rise, in screen px…
    const scale = section?.offsetHeight ? section.getBoundingClientRect().height / section.offsetHeight : 1;
    let rise = 0;
    const t = section ? getComputedStyle(section).transform : "none";
    if (section && t && t !== "none") rise = new DOMMatrixReadOnly(t).m42 * scale;
    // …and of the footer's scroll up toward the pinned stage
    const left = document.querySelector(".desk-runway")
      ? Math.max(0, window.innerHeight * DESK_SCROLL - window.scrollY)
      : 0;
    const water = foot.top + foot.height * LOTUS_SURFACE;
    gap = Math.max(0, Math.round(box.top - left - (water - rise)));
    // the grid shifted left to put a column's edge on the lotus's
    const into = foot.left - box.left;
    shift = Math.round((((PX - (into % PX)) % PX) + PX) % PX * 100) / 100;
    lotus = Math.floor((into + shift + foot.width * LOTUS_STEM) / PX);
    // the sign-off's words, where they'll settle, in the pond's grid
    const layerTop = box.top - left - (gap + ABOVE * PX);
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
  const top = gap + ABOVE * PX;
  const text = host.querySelector(".footer-content > div")?.getBoundingClientRect();
  return {
    top,
    bottom,
    shift,
    geometry: {
      surface: ABOVE,
      lotus,
      words,
      textTop: text ? Math.floor((text.top - box.top + top) / PX) : 0,
      textBottom: text ? Math.ceil((text.bottom - box.top + top) / PX) : 0,
    },
  };
}

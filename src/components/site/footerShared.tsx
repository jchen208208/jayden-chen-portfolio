"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

/**
 * What the footer's fills share (`FooterFill` picks one): the sizes of the
 * areas they fill, measuring an area, and the drift that carries each piece
 * into place as the footer scrolls in.
 */

/** a gutter's pattern width, in px — enough for the gutter on a ~2600px screen */
export const GUTTER_W = 720;
/** the text's width (`max-w-6xl` less its `px-6` padding: 72rem − 3rem), in
 *  px, and the middle pattern's — a touch wider, to cover it */
export const TEXT_W = 1104;
export const MIDDLE_W = 1120;
/** every pattern's height, in px */
export const PATTERN_H = 480;
/** everywhere, the odds fall to none at the area's top and bottom, over
 *  this far (px) */
export const FADE_H = 44;
/** the room a filled piece always leaves to its area's edges, in px */
export const CLEAR = 6;

/** as the footer scrolls in, how far (px) a piece at the screen's edge
 *  starts above its place (`FooterDrift`). It all plays out over the
 *  footer's ~300px of scroll, so it has to be this big to read — 60 went
 *  unnoticed… */
export const DRIFT_MAX = 100;
/** …a piece beside the text, this share of that (and less toward the
 *  footer's middle)… */
export const DRIFT_TEXT = 0.4;
/** …each varied by up to this share, so neighbours drift apart */
const DRIFT_JITTER = 0.4;
/** how long (s) a piece takes to catch up with the scroll — between these,
 *  piece to piece — so it keeps gliding after a fast scroll stops */
const DRIFT_SETTLE = [0.6, 1.2] as const;

export const r2 = (v: number) => Math.round(v * 100) / 100;

/** eases 0 → 1 with a slow start and finish */
export function smooth(t: number) {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
}

/** the size of `ref`'s element, kept up to date as it resizes */
export function useSize(ref: RefObject<HTMLElement | null>) {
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

/** a steady 0–1 for a piece, from where it sits (`a`, `b`) — so each drifts
 *  by its own amount without drawing on (and so reshuffling) seeded dice */
export function jitterOf(a: number, b: number) {
  const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/** how far (px) a piece starts above its place: `reach` (0–1, its share of
 *  the full drift), varied a little piece to piece by its `jitter` */
export const driftOf = (jitter: number, reach: number) =>
  r2(DRIFT_MAX * reach * (1 - DRIFT_JITTER + DRIFT_JITTER * jitter));

/** a piece's drift as a style — it reads the footer's `--drift` (1 → 0 as
 *  the footer scrolls in; set by `FooterDrift`), so one variable moves them
 *  all, each by its own amount. Each also eases after it over its own
 *  `DRIFT_SETTLE` time, so a fast scroll doesn't snap them into place: they
 *  keep floating there, one after another, after the page has stopped. */
export const driftStyle = (px: number, jitter: number) => {
  const [lo, hi] = DRIFT_SETTLE;
  const settle = r2(lo + (hi - lo) * jitter);
  return {
    transform: `translateY(calc(var(--drift, 0) * ${-px}px))`,
    transition: `transform ${settle}s cubic-bezier(0.22, 1, 0.36, 1)`,
  };
};

/**
 * Drives the drift. As the footer scrolls into view — from its top entering
 * at the bottom of the screen to the page's end — it writes how far the
 * footer still has to come (1 → 0, eased out: falling fastest as the footer
 * appears, settling gently at the end) to `--drift` on the footer. Each
 * piece starts that share of its own drift above its place, so the pieces
 * lag behind the scroll — hardest just as they come into view — each at its
 * own speed, and the footer catches them up until all of them land together
 * as the page bottoms out. Lenis (`SmoothScroll`) smooths the scroll it
 * reads, and each piece eases after it (`DRIFT_SETTLE`), so the drift glides
 * even after a fast flick. Held still under `prefers-reduced-motion`.
 */
export function FooterDrift() {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const footer = ref.current?.closest("footer");
    if (!footer) return;
    if (reduced) {
      footer.style.setProperty("--drift", "0");
      return;
    }
    let raf = 0;
    const apply = () => {
      raf = 0;
      const r = footer.getBoundingClientRect();
      const come = Math.min(1, Math.max(0, (window.innerHeight - r.top) / r.height));
      footer.style.setProperty("--drift", ((1 - come) ** 2).toFixed(4));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [reduced]);

  return <span ref={ref} hidden />;
}

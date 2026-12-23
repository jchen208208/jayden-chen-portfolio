"use client";

import { useEffect, useRef, useState } from "react";
import { LOTUS_WATER } from "@/components/desk/LotusBloom";
import { lettersRgb, onThemeChange } from "@/components/desk/pixel/themeRgb";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { DESK_SCROLL } from "@/lib/deskScroll";
import { mulberry32 } from "@/lib/svg";
import { LETTERS } from "../pond/paint";
import type { SceneId, WordsId } from "./choice";
import { Line } from "./scenes/line";
import { Machine } from "./scenes/machine";
import { Wiring } from "./scenes/wiring";
import { brightness, HZ, PX, WARM, type Box, type SceneMaker, type Stage } from "./stage";

const MAKERS: Record<Exclude<SceneId, "pond">, SceneMaker> = { machine: Machine, line: Line, wiring: Wiring };

/**
 * What fills the footer: one pixel-art scene the whole width of the page,
 * from under the sign-off's last line to the page's foot, behind the
 * footer's words. A canvas a pixel to the art pixel, scaled up crisp.
 *
 * The words are measured off the page and handed to the scene (`Stage`), so
 * it can be laid out round them, and whatever still passes behind them is
 * turned right down (`brightness`). The scene's stepped at its own rate
 * while the footer's on screen. Under reduced motion it's simply there,
 * still. Canvas can't read CSS variables, so the light's shades are read
 * off `<html>` (`themeRgb`), and again whenever the theme bar swaps them.
 */
export default function SceneLayer({ scene, words }: { scene: Exclude<SceneId, "pond">; words: WordsId }) {
  const ref = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const reduced = usePrefersReducedMotion();

  // measured again on every resize, once the fonts are in, and whenever the
  // words' treatment is swapped
  useEffect(() => {
    const footer = ref.current?.closest("footer");
    if (!footer) return;
    let raf = 0;
    const measure = () => {
      raf = 0;
      const next = measureStage(footer);
      setPlace((p) => (JSON.stringify(p) === JSON.stringify(next) ? p : next));
    };
    const later = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    later();
    document.fonts.ready.then(later);
    const ro = new ResizeObserver(later);
    ro.observe(footer);
    window.addEventListener("resize", later);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", later);
    };
  }, [words]);

  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    const footer = cv?.closest("footer");
    if (!cv || !ctx || !footer || !place) return;
    const { stage } = place;
    const { cols, rows } = stage;
    const art = new MAKERS[scene](stage, mulberry32(11));
    for (let i = 0; i < WARM; i++) art.tick();

    const bright = brightness(stage);
    const img = ctx.createImageData(cols, rows);
    let rgb = lettersRgb(LETTERS);
    const draw = () => {
      const d = img.data;
      for (let i = 0; i < art.cells.length; i++) {
        const s = art.cells[i];
        const c = rgb[s];
        d[i * 4] = c[0] * bright[i];
        d[i * 4 + 1] = c[1] * bright[i];
        d[i * 4 + 2] = c[2] * bright[i];
        d[i * 4 + 3] = s ? 255 : 0;
      }
      ctx.putImageData(img, 0, 0);
    };
    draw();
    const stopTheme = onThemeChange(() => {
      rgb = lettersRgb(LETTERS);
      draw();
    });
    if (reduced) return stopTheme;

    // the link under the pointer, or else the one holding the focus
    const idOf = (el: EventTarget | null) =>
      el instanceof Element ? (el.closest<HTMLElement>("[data-link]")?.dataset.link ?? null) : null;
    let over: string | null = null;
    let focus: string | null = null;
    const onOver = (e: PointerEvent) => art.active((over = idOf(e.target)) ?? focus);
    const onOut = () => art.active((over = null) ?? focus);
    const onFocus = (e: FocusEvent) => {
      focus = idOf(e.target);
      art.active(over ?? focus);
    };
    const onBlur = () => art.active(((focus = null), over));
    footer.addEventListener("pointerover", onOver);
    footer.addEventListener("pointerleave", onOut);
    footer.addEventListener("focusin", onFocus);
    footer.addEventListener("focusout", onBlur);

    // the pointer, followed over the whole page so the canvas never gets in
    // the way of the links
    let last: { x: number; y: number } | null = null;
    const onLeave = () => {
      if (last) art.pointer(null);
      last = null;
    };
    const onMove = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      const x = (e.clientX - r.left) / PX;
      const y = (e.clientY - r.top) / PX;
      if (x < 0 || y < 0 || x >= cols || y >= rows) return onLeave();
      art.pointer({ x, y, dx: last ? x - last.x : 0, dy: last ? y - last.y : 0 });
      last = { x, y };
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);

    // stepped at the scene's own rate, however fast the screen refreshes,
    // and only while it's on screen
    const step = 1000 / HZ;
    let raf = 0;
    let then = 0;
    let owed = 0;
    const frame = (now: number) => {
      owed = Math.min(owed + now - then, step * 4);
      then = now;
      let ran = false;
      for (; owed >= step; owed -= step, ran = true) art.tick();
      if (ran) draw();
      raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      if (!entry.isIntersecting) return;
      then = performance.now();
      raf = requestAnimationFrame(frame);
    });
    io.observe(cv);

    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      stopTheme();
      footer.removeEventListener("pointerover", onOver);
      footer.removeEventListener("pointerleave", onOut);
      footer.removeEventListener("focusin", onFocus);
      footer.removeEventListener("focusout", onBlur);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [place, scene, reduced]);

  return (
    <div
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute inset-x-0 bottom-0 hidden overflow-hidden xl:block"
      style={{ top: place ? -place.above : 0 }}
    >
      {place && (
        <canvas
          ref={canvas}
          width={place.stage.cols}
          height={place.stage.rows}
          // the measured stage, for a scratch script to run a scene on
          data-stage={process.env.NODE_ENV === "development" ? JSON.stringify(place.stage) : undefined}
          className="absolute top-0 left-0 max-w-none [image-rendering:pixelated]"
          style={{ width: place.stage.cols * PX, height: place.stage.rows * PX }}
        />
      )}
    </div>
  );
}

/** how far (px) the scene reaches up above the footer's top, and its stage */
type Place = { above: number; stage: Stage };

/**
 * Measured off the page. The scene starts `LOTUS_WATER` under the sign-off's
 * last line — where that *settles*: until the desk's move is over the
 * sign-off is still rising into place (its section's own transform), on a
 * stage that's pinned while the footer scrolls up toward it, so what's left
 * of both is taken off.
 */
function measureStage(footer: HTMLElement): Place | null {
  const box = footer.getBoundingClientRect();
  if (!box.width || !box.height) return null;
  const section = document.querySelector<HTMLElement>('section[aria-labelledby="after-desk"]');
  let above = 0;
  if (section?.offsetParent) {
    const scale = section.offsetHeight ? section.getBoundingClientRect().height / section.offsetHeight : 1;
    const t = getComputedStyle(section).transform;
    const rise = t && t !== "none" ? new DOMMatrixReadOnly(t).m42 * scale : 0;
    const left = document.querySelector(".desk-runway")
      ? Math.max(0, window.innerHeight * DESK_SCROLL - window.scrollY)
      : 0;
    const foot = Math.max(...[...section.querySelectorAll("p")].map((p) => p.getBoundingClientRect().bottom));
    above = Math.max(0, Math.round(box.top - left - (foot - rise + LOTUS_WATER)));
  }
  // laid out from its top edge down, so that's right where it's measured (the
  // lotus's bowl stands on it); the last row may hang past the page's foot,
  // where it's clipped
  const rows = Math.ceil((box.height + above) / PX);
  const cols = Math.ceil(box.width / PX);
  const top = box.top - above;
  const toBox = (r: DOMRect): Box => ({
    x0: Math.floor((r.left - box.left) / PX),
    y0: Math.floor((r.top - top) / PX),
    x1: Math.ceil((r.right - box.left) / PX),
    y1: Math.ceil((r.bottom - top) / PX),
  });

  // every line of words; anything marked `data-box` counts as one whole box
  const words: Box[] = [];
  const walk = document.createTreeWalker(footer, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const el = n.parentElement;
    if (!n.textContent?.trim() || el?.closest("[data-box], [data-footer-board], .sr-only, script, style")) continue;
    range.selectNodeContents(n);
    for (const r of range.getClientRects()) if (r.width > 1) words.push(toBox(r));
  }
  for (const el of footer.querySelectorAll("[data-box]")) words.push(toBox(el.getBoundingClientRect()));
  // the theme bar floats over the page's foot, once it's scrolled right down
  const bar = document.querySelector(".theme-bar")?.getBoundingClientRect();
  if (bar) {
    const y1 = Math.ceil((box.height + above - (window.innerHeight - bar.bottom)) / PX);
    const x0 = Math.floor((bar.left - box.left) / PX);
    words.push({ x0, x1: x0 + Math.ceil(bar.width / PX), y0: y1 - Math.ceil(bar.height / PX), y1 });
  }

  const content = footer.querySelector<HTMLElement>(".footer-content");
  const c = toBox((content ?? footer).getBoundingClientRect());
  const inner = content?.firstElementChild ? toBox(content.firstElementChild.getBoundingClientRect()) : c;
  const links = [...footer.querySelectorAll<HTMLElement>("[data-link]")].map((el) => ({
    id: el.dataset.link ?? "",
    box: toBox(el.getBoundingClientRect()),
  }));
  return {
    above,
    stage: {
      cols,
      rows,
      textL: inner.x0,
      textR: inner.x1,
      textTop: inner.y0,
      textBottom: inner.y1,
      barTop: c.y1,
      words,
      links,
    },
  };
}

/**
 * The colours the footer's canvas paints in, by letter: the desk's greys
 * (`desk/pixel/palette`), and the theme's one light in all its shades. A
 * canvas can't read CSS variables, so the light's are read off `<html>`, and
 * read again whenever the theme bar swaps them (`onThemeChange`).
 */

import { DESK_GREYS } from "@/components/desk/pixel/palette";

export type Rgb = readonly [number, number, number];
export type Colours = Record<string, Rgb>;

/** the light's letters as the sprites' sheets number them (`scripts/cast/pack.py`) */
export const SHEET_LETTERS = "nvwxyzqro";
/** how far apart their numbers are, so a stray rounding can't change one */
export const SHEET_STEP = 20;

/** `#rrggbb` as RGB */
function hex(h: string): Rgb {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [0, 1, 2].map((i) => Math.round(a[i] * (1 - t) + b[i] * t)) as unknown as Rgb;
const BLACK: Rgb = [0, 0, 0];

/** a `#rrggbb` token off `<html>`, or amber's */
function token(name: string, fallback: string): Rgb {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return hex(/^#[0-9a-f]{6}$/i.test(raw) ? raw : fallback);
}

export function readColours(): Colours {
  const pale = token("--glow-pale", "#ffe3b0");
  const glow = token("--glow", "#ffbe5c");
  const deep = token("--glow-deep", "#c18a2e");
  const burnt = token("--glow-burnt", "#b45309");
  return {
    ...Object.fromEntries(Object.entries(DESK_GREYS).map(([l, c]) => [l, hex(c)])),
    n: token("--neon-core", "#fff4e2"),
    v: pale,
    w: mix(pale, glow, 0.5),
    x: glow,
    y: deep,
    z: token("--glow-bronze", "#8f7442"),
    q: mix(deep, BLACK, 0.42),
    r: burnt,
    o: mix(burnt, BLACK, 0.72),
    s: token("--screen-deep", "#1a1106"),
    u: BLACK,
    W: [255, 255, 255],
  };
}

export const css = (c: Rgb, alpha = 1) => `rgb(${c[0]} ${c[1]} ${c[2]} / ${alpha})`;

/** calls `fn` whenever the theme bar swaps the light; returns the unsubscribe */
export function onThemeChange(fn: () => void) {
  const mo = new MutationObserver(fn);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
}

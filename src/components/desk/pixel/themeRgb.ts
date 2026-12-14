/**
 * The theme's light as plain RGB, for the canvases that paint in it (the
 * lotus, the footer's fills). A canvas can't read CSS variables, so
 * the shades are read off `<html>` — and read again whenever the theme bar
 * swaps them (`onThemeChange`).
 */

import { DESK_GREYS } from "./palette";

export type Rgb = [number, number, number];

const FALLBACK: Record<string, Rgb> = {
  "--glow-pale": [0xff, 0xe3, 0xb0],
  "--glow": [0xff, 0xbe, 0x5c],
  "--glow-deep": [0xc1, 0x8a, 0x2e],
  "--glow-bronze": [0x8f, 0x74, 0x42],
};

/** a `#rrggbb` token off `<html>`, as RGB */
export function readToken(name: string): Rgb {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const m = /^#([0-9a-f]{6})$/i.exec(raw);
  if (!m) return FALLBACK[name] ?? [0, 0, 0];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** the light's letters (`desk/pixel/palette.ts`) as RGB: pale → glow → deep
 *  → bronze, and `w` halfway between the first two */
export function readGlow(): Record<"v" | "w" | "x" | "y" | "z", Rgb> {
  const pale = readToken("--glow-pale");
  const glow = readToken("--glow");
  const half: Rgb = [0, 1, 2].map((i) => Math.round((pale[i] + glow[i]) / 2)) as Rgb;
  return { v: pale, w: half, x: glow, y: readToken("--glow-deep"), z: readToken("--glow-bronze") };
}

/** `#rrggbb` as RGB */
export function hexRgb(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** the desk's palette letters as RGB — the light's (`v w x y z`) read off
 *  `<html>`, the greys fixed — `""` as black */
export function lettersRgb(letters: readonly string[]): Rgb[] {
  const glow = readGlow();
  return letters.map((l) =>
    l === "" ? [0, 0, 0] : l in glow ? glow[l as keyof typeof glow] : hexRgb(DESK_GREYS[l as keyof typeof DESK_GREYS]),
  );
}

/** calls `fn` whenever the theme bar swaps the light; returns the unsubscribe */
export function onThemeChange(fn: () => void) {
  const mo = new MutationObserver(fn);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
}

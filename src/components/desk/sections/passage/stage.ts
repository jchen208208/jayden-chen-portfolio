import { DESK_GREYS } from "../../pixel/palette";

/**
 * What the way from the film into the awards is made with (`laurels.ts`): a
 * canvas drawn in art pixels, the desk's colours, and movement. Nothing moves
 * by itself: where the scroll is, is all there is to know.
 */

/** the stage's measurements, px */
export type Box = {
  w: number;
  h: number;
  /** an art pixel: bigger in a phone's window, which is shrunk onto it */
  px: number;
  /** how far the page scrolls from start to end */
  runway: number;
  /** the film's bottom edge, as it starts */
  edge: number;
};

/** art pixels, row by row, each one of the `Inks`: 0's see-through */
export type Raster = { w: number; h: number; pixels: Uint32Array };

/** cuts a canvas to the stage, one of its pixels to an art pixel. Returns what
 *  to draw in, and how to show what's been drawn */
export function cut(canvas: HTMLCanvasElement, { w, h, px }: Box) {
  canvas.width = Math.ceil(w / px);
  canvas.height = Math.ceil(h / px);
  canvas.style.width = `${canvas.width * px}px`;
  canvas.style.height = `${canvas.height * px}px`;
  const ctx = canvas.getContext("2d");
  const image = new ImageData(canvas.width, canvas.height);
  const raster: Raster = { w: canvas.width, h: canvas.height, pixels: new Uint32Array(image.data.buffer) };
  return { raster, show: () => ctx?.putImageData(image, 0, 0) };
}

/* ── colours, for a canvas: it can't read CSS's ────────────────────────────── */

/** a colour for each of the letters in `pixel/palette.ts`, as the one number a
 *  canvas's pixels are kept as */
export type Inks = Record<string, number>;

function packed(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
}

/** the light's own shades */
const LIGHT = { v: "--glow-pale", x: "--glow", y: "--glow-deep", z: "--glow-bronze" };

/** the desk's greys, and the light as the theme has it now */
export function readInks(): Inks {
  const root = getComputedStyle(document.documentElement);
  return Object.fromEntries([
    ...Object.entries(DESK_GREYS).map(([ink, hex]) => [ink, packed(hex)]),
    ...Object.entries(LIGHT).map(([ink, token]) => [ink, packed(root.getPropertyValue(token).trim())]),
  ]);
}

/** calls back whenever the theme's changed; returns how to stop it */
export function onRelight(relight: () => void) {
  const mo = new MutationObserver(relight);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
}

/* ── movement ──────────────────────────────────────────────────────────────── */

export const clamp = (v: number, least: number, most: number) => Math.min(most, Math.max(least, v));
/** how far `p` is from `from` to `to`, kept within 0 to 1 */
export const share = (p: number, from: number, to: number) => clamp((p - from) / (to - from), 0, 1);
/** sets off and settles without a jolt */
export const easeInOut = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;
/** the light coming up, a notch at a time */
export const notches = (t: number, many = 8) => Math.round(clamp(t, 0, 1) * many) / many;

/** where something is that starts out going up at the page's own speed and
 *  slows to a stop at `to`, once the page has scrolled `gone`. (One that's to
 *  go down instead just does, over `least`) */
export function drift(gone: number, from: number, to: number, least: number) {
  const up = from - to;
  if (up * 2 < least) return from - up * easeInOut(clamp(gone / least, 0, 1));
  return to + up * Math.max(0, 1 - gone / (up * 2)) ** 2;
}

/** how far down `home` something is, whatever's moving or scaling the two of
 *  them */
export function downIn(home: HTMLElement, el: HTMLElement) {
  let y = 0;
  for (let at: HTMLElement | null = el; at && at !== home; at = at.offsetParent as HTMLElement | null) y += at.offsetTop;
  return y;
}

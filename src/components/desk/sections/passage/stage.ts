import type { FilmControls } from "../contactSheet";
import { DESK_GREYS } from "../../pixel/palette";

/**
 * What the ways from the film into the awards have in common. `Passage` pins
 * a stage to the window for them, and as the page scrolls on it asks
 * whichever way's in use to draw itself so far through (`Player.play`).
 * Nothing runs by itself: where the scroll is, is all there is to know.
 */

/** the stage's measurements, px */
export type Box = {
  w: number;
  h: number;
  /** an art pixel: bigger in a phone's window, which is shrunk onto it */
  px: number;
  /** how far the page scrolls from start to end */
  runway: number;
  /** the film's top and bottom edges, as it starts */
  reel: { top: number; bottom: number };
  /** the picture of whichever frame's in the middle of the film */
  photo: { x: number; y: number; w: number; h: number };
};

export type Parts = {
  /** where a way in puts its own layers */
  layers: HTMLElement;
  film: HTMLElement;
  awards: HTMLElement;
  /** what the awards are in: their room, their title and their shelf */
  hall: HTMLElement;
  controls: FilmControls;
  /** something it was waiting for has come: it's to be got ready again */
  again: () => void;
};

/** which of the two can be seen, and how the awards look on the way */
export type Showing = {
  film: boolean;
  awards: boolean;
  /** what's to be done to the awards' hall (a CSS transform), if anything */
  moved?: string;
  /** how far the light's come up on them, and on the room they're in: 0 to 1 */
  lit?: number;
  room?: number;
};

export type Player = {
  /** gets it ready for a stage that measures `box`, in this light. That can
   *  take a while, so it's done a bit at a time, from one `yield` to the next */
  ready(box: Box, inks: Inks): Generator<void, void>;
  /** draws it `p` of the way through, 0 to 1 */
  play(p: number): Showing;
  remove(): void;
};

export type Way = {
  /** how much scrolling it takes, in windows */
  screens: number;
  /** what becomes of the film: `held` in the middle of the window till it's
   *  done with, or `passing` out of the top like the rest of the page, over
   *  something that's been under it all along */
  film: "held" | "passing";
  begin(parts: Parts): Player;
};

/** the film's under everything and the awards are on layer 3: a way's own go
 *  between the two, or in front of both */
export const BETWEEN = 2;
export const IN_FRONT = 4;

/** a canvas of a way's own */
export function addLayer(layers: HTMLElement, z: number) {
  const canvas = document.createElement("canvas");
  canvas.className = "passage-layer";
  canvas.style.zIndex = String(z);
  layers.append(canvas);
  return canvas;
}

/** art pixels, row by row, each a `packed` colour: 0's see-through */
export type Raster = { w: number; h: number; pixels: Uint32Array };

/** a layer that's drawn in art pixels: one of the canvas's to each */
export function addPixels(layers: HTMLElement, z: number) {
  const canvas = addLayer(layers, z);
  const ctx = canvas.getContext("2d");
  let image: ImageData | null = null;
  return {
    canvas,
    /** cuts it to the stage's size, and hands over what to draw in */
    fit({ w, h, px }: Box): Raster {
      canvas.width = Math.ceil(w / px);
      canvas.height = Math.ceil(h / px);
      canvas.style.width = `${canvas.width * px}px`;
      canvas.style.height = `${canvas.height * px}px`;
      image = new ImageData(canvas.width, canvas.height);
      return { w: canvas.width, h: canvas.height, pixels: new Uint32Array(image.data.buffer) };
    },
    show() {
      if (image) ctx?.putImageData(image, 0, 0);
    },
  };
}

/** the same, for what's under the film from the start: it's there before any
 *  of this begins, and arrives with the rest of the page */
export function addArt(layers: HTMLElement, z: number) {
  const art = addPixels(layers, z);
  art.canvas.classList.add("about-in");
  art.canvas.style.setProperty("--i", "3");
  return art;
}

/* ── colours, for a canvas: it can't read CSS's ────────────────────────────── */

export type Rgb = readonly [number, number, number];
export type Inks = Record<string, Rgb>;

/** draws a box of art pixels in one ink */
export type Paint = (x: number, y: number, w: number, h: number, ink: string) => void;

export const BLACK: Rgb = [0, 0, 0];
export const parse = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as Rgb;
export const mix = (from: Rgb, to: Rgb, t: number) => from.map((c, i) => Math.round(c + (to[i] - c) * t)) as unknown as Rgb;
export const css = ([r, g, b]: Rgb) => `rgb(${r},${g},${b})`;

/** greys under the desk's darkest, for what's behind everything */
export const DARK_GREYS: Record<string, string> = {
  "0": "#060607",
  "1": "#0e0e11",
  "2": "#131317",
  "3": "#1b1b20",
  "4": "#2a2a31",
};

/** the light's own shades, as `pixel/palette.ts` letters them, and `t` for the
 *  film's base */
const LIGHT = { n: "--neon-core", v: "--glow-pale", x: "--glow", y: "--glow-deep", z: "--glow-bronze", s: "--screen-deep", t: "--screen-bg" };

/** the desk's greys and the darker ones, and the light as the theme has it now */
export function readInks(): Inks {
  const root = getComputedStyle(document.documentElement);
  return Object.fromEntries([
    ...Object.entries({ ...DESK_GREYS, ...DARK_GREYS }).map(([ink, hex]) => [ink, parse(hex)]),
    ...Object.entries(LIGHT).map(([ink, token]) => [ink, parse(root.getPropertyValue(token).trim())]),
  ]);
}

/** calls back whenever the theme's changed; returns how to stop it */
export function onRelight(relight: () => void) {
  const mo = new MutationObserver(relight);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
}

export function painter(ctx: CanvasRenderingContext2D, inks: Inks): Paint {
  const fills = Object.fromEntries(Object.entries(inks).map(([ink, rgb]) => [ink, css(rgb)]));
  return (x, y, w, h, ink) => {
    ctx.fillStyle = fills[ink];
    ctx.fillRect(x, y, w, h);
  };
}

/** a colour as one number, the way a canvas's pixels are kept */
export const packed = ([r, g, b]: Rgb) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;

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

/** where something is in `home`, whatever's moving or scaling the two of them */
export function placeIn(home: HTMLElement, el: HTMLElement) {
  let [x, y] = [0, 0];
  for (let at: HTMLElement | null = el; at && at !== home; at = at.offsetParent as HTMLElement | null) {
    x += at.offsetLeft;
    y += at.offsetTop;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

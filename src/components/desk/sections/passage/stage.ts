import type { FilmControls } from "../contactSheet";
import { DESK_GREYS } from "../../pixel/palette";
import type { Paint } from "./people";

/**
 * What the ways from the film into the awards have in common. `Passage` pins
 * both to the window, one over the other, and as the page scrolls on it asks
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
  /** the film's top and bottom edges */
  reel: { top: number; bottom: number };
  /** the picture of whichever frame's in the middle of the film */
  photo: { x: number; y: number; w: number; h: number };
};

export type Parts = {
  /** where a way in puts its own layers */
  layers: HTMLElement;
  film: HTMLElement;
  awards: HTMLElement;
  controls: FilmControls;
  /** something it was waiting for has come: it's to be got ready again */
  again: () => void;
};

/** which of the two can be seen, and what's to be done to the awards' room (a
 *  CSS transform), if anything */
export type Showing = { film: boolean; awards: boolean; moved?: string };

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
  begin(parts: Parts): Player;
};

/** the film is on layer 1 and the awards on 3: a way's own go between them, or
 *  in front of both */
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

/* ── colours, for a canvas: it can't read CSS's ────────────────────────────── */

export type Rgb = readonly [number, number, number];
export type Inks = Record<string, Rgb>;

export const parse = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as Rgb;
export const mix = (from: Rgb, to: Rgb, t: number) => from.map((c, i) => Math.round(c + (to[i] - c) * t)) as unknown as Rgb;
export const css = ([r, g, b]: Rgb) => `rgb(${r},${g},${b})`;

/** the light's own shades, as `pixel/palette.ts` letters them, and `t` for the
 *  film's base */
const LIGHT = { n: "--neon-core", v: "--glow-pale", x: "--glow", y: "--glow-deep", z: "--glow-bronze", s: "--screen-deep", t: "--screen-bg" };

/** the desk's greys, and the light as the theme has it now */
export function readInks(): Inks {
  const root = getComputedStyle(document.documentElement);
  return Object.fromEntries([
    ...Object.entries(DESK_GREYS).map(([ink, hex]) => [ink, parse(hex)]),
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
export const packed = ([r, g, b]: Rgb) => (255 << 24) | (b << 16) | (g << 8) | r;

/* ── movement ──────────────────────────────────────────────────────────────── */

/** how far `p` is from `from` to `to`, kept within 0 to 1 */
export const share = (p: number, from: number, to: number) => Math.min(1, Math.max(0, (p - from) / (to - from)));
/** sets off and settles without a jolt */
export const easeInOut = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;

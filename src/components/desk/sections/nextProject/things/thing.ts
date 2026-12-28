import type { Easel } from "../../next/easel";
import type { Cue } from "../sounds";
import type { Move } from "../turn";
import type { Sheet } from "./kit";

/**
 * What a project's own thing is (one file for each, by its name,
 * and `…Art.ts` for how it's drawn): how it stands, a small move under the mouse, and
 * its trick when it's pressed, that changes the page.
 */

/** where a thing is in the window that its trick's done over, all in art pixels */
export type Spot = {
  /** the window's size */
  w: number;
  h: number;
  /** its own top left */
  x: number;
  y: number;
  /** a place across or down that, as the page has it, px */
  px: (x: number) => number;
  py: (y: number) => number;
  /** the window, px */
  wide: number;
  tall: number;
};

/** what it does to the page, made afresh each time it's pressed. `at` counts from the
 *  press, ms */
export type Trick = {
  /** itself where it stands, till the page changes: nothing if it's gone from there */
  itself: (at: number) => Sheet | null;
  /** what's over the pages */
  over?: (easel: Easel, at: number) => void;
  /** the next page is there */
  arrived?: () => void;
  /** what becomes of the two pages. Nothing, if there's something right over them as
   *  they change */
  pages?: () => Move[];
};

export type Thing = {
  w: number;
  h: number;
  /** the room it needs round that for its moves */
  top?: number;
  side?: number;
  /** how far up off the window's foot it is, if it's not on that */
  up?: number;
  /** how far across it its middle is, if there's something beside it that doesn't count */
  middle?: number;
  /** as it stands there */
  rest: () => Sheet;
  /** something it does once it's come in */
  comes?: { ms: number; draw: (t: number) => Sheet };
  /** what it does under the mouse, `t` through it, 0 to 1 */
  hover: { ms: number; draw: (t: number) => Sheet };
  /** its trick's two parts, ms: up to the page's change, and from there */
  before: number;
  after: number;
  sounds: readonly Cue[];
  trick: (on: Spot) => Trick;
  /** it's what's at the top of its own page: it goes there */
  becomes?: { el: string; whole: { x: number; y: number; w: number; h: number } };
};

/* ── how things move ── */

export const inOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
export const soft = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;
export const out = (t: number) => 1 - (1 - t) ** 3;
/** up and back */
export const hop = (t: number, high: number) => Math.round(4 * t * (1 - t) * high);

/** frames worked out one by one, so that what's painted can go with them */
export const sampled = (many: number, frame: (t: number) => Keyframe): Keyframe[] => Array.from({ length: many + 1 }, (_, n) => ({ ...frame(n / many), offset: n / many }));

/** the one that's got to is over the one that's left (it's under it if it isn't
 *  said) */
export const OVER = { zIndex: 2 };
/** a page's own edge, that shows it's a page while it's moving */
export const EDGE = "0 0 0 3px #4a4a50";

/** a picture, with the room it has to spare */
export const put = (easel: Easel, g: Sheet, x: number, y: number) => easel.art(g.rows(), x - g.side, y - g.top);

/** an edge of a page, across the window */
export const edge = (easel: Easel, y: number) => easel.rect(0, y - 1, easel.w, 1, "b");

export const chance = (a: number, b: number) => {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

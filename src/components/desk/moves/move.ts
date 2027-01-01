import type { MoveLength } from "@/lib/deskScroll";

/**
 * What the desk's scroll does (`DeskStage`), in two halves that meet at the
 * framed desk: in to it from the title, and out from it to the sign-off. Each
 * draws itself from where the scroll is and nothing else, so it stops where
 * that does and runs backwards.
 */

/** what there is to move */
export type Parts = {
  /** what the stage is pinned over */
  runway: HTMLElement;
  /** the window's size, and what's past its edges is cut off */
  stage: HTMLElement;
  /** what the rest is laid out in: a desktop's window (`.desk-frame`) */
  frame: HTMLElement;
  /** the title, the desk, and the sign-off with the souvenirs */
  hero: HTMLElement;
  desk: HTMLElement;
  next: HTMLElement;
};

/** where the scroll is */
export type At = {
  /** how far in to the framed desk, and then out from it, 0 to 1 */
  into: number;
  out: number;
  /** px the sign-off has left to go up with the page once the move's over */
  left: number;
};

export type Player = {
  /** the window, or something in it, is another size */
  size?(): void;
  play(at: At): void;
  /** the scroll's under way, or has stopped for a moment */
  moving?(is: boolean): void;
  remove?(): void;
};

export type Move = MoveLength & {
  /** the desk's gone by the end, so the sign-off has the window to itself */
  alone?: boolean;
  begin(parts: Parts): Player;
};

/** ease-out cubic */
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
/** ease-in-out sine — sets off and settles without a jolt */
export const easeInOut = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;
/** the way from 0 to `to`, that sets off at `a` and gets there still at `b`, `p`
 *  of the way through */
export const along = (p: number, to: number, a: number, b: number) => (p ** 3 - 2 * p ** 2 + p) * a + (3 * p ** 2 - 2 * p ** 3) * to + (p ** 3 - p ** 2) * b;
/** from one to the other */
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

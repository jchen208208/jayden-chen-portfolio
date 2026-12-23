/**
 * What a letter of the hero name is made of. The name, and the "Hi!" under the
 * desk, are spelled in everyday things bent into each letter's shape. Each
 * letter's drawing, with what it does when it's hovered, is in a file of its
 * own in `letters/`, that effect's CSS beside it.
 *
 * Drawn in greys lit from the upper left, like the desk, with parts in the
 * theme's light, which switches on as the letter lands. One letter a pixel,
 * one string a row, as the rest of the site's pixel art is
 * (`sections/pixelArt.ts` turns the rows into SVG paths).
 *
 * Imports nothing at runtime, so a plain script can load the letters to draw
 * them out for a look.
 */

import type { Critter } from "../sections/critters";

/** the letters' height, art px */
export const CAP = 24;

/**
 * The name's greys — lighter than the desk's (whose objects are dark bodies),
 * so the name reads at a glance, but the same three-tone lighting. The
 * darkest is still over 3:1 on the black page.
 */
export const NAME_GREYS = {
  /** an edge facing the light */
  H: "#d6d6dc",
  /** the face */
  G: "#a4a4aa",
  /** an edge facing away */
  S: "#6c6c72",
} as const;

/** a drawing switched off, and the light that comes on over it */
export type ObjectArt = { rows: string[]; lit: string[] };

/** a hand-drawn sprite: greys as they are, and a light letter in the light
 *  over the grey it shows while it's off */
const OFF: Record<string, string> = { n: "H", v: "H", w: "G", x: "G", y: "S", z: "b" };
export function sprite(mask: readonly string[]): ObjectArt {
  return {
    rows: mask.map((r) => [...r].map((c) => OFF[c] ?? c).join("")),
    lit: mask.map((r) => [...r].map((c) => (OFF[c] ? c : ".")).join("")),
  };
}

/** a creature hiding in an object and peeking out over its top: its head's
 *  left edge at column `at`, hidden below row `edge`, `rest` rows of it out
 *  at rest and `up` with its letter hovered */
export type Peek = { critter: Critter; at: number; edge: number; rest: number; up: number };

/** a bit of a letter's art that its hover effect moves or switches — CSS
 *  `.nm-<kind>` (and `.nm-<kind>-in` inside it) in globals.css */
export type FxPiece = {
  kind: string;
  /** its greys, and its light */
  rows: readonly string[];
  lit: readonly string[];
  /** another look for its light, which its CSS can switch in */
  alt?: readonly string[];
  /** its top-left, from the letter's */
  x: number;
  y: number;
  /** its place in a run of pieces */
  order?: number;
  /** which of a few places its effect can play: each play picks one at
   *  random (`NameArt`), and only that place's pieces show */
  spot?: number;
  /** a box, from the letter's top-left, it only shows inside — for one
   *  that comes up from behind an edge; it stays put while the piece moves */
  clip?: { x: number; y: number; w: number; h: number };
  /** custom properties of its own, for its CSS */
  vars?: Record<string, string | number>;
};

/** what a letter does when it's hovered: hovering starts it and it plays
 *  out — `.nm-fx-<name>` on its slot, `.nm-playing` while it plays — with
 *  pieces drawn over its face, and `under` behind it. `ms` it takes before it starts putting
 *  itself back, and `back` ms to do that (they match its CSS). */
export type Fx = { name: string; over?: FxPiece[]; under?: FxPiece[]; ms: number; back: number };

/** a letter that pops onto the letter before as its garnish, when that one
 *  has a `perch`: hovering either plays both. It shrinks and flies there in
 *  `lands` ms, turning a quarter turn anticlockwise on the way (so its left
 *  edge ends up facing down), and is jammed on as `piece` — a small copy of
 *  itself, hand drawn turned, that the other letter's edge cuts into —
 *  while the other's effect plays; then it takes `back` ms flying home. */
export type Garnish = { name: string; piece: FxPiece; lands: number; back: number };

/** a letter of the name */
export type LetterArt = {
  art: ObjectArt;
  peek?: Peek;
  fx?: Fx;
  garnish?: Garnish;
  /** where a garnish sits on it: the garnish's top-left */
  perch?: { x: number; y: number };
  /** columns at the left of its art that hang out past the letter's edge
   *  (the letter's own box starts after them) */
  hang?: number;
};

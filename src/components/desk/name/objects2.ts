/**
 * Objects 2: the name spelled in everyday things bent into each letter's
 * shape, worked out with Jayden a letter at a time. Each letter's drawing, with
 * what it does when it's hovered, is in a file of its own in `remake/`, that
 * effect's CSS beside it. A letter can have a few candidates on trial — the
 * same drawing with another effect — which the dev panel switches between,
 * and one with none is the plain shaded face (`letters.ts`).
 *
 * Drawn the way `objects.ts` is: greys lit from the upper left, and one part
 * per object in the theme's light, which switches on as the letter lands.
 *
 * Imports nothing at runtime, so a plain script can load it to draw the art
 * out for a look.
 */

import type { ObjectArt } from "./objects";
import { BAMBOO_GATE, BAMBOO_GATE_2 } from "./remake/bambooGate";
import { BOOKSHELF, BOOKSHELF_2 } from "./remake/bookshelf";
import { CANDLE } from "./remake/candle";
import { CANDY_CANE, CANDY_CANE_2 } from "./remake/candyCane";
import { CHEESE } from "./remake/cheese";
import { CPP } from "./remake/cpp";
import { DUMBBELL } from "./remake/dumbbell";
import { EIFFEL_TOWER, EIFFEL_TOWER_2 } from "./remake/eiffelTower";
import { FOUNTAIN_PEN } from "./remake/fountainPen";
import { GIRDERS, GIRDERS_2 } from "./remake/girders";
import { LEMON_SLICE } from "./remake/lemonSlice";
import { MARTINI_GLASS } from "./remake/martiniGlass";
import { PIPES } from "./remake/pipes";
import type { Critter } from "../sections/critters";

/** a creature hiding in an object and peeking out of it, as the Critters
 *  name's do over their letters (`peekers.ts`): its head's left edge at
 *  column `at`, hidden below row `edge`, `rest` rows of it out at rest and
 *  `up` with its letter hovered */
export type ObjectPeek = { critter: Critter; at: number; edge: number; rest: number; up: number };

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

export type Candidate = {
  id: string;
  name: string;
  art: ObjectArt;
  peek?: ObjectPeek;
  fx?: Fx;
  garnish?: Garnish;
  /** where a garnish sits on it: the garnish's top-left */
  perch?: { x: number; y: number };
  /** columns at the left of its art that hang out past the letter's edge
   *  (the letter's own box starts after them) */
  hang?: number;
};

/** each letter of "JAYDEN CHEN" in order: its candidates, the first the
 *  default */
export const OBJECTS2: Candidate[][] = [
  [CANDY_CANE, CANDY_CANE_2],
  [EIFFEL_TOWER, EIFFEL_TOWER_2],
  [MARTINI_GLASS],
  [LEMON_SLICE],
  [BOOKSHELF, BOOKSHELF_2],
  [PIPES],
  [CPP],
  [DUMBBELL],
  [CHEESE],
  [GIRDERS, GIRDERS_2],
];

/** each letter of the "Hi!" under the desk, the same way */
export const HI_OBJECTS2: Candidate[][] = [[BAMBOO_GATE, BAMBOO_GATE_2], [CANDLE], [FOUNTAIN_PEN]];

/** the letters' candidates for `text`: the "Hi!"'s, or the name's */
export function listFor(text: string): Candidate[][] {
  return text === "Hi!" ? HI_OBJECTS2 : OBJECTS2;
}

/** the candidate picked for letter `index` (by id), or its first */
export function candidateFor(index: number, id?: string, letters: Candidate[][] = OBJECTS2): Candidate | undefined {
  const list = letters[index] ?? [];
  return list.find((c) => c.id === id) ?? list[0];
}

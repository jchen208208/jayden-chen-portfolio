import type { ScenePlayer } from "../chain/links";

/**
 * What's drawn for the music, and how it's brought in: two ways, from the places
 * (`becomes.ts` and `folds.ts`), which draw what comes from the map, and leave
 * what's the music's own to it.
 */

/** the two ways in, and how far through each of them (0 to 1) what's when */
export const BECOMES = {
  /** the route runs on, from the map to where it's wound up */
  run: [0.05, 0.42],
  /** goes round and round there */
  wind: [0.42, 0.78],
  /** and the rest's drawn round it */
  rest: [0.76, 0.95],
} as const;
export const FOLDS = {
  /** the map's folded up, and carried to where it goes */
  fold: [0.02, 0.62],
  /** turned over: its other side's the music's */
  turn: [0.62, 0.8],
  /** put down there */
  down: [0.8, 0.9],
  /** and whatever's still to come */
  rest: [0.88, 0.98],
} as const;
export type WayIn = "becomes" | "folding";

export type MusicPlayer = ScenePlayer & {
  /** which song's on, if one is */
  playing(id: number | null): void;
  /** which way it's being brought in. How far that's got, `play`'s told */
  arrive(way: WayIn): void;
};

/** the player of whatever music's in an element */
export const players = new WeakMap<HTMLElement, MusicPlayer>();

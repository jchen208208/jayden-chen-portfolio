import type { AwardObject } from "@/lib/site";
import type { GearId } from "../kit/gear";

/**
 * Where everything about the awards goes, in art pixels (3px each) from the top
 * left of whatever it's in. It's all flat, seen straight on: hung up, or stood
 * on a shelf. No React in here, so Node can draw it out.
 */

export type Art = { readonly w: number; readonly h: number; rows: () => readonly string[] };
type Fill = Record<string, string>;
/** something that's only there, its top left at `x`, `y`, and in colours of its
 *  own if it has any */
export type Thing = { art: Art; x: number; y: number; fill?: Fill };
/** a piece of gear, its top left at `x`, `y` */
export type Piece = { gear: GearId; x: number; y: number };
/** an award: its middle, what it stands on, and how wide its label can be */
export type Stand = { object: AwardObject; x: number; y: number; wide: number };

/** one shelf of the case, or part of what's further in */
export type View = {
  w: number;
  h: number;
  things: readonly Thing[];
  gear?: readonly Piece[];
  school?: readonly Stand[];
  tennis?: readonly Stand[];
  /** the colours it's all in, if not the awards', and whether it casts shadows */
  fill?: Fill;
  cast?: boolean;
};

/** from a shelf's top to the labels under it */
export const UNDER = 10;

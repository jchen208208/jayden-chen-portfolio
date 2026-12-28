"use client";

import type { ComponentType, ReactNode } from "react";
import { Board, Row, remembered } from "../scroll/Board";
import { Fridge } from "./kitchen/Fridge";
import { Oven } from "./kitchen/Oven";
import { RecipeBox } from "./kitchen/RecipeBox";
import { Cassette } from "./music/Cassette";
import { Jukebox } from "./music/Jukebox";
import { RecordCrate } from "./music/RecordCrate";
import { HandMap } from "./places/HandMap";
import { PlaneWindow } from "./places/PlaneWindow";
import { PostcardRack } from "./places/PostcardRack";
import "./next.css";

/**
 * Development only: what comes after the awards and the tennis, at the end of
 * About. Something that isn't work: cooking, places I've been, or music, each a
 * few ways, all drawn from how far the page has scrolled (`scroll/Pinned.tsx`).
 */

export const IDEAS = {
  kitchen: { oven: "The oven", fridge: "Fridge door", recipes: "Recipe box" },
  places: { plane: "Plane window", map: "Hand-drawn map", rack: "Postcard rack" },
  music: { crate: "Record crate", cassette: "Cassette", jukebox: "Jukebox" },
} as const;

const ALL = { ...IDEAS.kitchen, ...IDEAS.places, ...IDEAS.music, none: "Nothing" } as const;
type NextId = keyof typeof ALL;
const lab = remembered("next-lab-1", { next: ALL });

const DESIGNS: Partial<Record<NextId, ComponentType<{ children?: ReactNode }>>> = { oven: Oven, fridge: Fridge, recipes: RecipeBox, plane: PlaneWindow, map: HandMap, rack: PostcardRack, crate: RecordCrate, cassette: Cassette, jukebox: Jukebox };

export const useNext = () => lab.use().next;

/** with nothing after the awards there's nowhere for this row of buttons, so
 *  what brings one back goes in the awards' own */
export const BACK = { oven: "+ A section after this" } as const;
export const bringBack = () => lab.pick({ next: "oven" });

export function Next() {
  const next = useNext();
  const Design = DESIGNS[next];
  const pick = (id: string) => lab.pick({ next: id as NextId });
  const board = (
    <Board>
      {Object.entries(IDEAS).map(([idea, designs]) => (
        <Row key={idea} label={idea} options={designs} on={next} onPick={pick} />
      ))}
      <Row label="None of them" options={{ none: "Nothing" }} on={next} onPick={pick} />
    </Board>
  );
  return Design ? <Design key={next}>{board}</Design> : null;
}

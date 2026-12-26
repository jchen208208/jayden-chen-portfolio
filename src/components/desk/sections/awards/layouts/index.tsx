import type { ComponentType, CSSProperties } from "react";
import type { AwardObject } from "@/lib/site";
import { BallStory } from "./ball";
import { CourtStory } from "./court";
import { PathStory } from "./path";
import { RacketStory } from "./racket";

/**
 * The ways the awards and the story of tennis are laid out together, on trial
 * (`passage/PassageLab.tsx` switches between them). A wide wall is a grid
 * `120` columns across; a narrow one has the story first, then the awards
 * three to a shelf, whichever this is.
 */

/** where an award goes on a wide wall, and which ends of its shelf it's at */
export type Spot = { object: AwardObject; row: number; from: number; span: number; ends?: "start" | "end" | "both" };

/** what a layout's story is given: how to serve the ball, and whether the one
 *  that waits there is out */
export type StoryProps = { serve: () => void; away: boolean; still: boolean };

export type Layout = {
  name: string;
  /** in reading order */
  spots: readonly Spot[];
  Story: ComponentType<StoryProps>;
  /** the awards stand on the ground there, not on shelves */
  ground?: boolean;
  /** the ball comes back to where it waits */
  returns?: boolean;
  /** the ball goes the same way every time: past these, in turn, each run of
   *  them from one side of the window to the other, the last ending where the
   *  ball waits. A number's a part of the story */
  trail?: readonly (readonly (AwardObject | number)[])[];
};

const row = (at: number, from: number, spans: readonly (readonly [AwardObject, number])[]): Spot[] => {
  let x = from;
  return spans.map(([object, span], i) => {
    const spot: Spot = { object, row: at, from: x, span, ends: spans.length === 1 ? "both" : i === 0 ? "start" : i === spans.length - 1 ? "end" : undefined };
    x += span;
    return spot;
  });
};

export const LAYOUTS = {
  ball: {
    name: "Giant ball",
    Story: BallStory,
    spots: [
      ...row(1, 1, [["cups", 17], ["cup", 16]]),
      ...row(1, 88, [["medal", 16], ["glass", 17]]),
      ...row(2, 5, [["podium", 22]]),
      ...row(2, 95, [["globe", 22]]),
      ...row(3, 1, [["plaque", 24], ["haul", 24], ["plate", 24], ["rosette", 24], ["certificate", 24]]),
    ],
  },
  racket: {
    name: "Racket",
    Story: RacketStory,
    returns: true,
    spots: [
      ...row(1, 1, [["cups", 19], ["cup", 18]]),
      ...row(1, 84, [["medal", 18], ["glass", 19]]),
      ...row(2, 1, [["podium", 19], ["globe", 18]]),
      ...row(2, 84, [["plaque", 18], ["haul", 19]]),
      ...row(3, 1, [["plate", 19], ["rosette", 18]]),
      { object: "certificate", row: 3, from: 84, span: 18, ends: "start" },
    ],
  },
  court: {
    name: "Court",
    Story: CourtStory,
    returns: true,
    ground: true,
    spots: [
      ...row(2, 11, [["cups", 20], ["cup", 20], ["glass", 20], ["medal", 20], ["podium", 20]]),
      ...row(3, 1, [["globe", 20], ["plaque", 20], ["haul", 20], ["plate", 20], ["rosette", 20], ["certificate", 20]]),
    ],
  },
  path: {
    name: "Ball's path",
    Story: PathStory,
    returns: true,
    spots: [
      ...row(1, 25, [["cups", 24], ["cup", 24], ["glass", 24]]),
      ...row(2, 1, [["medal", 24], ["podium", 24]]),
      ...row(2, 73, [["globe", 24], ["plaque", 24]]),
      ...row(3, 1, [["haul", 24], ["plate", 24], ["rosette", 24], ["certificate", 24]]),
    ],
    trail: [
      [1, "cups", "cup", "glass", 2],
      ["plaque", "globe", 3, "podium", "medal"],
      ["haul", "plate", "rosette", "certificate", 4],
    ],
  },
} satisfies Record<string, Layout>;

export type LayoutId = keyof typeof LAYOUTS;

/** an award's place, for the wall's CSS */
export const placeOf = ({ row: at, from, span, ends }: Spot) =>
  ({ "--row": at, "--from": from, "--span": span, "--s": ends === "start" || ends === "both" ? 1 : 0, "--e": ends === "end" || ends === "both" ? 1 : 0 }) as CSSProperties;

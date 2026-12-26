"use client";

import type { CSSProperties } from "react";
import { TENNIS } from "@/lib/site";
import { Serve } from "./serve";
import type { StoryProps } from ".";

/** the story in four parts, one wherever the ball touches down on its way
 *  through the awards. Its way's drawn by the wall (`AwardsWall.tsx`), which
 *  knows where they all are */

const PLACES = [
  { row: 1, from: 1 },
  { row: 1, from: 97 },
  { row: 2, from: 49 },
  { row: 3, from: 97 },
];

export function PathStory(props: StoryProps) {
  return PLACES.map(({ row, from }, i) => (
    <div key={i} data-part={i + 1} className="story-part" style={{ "--row": row, "--from": from, "--span": 24 } as CSSProperties}>
      <div className="story-part-room">{i === PLACES.length - 1 && <Serve {...props} words="serve" />}</div>
      <span aria-hidden className="story-part-ground" />
      <p>{TENNIS.story[i]}</p>
    </div>
  ));
}

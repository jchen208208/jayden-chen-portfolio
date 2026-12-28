"use client";

import { pen } from "../hand/font";
import { Passage } from "../passage/Passage";
import { Next, useNext } from "./Next";

/** Development only: from the film into the awards as the page scrolls, and what
 *  comes after them. */
export function AboutTrial({ active }: { active: boolean }) {
  const last = useNext() === "none";
  return (
    <div className={pen.variable}>
      <Passage active={active} last={last} />
      <Next />
    </div>
  );
}

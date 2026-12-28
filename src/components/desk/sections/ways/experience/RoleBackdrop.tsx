"use client";

import { ExperienceBoard } from "./ExperienceBoard";

/** Development only: the buttons on one role's own page. (What's behind it is
 *  `Backdrop`'s: the frame round the page draws that.) */
export function RoleBackdrop({ index }: { index: number }) {
  return (
    <div data-role={index}>
      <ExperienceBoard />
    </div>
  );
}

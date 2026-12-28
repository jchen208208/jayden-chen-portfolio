"use client";

import { Board, Row } from "../../scroll/Board";
import { BEHIND, lab } from "./lab";

/** Development only: the buttons on a role's own page. (What's behind it is
 *  `Backdrop`'s: the frame round the page draws that.) */
export function RoleBackdrop() {
  const { page } = lab.use();
  return (
    <Board>
      <Row label="What's behind" options={BEHIND} on={page} onPick={(id) => lab.pick({ page: id as keyof typeof BEHIND })} />
    </Board>
  );
}

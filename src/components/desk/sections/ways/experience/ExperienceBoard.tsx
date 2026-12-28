"use client";

import { Board, Row } from "../../scroll/Board";
import { BACKDROP, lab } from "./lab";

/** Development only: switches what's behind Experience. */
export function ExperienceBoard() {
  const { backdrop } = lab.use();
  return (
    <Board>
      <Row label="What's behind" options={BACKDROP} on={backdrop} onPick={(id) => lab.pick({ backdrop: id as keyof typeof BACKDROP })} />
    </Board>
  );
}

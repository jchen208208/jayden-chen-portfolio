"use client";

import { Board, Row } from "../../scroll/Board";
import { LIST, lab } from "./lab";

/** Development only: switches Experience's ways. */
export function ExperienceBoard() {
  const { list } = lab.use();
  return (
    <Board>
      <Row label="The list" options={LIST} on={list} onPick={(id) => lab.pick({ list: id as keyof typeof LIST })} />
    </Board>
  );
}

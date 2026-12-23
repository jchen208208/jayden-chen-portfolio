"use client";

import Collage, { type CollageProps, type Layout } from "./Collage";
import { bun, canola, vase } from "./props";
import { STAGE } from "./stage";

/** how deep the shelf's front is, and where its top is */
const DEEP = 32;
const SHELF = STAGE.h - DEEP;
/** the top of something `h` px tall stood on it */
const on = (h: number) => SHELF - h;

const LAYOUT: Layout = {
  back: <div aria-hidden className="sv-shelf" style={{ top: SHELF, height: DEEP }} />,
  camera: { x: 4, y: on(138) },
  tape: { x: 12, y: SHELF + 1, turn: -1 },
  pile: { x: 392, y: on(56) },
  count: { x: 392, y: SHELF + 18 },
  stuck: [
    { x: 206, y: 40, turn: -5, by: "tape", z: 3 },
    { x: 314, y: 24, turn: 5, by: "pin", z: 2 },
  ],
  things: [
    { art: bun(0, 0.8), x: 200, y: on(48), z: 4 },
    { art: canola(56, -8, 7), x: 450, y: on(164), z: 1 },
    { art: canola(44, 6, 5), x: 476, y: on(136), z: 1 },
    { art: vase(), x: 476, y: on(68), z: 2 },
  ],
};

/** a wall with a couple of things stuck to it, and a shelf along it */
export default function Wall(props: CollageProps) {
  return <Collage design="wall" layout={LAYOUT} {...props} />;
}

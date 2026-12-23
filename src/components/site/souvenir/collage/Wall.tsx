"use client";

import Collage, { type CollageProps, type Layout } from "./Collage";
import { bun, canola, cup, film, PADS, pads, PLATE, plate, vase } from "./props";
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
  pile: { x: 432, y: on(56) },
  count: { x: 432, y: SHELF + 18 },
  stuck: [
    { x: 244, y: 34, turn: -5, by: "tape", z: 3 },
    { x: 354, y: 24, turn: 5, by: "pin", z: 2 },
  ],
  things: [
    // what the camera's leaning on: its corner's just under the camera's edge
    { art: pads(), x: 134, y: on(PADS + 6), z: 4 },
    { art: cup(0, true), x: 212, y: on(90), z: 3 },
    { art: bun(0, 0.8), x: 284, y: on(48 + PLATE), z: 4 },
    { art: plate(), x: 279, y: on(12), z: 4 },
    { art: film(3, 5, true), x: 424, y: -30, z: 1 },
    { art: canola(56, -8, 7), x: 490, y: on(164), z: 1 },
    { art: canola(44, 6, 5), x: 516, y: on(136), z: 1 },
    { art: vase(), x: 516, y: on(68), z: 2 },
  ],
};

/** a wall with a few things up on it, and a shelf along it */
export default function Wall(props: CollageProps) {
  return <Collage design="wall" layout={LAYOUT} {...props} />;
}

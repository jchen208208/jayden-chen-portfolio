"use client";

import Collage, { type CollageProps, type Layout } from "./Collage";
import { bun, canola, petal, rays } from "./props";

const RAYS = rays();
/** where it all comes out of: the camera's top */
const OUT = { x: 198, y: 104 };

const LAYOUT: Layout = {
  from: OUT,
  camera: { x: 118, y: 52 },
  tape: { x: 106, y: 179, turn: -1.5 },
  pile: { x: 452, y: 116 },
  count: { x: 452, y: 196 },
  stuck: [
    { x: 328, y: 62, turn: 15, z: 3 },
    { x: 50, y: 88, turn: -24, z: 3 },
  ],
  things: [
    { art: RAYS, x: OUT.x - RAYS.w, y: OUT.y - 2 * RAYS.h, z: 0 },
    { art: canola(52, -2, 7), x: 162, y: -28, z: 2 },
    { art: bun(16, 0.8), x: 420, y: -26, z: 2 },
    { art: petal(6, 0.2), x: 116, y: -6, z: 2 },
  ],
};

/** a few things flying out of the camera at once */
export default function Burst(props: CollageProps) {
  return <Collage design="burst" layout={LAYOUT} {...props} />;
}

"use client";

import Collage, { type CollageProps, type Layout } from "./Collage";
import { bun, canola, film, petal, rays } from "./props";

const RAYS = rays();
/** where it all comes out of: the camera's top */
const OUT = { x: 290, y: 104 };

const LAYOUT: Layout = {
  from: OUT,
  camera: { x: 210, y: 52 },
  tape: { x: 198, y: 179, turn: -1.5 },
  pile: { x: 458, y: 116 },
  count: { x: 458, y: 196 },
  stuck: [
    { x: 154, y: 58, turn: -14, z: 3 },
    { x: 369, y: 28, turn: 10, z: 3 },
  ],
  things: [
    { art: RAYS, x: OUT.x - RAYS.w, y: OUT.y - 2 * RAYS.h, z: 0 },
    { art: film(-62, 4), x: 52, y: 84, z: 1 },
    { art: canola(48, -14, 5), x: 196, y: -18, z: 1 },
    { art: canola(54, 4, 7), x: 254, y: -30, z: 2 },
    { art: bun(16, 0.8), x: 440, y: -14, z: 2 },
    { art: petal(6, 0.2), x: 64, y: 8, z: 2 },
    { art: petal(5, 0.7), x: 50, y: 62, z: 2 },
  ],
};

/** a few things flying out of the camera at once */
export default function Burst(props: CollageProps) {
  return <Collage design="burst" layout={LAYOUT} {...props} />;
}

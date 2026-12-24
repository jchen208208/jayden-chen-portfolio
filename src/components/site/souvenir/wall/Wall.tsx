"use client";

import { lag } from "@/components/desk/lag";
import { DESK_FILL } from "@/components/desk/pixel/palette";
import type { Souvenir } from "@/lib/souvenirs/types";
import { CAMERA, PX, type Drawn } from "../art";
import Stack from "../Stack";
import { whenOf } from "../when";
import { NOTE, PHOTO } from "./mine";
import { bun, canola, cup, film, PADS, pads, PLATE, plate, vase } from "./props";
import { DEPTH, STAGE } from "./stage";
import Stuck, { type Place } from "./Stuck";
import "./wall.css";

/** what the tape says, and the form it opens is called */
export const LEAVE = "Leave a photo or a note";

/* Where everything goes on the stage, px (`STAGE`): top left corners, but for
   the pile and what's stuck up, which go by their middles. Layers go from 0 at
   the back; the shelf's on 5, the camera on 8, and the pile's over the lot. */

/** how deep the shelf's front is, and where its top is */
const DEEP = 32;
const SHELF = STAGE.h - DEEP;
/** the top of something `h` px tall stood on it */
const on = (h: number) => SHELF - h;

const AT = {
  camera: { x: 4, y: on(138) },
  tape: { x: 12, y: SHELF + 1 },
  /** the pile, and the words under it */
  pile: { x: 432, y: on(56) },
  count: { x: 432, y: SHELF + 18 },
} as const;
const NOTE_AT: Place = { x: 244, y: 34, turn: -5, by: "tape", z: 3, depth: DEPTH.note };
const PHOTO_AT: Place = { x: 354, y: 24, turn: 5, by: "pin", z: 2, depth: DEPTH.photo };

const THINGS: readonly { art: Drawn; x: number; y: number; z: number; depth: number }[] = [
  // what the camera's leaning on: its corner's just under the camera's edge
  { art: pads(), x: 134, y: on(PADS + 6), z: 4, depth: DEPTH.pads },
  { art: cup(0, true), x: 212, y: on(90), z: 3, depth: DEPTH.cup },
  { art: bun(0, 0.8), x: 284, y: on(48 + PLATE), z: 4, depth: DEPTH.bun },
  { art: plate(), x: 279, y: on(12), z: 4, depth: DEPTH.bun },
  { art: film(3, 5), x: 424, y: -30, z: 1, depth: DEPTH.film },
  { art: canola(56, -8, 7), x: 490, y: on(164), z: 1, depth: DEPTH.vase },
  { art: canola(44, 6, 5), x: 516, y: on(136), z: 1, depth: DEPTH.vase },
  { art: vase(), x: 516, y: on(68), z: 2, depth: DEPTH.vase },
];

/** how many are always kept in the pile, before the earliest goes up */
const PILED = 5;

const Art = ({ of: { w, h, paths }, x = 0, y = 0, z, depth, className = "" }: { of: Drawn; x?: number; y?: number; z?: number; depth?: number; className?: string }) => (
  <svg
    aria-hidden
    viewBox={`0 0 ${w} ${h}`}
    width={w * PX}
    height={h * PX}
    shapeRendering="crispEdges"
    className={`sv-art ${depth === undefined ? "" : "lag"} ${className}`}
    style={{ left: x, top: y, zIndex: z, ...(depth !== undefined && lag(depth)) }}
  >
    {paths.map(({ letter, d }) => (
      <path key={letter} d={d} fill={DESK_FILL[letter]} />
    ))}
  </svg>
);

/**
 * A wall with a few things up on it, over a shelf: the camera, the strip of
 * tape that asks for something, and the pile of what's been left. The camera,
 * pressed, does as the tape does. Once the pile has enough, the first thing
 * anyone left goes up on the wall, and stays there. As it all comes up with the
 * scroll, each thing trails by how near it is (`DEPTH`).
 */
export default function Wall({
  items,
  fresh,
  played,
  reduced,
  leave,
}: {
  /** newest first */
  items: Souvenir[];
  /** the id of the one just left, until it's been played in */
  fresh: string | null;
  /** it's been played in */
  played: () => void;
  reduced: boolean;
  /** opens the form */
  leave: () => void;
}) {
  const first = items.length > PILED ? items[items.length - 1] : null;
  const pile = first ? items.slice(0, -1) : items;
  return (
    <div className="sv-stage" style={{ height: STAGE.h }}>
      <div aria-hidden className="sv-shelf lag" style={{ top: SHELF, height: DEEP, ...lag(DEPTH.shelf) }} />
      {THINGS.map(({ art, ...at }, i) => (
        <Art key={i} of={art} {...at} className="sv-thing" />
      ))}
      <Stuck of={NOTE} at={NOTE_AT} />
      <Stuck key={first?.id} of={first ?? PHOTO} at={PHOTO_AT} />
      <button type="button" tabIndex={-1} aria-hidden className="sv-cam lag" style={{ left: AT.camera.x, top: AT.camera.y, ...lag(DEPTH.camera) }} onClick={leave}>
        <Art of={CAMERA} />
        <Art of={{ ...CAMERA, paths: CAMERA.on }} className="sv-on" />
      </button>
      <button type="button" className="sv-tape lag" style={{ left: AT.tape.x, top: AT.tape.y, ...lag(DEPTH.tape) }} onClick={leave}>
        {LEAVE}
      </button>
      <Stack
        items={pile}
        at={AT.pile}
        count={AT.count}
        slot={{ x: AT.camera.x + CAMERA.slot.x * PX, y: AT.camera.y + CAMERA.slot.y * PX }}
        fresh={fresh}
        played={played}
        reduced={reduced}
        leave={leave}
      />
      {/* the pile, read out: it's mostly pictures. What's stuck up says who
          it's from itself. */}
      <ul className="sr-only">
        {pile.slice(0, 40).map((s) => (
          <li key={s.id}>
            {s.name}, {whenOf(s.at)}
            {s.message && `: ${s.message}`}
          </li>
        ))}
      </ul>
    </div>
  );
}

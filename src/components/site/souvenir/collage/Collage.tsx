"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { DESK_FILL } from "@/components/desk/pixel/palette";
import type { Souvenir } from "@/lib/souvenirs/types";
import { CAMERA, PX, type Drawn } from "../art";
import Stack from "../Stack";
import { whenOf } from "../when";
import { MINE } from "./mine";
import { STAGE } from "./stage";
import Stuck, { type Place, type Up } from "./Stuck";
import "./paper.css";

/** what the tape says, and the form it opens is called */
export const LEAVE = "Leave a photo or a note";

type At = { x: number; y: number };

/** a design: where everything goes on its stage, px (`STAGE`). Layers go from
 *  0 at the back; the camera's on 8, and the pile's over the lot. */
export type Layout = {
  /** its top left corner */
  camera: At;
  tape: At & { turn: number };
  /** the middle of it, and of the words under it */
  pile: At;
  count: At;
  /** where there's something stuck up, the ones to fill first, first */
  stuck: readonly Place[];
  /** what else is about: its top left corner */
  things: readonly (At & { art: Drawn; z?: number })[];
  /** what it's all on */
  back?: ReactNode;
  /** where it all flies out from, the first time it's seen */
  from?: At;
};

/** how many are always kept in the pile, before any go up */
const PILED = 5;

export const Art = ({ of: { w, h, paths }, at, z, className = "", style }: { of: Drawn; at?: At; z?: number; className?: string; style?: CSSProperties }) => (
  <svg
    aria-hidden
    viewBox={`0 0 ${w} ${h}`}
    width={w * PX}
    height={h * PX}
    shapeRendering="crispEdges"
    className={`sv-art ${className}`}
    style={{ left: at?.x ?? 0, top: at?.y ?? 0, zIndex: z, ...style }}
  >
    {paths.map(({ letter, d }) => (
      <path key={letter} d={d} fill={DESK_FILL[letter]} />
    ))}
  </svg>
);

/** what goes up, and what's left for the pile. The earliest there are go up,
 *  and stay up, once the pile has enough; until there's one for every place,
 *  Jayden's own are in the rest. */
export function share(items: Souvenir[], places: number): { up: Up[]; pile: Souvenir[] } {
  const up = Math.max(0, Math.min(places, items.length - PILED));
  const earliest = items.slice(items.length - up).reverse();
  return { up: [...earliest, ...MINE].slice(0, places), pile: items.slice(0, items.length - up) };
}

export type CollageProps = {
  /** newest first */
  items: Souvenir[];
  /** the id of the one just left, until it's been played in */
  fresh: string | null;
  /** it's been played in */
  played: () => void;
  reduced: boolean;
  /** opens the form */
  leave: () => void;
};

/** whether it's been on screen yet, if that matters (`care`). The sign-off
 *  fades in as the page is scrolled to its foot, so being in the window isn't
 *  enough. */
function useSeen(ref: RefObject<HTMLElement | null>, care: boolean) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!care || seen) return;
    let raf = 0;
    const look = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const { top, bottom } = el.getBoundingClientRect();
      if (bottom > 0 && top < innerHeight * 0.7 && +getComputedStyle(document.querySelector("section[aria-labelledby=after-desk]") ?? el).opacity > 0.8) setSeen(true);
    };
    const soon = () => void (raf ||= requestAnimationFrame(look));
    soon();
    addEventListener("scroll", soon, { passive: true });
    return () => {
      removeEventListener("scroll", soon);
      cancelAnimationFrame(raf);
    };
  }, [care, ref, seen]);
  return seen;
}

/**
 * One of the designs: things, what's stuck up among them, the camera, the
 * strip of tape that asks for something, and the pile. The camera, pressed,
 * does as the tape does.
 */
export default function Collage({ layout: l, design, items, fresh, played, reduced, leave }: { layout: Layout; design: string } & CollageProps) {
  const { up, pile } = share(items, l.stuck.length);
  const stage = useRef<HTMLDivElement>(null);
  const seen = useSeen(stage, !!l.from && !reduced);
  /** how far something with its middle at `x`, `y` comes to get there, the
   *  furthest last */
  const flight = (x: number, y: number) => {
    if (!l.from) return undefined;
    const [dx, dy] = [l.from.x - x, l.from.y - y];
    return { "--fly-x": `${dx}px`, "--fly-y": `${dy}px`, "--wait": `${Math.round(Math.hypot(dx, dy) * 0.9)}ms` } as CSSProperties;
  };
  return (
    <div ref={stage} className="sv-stage" data-design={design} data-flight={l.from && !reduced ? (seen ? "off" : "wait") : undefined} style={{ height: STAGE.h }}>
      {l.back}
      {l.things.map(({ art, x, y, z = 2 }, i) => (
        <Art key={i} of={art} at={{ x, y }} z={z} className="sv-thing" style={flight(x + (art.w * PX) / 2, y + (art.h * PX) / 2)} />
      ))}
      {up.map((s, i) => (
        <Stuck key={s.id ?? s.name} of={s} at={l.stuck[i]} style={flight(l.stuck[i].x, l.stuck[i].y)} />
      ))}
      <button type="button" tabIndex={-1} aria-hidden className="sv-cam" style={{ left: l.camera.x, top: l.camera.y }} onClick={leave}>
        <Art of={CAMERA} />
        <Art of={{ ...CAMERA, paths: CAMERA.on }} className="sv-on" />
      </button>
      <button type="button" className="sv-tape" style={{ left: l.tape.x, top: l.tape.y, rotate: `${l.tape.turn}deg` }} onClick={leave}>
        {LEAVE}
      </button>
      <Stack
        items={pile}
        at={l.pile}
        count={l.count}
        slot={{ x: l.camera.x + CAMERA.slot.x * PX, y: l.camera.y + CAMERA.slot.y * PX }}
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

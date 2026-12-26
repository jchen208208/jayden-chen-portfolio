"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { AWARDS, TENNIS, type Award } from "@/lib/site";
import { AWARD_ART, TALLEST } from "../awardArt";
import { toPaths } from "../pixelArt";
import { Label } from "../trophyShelf";
import { SmallBall } from "./balls";
import { dotsOf, type Pt } from "./flight";
import { WALL_FILL, inLight } from "./ink";
import { LAYOUTS, placeOf, type Layout, type LayoutId, type Spot } from "./layouts";
import { SIDE, TOP, frameOf } from "./moves";
import { AT_REST, playAward, type AwardPlayer, type Look } from "./player";
import { BALLS, measure, trailOf, useRally } from "./useRally";
import "./awards.css";

/**
 * About's awards, school's and tennis's together, round the story of how
 * tennis came about, which is written in something of the game's own
 * (`layouts/`). Pixel art on the desk's pixel, in the light's shades
 * (`ink.ts`). Each has a move of its own for when it's hovered (`moves.ts`),
 * and a ball comes bouncing across them now and then, or when it's served
 * (`useRally.ts`).
 */

const ALL = new Map([...AWARDS, ...TENNIS.awards].map((award) => [award.object, award]));

/** says an award can be hit, and how; returns how to take that back */
type Enrol = (key: string, hit: () => void) => () => void;

function WallAward({ award, spot, ground, still, enrol }: { award: Award; spot: Spot; ground?: boolean; still: boolean; enrol: Enrol }) {
  const { object } = award;
  const { w, h } = AWARD_ART[object];
  const [look, setLook] = useState<Look>(AT_REST);
  const player = useRef<AwardPlayer>(null);

  useEffect(() => {
    const plays = playAward(object, setLook, still);
    player.current = plays;
    const leave = enrol(object, plays.hit);
    return () => {
      leave();
      plays.stop();
      player.current = null;
    };
  }, [object, still, enrol]);

  const strokes = useMemo(() => toPaths(inLight(frameOf(object, look.frame), look.step), WALL_FILL), [object, look.frame, look.step]);
  return (
    <li
      data-award={object}
      data-lit={look.step > 0 || undefined}
      className="wall-award"
      style={placeOf(spot)}
      onPointerEnter={(e: PointerEvent) => e.pointerType !== "touch" && player.current?.hover(true)}
      onPointerLeave={() => player.current?.hover(false)}
    >
      <svg viewBox={`0 ${h - TALLEST} ${w} ${TALLEST}`} shapeRendering="crispEdges" aria-hidden className="award-art" style={{ "--w": w, "--h": TALLEST, "--rise": 0 } as CSSProperties}>
        <g transform={`translate(${-SIDE} ${-TOP - look.up})`}>
          {strokes.map(({ letter, d }) => (
            <path key={letter} d={d} style={{ fill: WALL_FILL[letter] }} />
          ))}
        </g>
      </svg>
      {!ground && (
        <>
          <span aria-hidden className="shelf-board" />
          <span aria-hidden className="shelf-brackets" />
        </>
      )}
      <Label award={award} />
    </li>
  );
}

/** the ball's way through a layout that has one, dotted in behind it all, but
 *  not where there's something to read */
function Trail({ layout, wallRef }: { layout: Layout; wallRef: React.RefObject<HTMLDivElement | null> }) {
  const [d, setD] = useState("");
  useEffect(() => {
    const wall = wallRef.current;
    if (!wall) return;
    const draw = () => {
      const home = wall.getBoundingClientRect();
      const words = [...wall.querySelectorAll(".award-label > *, .story-part p, .film-hint")].map((el) => el.getBoundingClientRect());
      const over = ({ x, y }: Pt) => words.some((r) => x > r.left - home.left - 12 && x < r.right - home.left + 12 && y - 15 > r.top - home.top - 9 && y - 15 < r.bottom - home.top + 9);
      const dots = trailOf(layout, measure(wall)).flatMap((way) => dotsOf(way, 21).filter((dot) => !over(dot)));
      setD(dots.map(({ x, y }) => `M${Math.round(x / 3) * 3 - 3} ${Math.round(y / 3) * 3 - 18}h6v6h-6z`).join(""));
    };
    const ro = new ResizeObserver(draw);
    ro.observe(wall);
    return () => ro.disconnect();
  }, [layout, wallRef]);
  return (
    <svg aria-hidden className="wall-trail" shapeRendering="crispEdges">
      <path d={d} />
    </svg>
  );
}

export function AwardsWall({
  layout: id,
  active,
  firstIndex,
}: {
  layout: LayoutId;
  active: boolean;
  /** where the awards come in the page's order of arrival (`--i`) */
  firstIndex: number;
}) {
  const still = usePrefersReducedMotion();
  const layout: Layout = LAYOUTS[id];
  const wallRef = useRef<HTMLDivElement>(null);
  const hits = useRef(new Map<string, () => void>());
  const enrol = useCallback<Enrol>((key, hit) => {
    const all = hits.current;
    all.set(key, hit);
    return () => void all.delete(key);
  }, []);
  const hit = useCallback((key: string) => hits.current.get(key)?.(), []);
  const { serve, away } = useRally(wallRef, layout, hit, active && !still);
  const { Story } = layout;

  return (
    // wider than the page's column: out past both its sides, to 80rem or just
    // short of the window's edges
    <section aria-label="Awards" className="@container mx-[calc(50%-min(48.5vw,40rem))] flex flex-col gap-12">
      <h3 className="about-in skills-heading text-center text-2xl md:text-3xl" style={{ "--i": firstIndex } as CSSProperties}>
        AWARDS
      </h3>
      {/* what the way in comes out at (`passage/laurels.ts`) */}
      <div data-beyond className="about-in" style={{ "--i": firstIndex + 1 } as CSSProperties}>
        <div ref={wallRef} className={`wall wall-${id}`}>
          {layout.trail && !still && <Trail layout={layout} wallRef={wallRef} />}
          <Story serve={serve} away={away} still={still} />
          <ul className="contents">
            {layout.spots.flatMap((spot) => {
              const award = ALL.get(spot.object);
              return award ? [<WallAward key={spot.object} award={award} spot={spot} ground={layout.ground} still={still} enrol={enrol} />] : [];
            })}
          </ul>
          {!still && Array.from({ length: BALLS }, (_, i) => <SmallBall key={i} className="wall-flyer" />)}
        </div>
      </div>
    </section>
  );
}

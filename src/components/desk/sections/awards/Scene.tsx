import type { CSSProperties, ReactNode } from "react";
import { AWARDS, TENNIS, type Award } from "@/lib/site";
import { AWARD_ART, TALLEST } from "../awardArt";
import { Label } from "../trophyShelf";
import { Drawn, Gear, Moving, px, useMove } from "./Drawn";
import { UNDER, type Stand, type View } from "./layouts";

/**
 * Part of the trophy case (`layouts/`): what's in it, its awards and its gear.
 * Each has a move of its own for when it's hovered (`moves.ts`).
 */

const ALL = new Map([...AWARDS, ...TENNIS.awards].map((award) => [award.object, award]));

function StoodAward({ award, stand, still }: { award: Award; stand: Stand; still: boolean }) {
  const { object } = award;
  const { w, h } = AWARD_ART[object];
  const { look, hover } = useMove(object, still);
  const { x, y, wide } = stand;
  return (
    <li
      data-award={object}
      data-lit={look.step > 0 || undefined}
      className="scene-award"
      // (its picture on a whole pixel of the scene's)
      style={{ "--x": Math.round(x - w / 2) + w / 2, "--y": y - TALLEST, "--wide": wide, "--under": UNDER } as CSSProperties}
      {...hover}
    >
      <svg viewBox={`0 ${h - TALLEST} ${w} ${TALLEST}`} shapeRendering="crispEdges" aria-hidden className="award-art" style={{ "--w": w, "--h": TALLEST, "--rise": 0 } as CSSProperties}>
        <Moving it={object} look={look} />
      </svg>
      <Label award={award} />
    </li>
  );
}

function Stands({ name, stands, still }: { name: string; stands: readonly Stand[]; still: boolean }) {
  return (
    <>
      {/* (its banner's drawn, with the shelf) */}
      <h4 className="sr-only">{name}</h4>
      <ul className="contents">
        {stands.flatMap((stand) => {
          const award = ALL.get(stand.object);
          return award ? [<StoodAward key={stand.object} award={award} stand={stand} still={still} />] : [];
        })}
      </ul>
    </>
  );
}

export function Scene({ view, still, className = "", children }: { view: View; still: boolean; className?: string; children?: ReactNode }) {
  const { w, h, things, school, tennis, gear = [], fill, cast } = view;
  return (
    <div className={`scene ${className}`} style={{ "--w": w, "--h": h } as CSSProperties}>
      {things.map(({ art, x, y, fill: own }, i) => (
        <Drawn key={i} art={art} fill={own ?? fill} cast={cast} className="scene-thing" style={{ left: px(x), top: px(y) }} />
      ))}
      {school && <Stands name="School" stands={school} still={still} />}
      {tennis && <Stands name="Tennis" stands={tennis} still={still} />}
      {children}
      {gear.map((piece) => (
        <Gear key={piece.gear} {...piece} still={still} fill={fill} cast={cast} />
      ))}
    </div>
  );
}

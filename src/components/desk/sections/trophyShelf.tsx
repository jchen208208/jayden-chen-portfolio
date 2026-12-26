"use client";

import { useState, type CSSProperties } from "react";
import { AWARDS, type Award, type AwardObject } from "@/lib/site";
import { useSlotReel, type ReelTiming } from "@/hooks/useSlotReel";
import { DESK_FILL } from "../pixel/palette";
import { AWARD_ART, TALLEST } from "./awardArt";
import { toPaths } from "./pixelArt";

/**
 * About's awards: a wall shelf under the contact sheet with one thing on it
 * per award — a cup, a medal on its stand, a plaque, a framed certificate, a
 * rosette — and a label under each, like a museum's. Pixel art, the desk's
 * own: its greys, its lighting, its pixel (`awardArt.ts`).
 *
 * Hovering one lights it: it hops and swings on the elastic overshoot the
 * Projects and Experience pictures use and turns from grey to the light's
 * shades, pewter to gold, and its rank spins on the slot reels and lands
 * amber. The labels read without any of that. All of it but the reel is CSS
 * (`.shelf-*` / `.award-*` in globals.css), and so is how many stand on a
 * shelf: a narrow page hangs a second one.
 */

/** the rank's spin on hover — Experience's dates' timing */
const RANK_REEL: ReelTiming = {
  firstLandMs: 110,
  landWindowMs: 320,
  jitterMs: 15,
  fastMs: 40,
  slowMs: 130,
  decelMs: 200,
};

/** each grey once its award is lit: the light's shades, in the same order */
const LIT: Record<string, string> = {
  a: DESK_FILL.v,
  m: DESK_FILL.w,
  c: DESK_FILL.x,
  e: DESK_FILL.y,
  b: DESK_FILL.z,
  k: "color-mix(in srgb, var(--glow-deep) 60%, #000)",
};

const STROKES = Object.fromEntries(
  Object.entries(AWARD_ART).map(([object, art]) => [object, toPaths(art.rows(), LIT)]),
) as Record<AwardObject, ReturnType<typeof toPaths>>;

/** an award's object, in a box as tall as the tallest, so they all stand on
 *  its bottom edge */
function AwardObjectArt({ object }: { object: AwardObject }) {
  const { w, h } = AWARD_ART[object];
  return (
    <svg
      viewBox={`0 ${h - TALLEST} ${w} ${TALLEST}`}
      shapeRendering="crispEdges"
      aria-hidden
      className="award-art"
      style={{ "--w": w, "--h": TALLEST } as CSSProperties}
    >
      {STROKES[object].map(({ letter, d }) => (
        <path
          key={letter}
          d={d}
          style={{ fill: `color-mix(in srgb, ${LIT[letter]} calc(var(--lit) * 100%), ${DESK_FILL[letter]})` }}
        />
      ))}
    </svg>
  );
}

function AwardItem({ award }: { award: Award }) {
  // bumped on each hover — every bump spins the rank
  const [spins, setSpins] = useState(0);
  const rank = useSlotReel(award.rank.toUpperCase(), { play: spins, timing: RANK_REEL });

  return (
    <li
      className="award"
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") setSpins((n) => n + 1);
      }}
    >
      <AwardObjectArt object={award.object} />
      <span aria-hidden className="shelf-board" />
      <span aria-hidden className="shelf-brackets" />
      <div className="award-label">
        {/* the reel's text is decoration while it spins */}
        <span className="award-rank font-screen uppercase leading-none">
          <span aria-hidden>{rank}</span>
          <span className="sr-only">{award.rank}</span>
        </span>
        <span className="font-title text-sm uppercase leading-tight tracking-wide text-white md:text-base">
          {award.title}
        </span>
        <span className="font-mono text-[11px] uppercase tracking-wide text-white/50">
          {award.org} · {award.date.slice(0, 4)}
        </span>
        {award.summary && (
          <span className="font-mono text-xs leading-snug text-white/60">{award.summary}</span>
        )}
      </div>
    </li>
  );
}

export function TrophyShelf({
  firstIndex,
}: {
  /** where the shelf comes in the page's order of arrival (`--i`) */
  firstIndex: number;
}) {
  const awards = [...AWARDS].sort((a, b) => b.date.localeCompare(a.date));

  return (
    // wider than the page's column: out past both its sides, to 80rem or
    // just short of the window's edges
    <section
      aria-label="Awards"
      className="@container mx-[calc(50%-min(47vw,40rem))] flex flex-col gap-12"
    >
      <h3
        className="about-in skills-heading text-center text-2xl md:text-3xl"
        style={{ "--i": firstIndex } as CSSProperties}
      >
        AWARDS
      </h3>
      <ul className="about-in shelf" style={{ "--i": firstIndex + 1 } as CSSProperties}>
        {awards.map((award) => (
          <AwardItem key={award.title} award={award} />
        ))}
      </ul>
    </section>
  );
}

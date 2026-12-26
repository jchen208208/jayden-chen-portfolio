"use client";

import type { CSSProperties } from "react";
import { AWARDS, type Award } from "@/lib/site";
import { AwardFigure, useAwardHover } from "./awardFigure";

/**
 * About's awards: a wall shelf under the contact sheet with one thing on it
 * per award — a cup, a medal on its stand, a plaque, a framed certificate, a
 * rosette — and a label under each, like a museum's. Pixel art, the desk's
 * own: its greys, its lighting, its pixel (`awardArt.ts`).
 *
 * Hovering one, it rises a little as a band of light crosses it, from grey to
 * the light's shades, pewter to gold (`awardShine.ts`), and its rank with it.
 * How many stand on a shelf is CSS's (`.shelf-*` / `.award-*` in
 * globals.css): a narrow page hangs a second one.
 */

function Label({ award }: { award: Award }) {
  return (
    <div className="award-label">
      <span className="award-rank font-screen uppercase leading-none">{award.rank}</span>
      <span className="font-title text-sm uppercase leading-tight tracking-wide text-white md:text-base">
        {award.title}
      </span>
      <span className="font-mono text-[11px] uppercase tracking-wide text-white/50">
        {award.org} · {award.date.slice(0, 4)}
      </span>
      {award.summary && <span className="font-mono text-xs leading-snug text-white/60">{award.summary}</span>}
    </div>
  );
}

function AwardItem({ award }: { award: Award }) {
  const { lit, figure, hover } = useAwardHover(award.object);
  return (
    <li className="award" data-lit={lit || undefined} {...hover}>
      <AwardFigure {...figure} />
      <span aria-hidden className="shelf-board" />
      <span aria-hidden className="shelf-brackets" />
      <Label award={award} />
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

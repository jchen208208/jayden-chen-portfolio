"use client";

import type { CSSProperties } from "react";
import { AWARDS, TENNIS, type Award } from "@/lib/site";
import { AwardFigure, useAwardHover } from "./awardFigure";

/**
 * About's awards: a wall shelf under the contact sheet with one thing on it
 * per award — a cup, a medal on its stand, a plaque, a framed certificate, a
 * rosette — and a label under each, like a museum's. Under it there's one for
 * tennis, with how that came about over it. Pixel art, the desk's own: its
 * greys, its lighting, its pixel (`awardArt.ts`, `tennisArt.ts`).
 *
 * Hovering one, it rises a little as a band of light crosses it, from grey to
 * the light's shades, pewter to gold (`awardShine.ts`), and its rank with it.
 * How many stand on a shelf is CSS's (`.shelf-*` / `.award-*` in
 * globals.css): a narrow page hangs a second one.
 */

export function Label({ award }: { award: Award }) {
  return (
    <div className="award-label">
      <span className="award-rank font-screen uppercase leading-none">{award.rank}</span>
      <span className="font-title text-sm uppercase leading-tight tracking-wide text-white md:text-base">
        {award.title}
      </span>
      {(award.org || award.date) && (
        <span className="font-mono text-[11px] uppercase tracking-wide text-white/50">
          {[award.org, award.date?.slice(0, 4)].filter(Boolean).join(" · ")}
        </span>
      )}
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

function Shelf({ awards, six }: { awards: readonly Award[]; six?: boolean }) {
  return (
    <ul className={six ? "shelf shelf-six" : "shelf"}>
      {awards.map((award) => (
        <AwardItem key={`${award.rank} ${award.title}`} award={award} />
      ))}
    </ul>
  );
}

const newestFirst = [...AWARDS].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));

export function TrophyShelf({
  firstIndex,
}: {
  /** where the shelves come in the page's order of arrival (`--i`) */
  firstIndex: number;
}) {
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
      {/* what the way in comes out at, the second shelf a little after the
          first (`passage/laurels.ts`) */}
      <div data-beyond className="about-in flex flex-col gap-28" style={{ "--i": firstIndex + 1 } as CSSProperties}>
        <Shelf awards={newestFirst} />
        <section data-later aria-labelledby="tennis-title" className="flex flex-col gap-10">
          <div className="mx-auto flex max-w-[48rem] flex-col gap-6 px-4">
            <h4 id="tennis-title" className="skills-heading text-center text-xl md:text-2xl">
              TENNIS
            </h4>
            <p className="font-mono text-base leading-relaxed text-white/85 md:text-lg">{TENNIS.story.join(" ")}</p>
          </div>
          <Shelf awards={TENNIS.awards} six />
        </section>
      </div>
    </section>
  );
}

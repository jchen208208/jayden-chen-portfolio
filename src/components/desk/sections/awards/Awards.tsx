"use client";

import type { CSSProperties } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { TrophyCase, type InsideId } from "./TrophyCase";
import "./awards.css";

/**
 * About's awards, in a trophy case as big as the window: school's on one shelf
 * and tennis's on another, with how the tennis came about and my week further
 * in. Flat pixel art on the desk's pixel: silver, in its greys, with only the
 * details in the light (`ink.ts`).
 */

export function Awards({
  inside,
  firstIndex,
}: {
  inside: InsideId;
  /** where the awards come in the page's order of arrival (`--i`) */
  firstIndex: number;
}) {
  const still = usePrefersReducedMotion();
  return (
    <section aria-label="Awards" className="@container awards">
      <h3 className="about-in skills-heading text-center text-2xl md:text-3xl" style={{ "--i": firstIndex } as CSSProperties}>
        {/* (what moves it once they're here: `inside.ts`) */}
        <span data-title className="inline-block">
          AWARDS
        </span>
      </h3>
      {/* what the way in comes out at (`passage/laurels.ts`) */}
      <div data-beyond className="about-in" style={{ "--i": firstIndex + 1 } as CSSProperties}>
        <TrophyCase inside={inside} still={still} />
      </div>
    </section>
  );
}

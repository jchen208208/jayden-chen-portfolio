"use client";

import Image from "next/image";
import { useCallback, useRef, type ReactNode } from "react";
import { PLACES } from "@/lib/site";
import { Writing, wordsIn } from "../../hand/Writing";
import { Pinned, goTo } from "../../scroll/Pinned";
import { rack, shownAt } from "./rackArt";
import { STOPS } from "./stops";

/** a stamp, its edge torn along the holes: a plane over a hill */
const STAMP = "M1 0h1v1h1V0h1v1h1V0h1v1h1V0h1v1h1V0h1v1h1V0h1v1h1v1h1v1h-1v1h1v1h-1v1h1v1h-1v1h1v1h-1v1h1v1h-1v1h1v1h-1v1h1v1h-1v1h1v1h-2v1h-1v-1h-1v1h-1v-1H9v1H8v-1H7v1H6v-1H5v1H4v-1H3v1H2v-1H0v-1h1v-1H0v-1h1v-1H0v-1h1v-1H0v-1h1V9H0V8h1V7H0V6h1V5H0V4h1V3H0V2h1z";

export function PostcardRack({ children }: { children?: ReactNode }) {
  const cards = useRef<HTMLDivElement>(null);
  const names = useRef<HTMLUListElement>(null);
  const begin = useCallback((stage: HTMLElement) => rack({ cards: [...cards.current!.children] as HTMLElement[], names: [...names.current!.querySelectorAll("button")] })(stage), []);
  return (
    <Pinned screens={3.6} begin={begin} label="Places I've been" className="next rack">
      <div ref={cards} className="rack-cards">
        {STOPS.map(({ slug, label, image, back }, n) => (
          <button
            key={slug}
            type="button"
            aria-label={`${label}: turn it over`}
            className="rack-card"
            onClick={(e) => e.currentTarget.toggleAttribute("data-flipped")}
          >
            <span className="rack-turn">
              <span className="rack-face next-photo">
                <Image src={image} alt={label} fill sizes="40rem" className="object-cover" />
              </span>
              <span className="rack-face rack-back hand">
                <span className="rack-words">
                  <Writing words={wordsIn(back)} seed={n + 2} />
                  <span className="rack-from">
                    <Writing words={wordsIn("– Jayden")} seed={n + 9} />
                  </span>
                </span>
                <span className="rack-to">
                  <svg viewBox="0 0 15 19" shapeRendering="crispEdges" aria-hidden className="rack-stamp">
                    <path d={STAMP} fill="var(--glow)" />
                    <path d="M2 14h2v-2h2v-2h2v2h1v1h2v1h2v3H2z" fill="var(--glow-bronze)" />
                    <path d="M4 5h3V3h1v2h3v1H8v2H7V6H4z" fill="var(--screen-deep)" />
                  </svg>
                  <span className="rack-place">
                    <Writing words={wordsIn(label)} seed={n + 5} />
                  </span>
                  <i />
                  <i />
                </span>
              </span>
            </span>
          </button>
        ))}
      </div>
      <h3 className="skills-heading next-title">{PLACES.title}</h3>
      <ul ref={names} className="rack-names">
        {STOPS.map(({ slug, label }, n) => (
          <li key={slug}>
            <button type="button" onClick={(e) => goTo(e.currentTarget, shownAt(n, STOPS.length))}>
              {label}
            </button>
          </li>
        ))}
      </ul>
      {children}
    </Pinned>
  );
}

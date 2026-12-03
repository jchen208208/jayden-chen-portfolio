"use client";

import { useEffect, useState } from "react";
import { useInView } from "@/hooks/useInView";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { DIGITS, SCREEN_REEL, useSlotReel } from "@/hooks/useSlotReel";
import type { HeadlineFigure } from "@/lib/research";

/** each figure starts spinning this long after the one before it */
const STAGGER_MS = 260;

function Figure({ figure, play }: { figure: HeadlineFigure; play: number }) {
  const spun = useSlotReel(figure.value, { play, startScrambled: true, timing: SCREEN_REEL, glyphs: DIGITS });
  // with reduced motion the reel never runs, so it would keep the scramble
  const shown = usePrefersReducedMotion() ? figure.value : spun;

  return (
    <div className="rs-figure">
      <p className="rs-figure-value font-screen" aria-label={figure.value}>
        <span aria-hidden>{shown}</span>
      </p>
      <p className="text-sm leading-snug text-white/85">{figure.label}</p>
      <p className="text-xs leading-relaxed text-white/45">{figure.note}</p>
    </div>
  );
}

/**
 * The paper's headline, across more of the page than the column: the one
 * sentence, then its three figures, which spin in like the desk screens'
 * names, one after another, when the band first comes into view.
 */
export function HeadlineBand({ lede, figures }: { lede: string; figures: HeadlineFigure[] }) {
  const [ref, inView] = useInView<HTMLElement>();
  const [played, setPlayed] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const timers = figures.map((_, i) => window.setTimeout(() => setPlayed(i + 1), i * STAGGER_MS));
    return () => timers.forEach(window.clearTimeout);
  }, [inView, figures]);

  return (
    <section ref={ref} className="rs-wide rs-headline">
      <p className="rs-lede font-title">{lede}</p>
      <div className="rs-figures">
        {figures.map((f, i) => (
          <Figure key={f.value} figure={f} play={played > i ? 1 : 0} />
        ))}
      </div>
    </section>
  );
}

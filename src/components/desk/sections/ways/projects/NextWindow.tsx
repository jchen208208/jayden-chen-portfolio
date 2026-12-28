"use client";

import { useCallback, useRef } from "react";
import { PROJECT_PAGES } from "@/lib/site";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { easeInOut, share } from "../../passage/stage";
import { ProjectWindow } from "../../projects";
import { RotomWindow } from "../../rotomWindow";
import { Board, Row } from "../../scroll/Board";
import { Pinned, type Player } from "../../scroll/Pinned";
import { scrollerOf } from "../../scroll/scrolled";
import { placeAtTop, useOnward } from "../onward";
import { PAGE, lab } from "./lab";
import "../onward.css";

/**
 * Development only: at the end of a project's page the next one's window is
 * waiting. Going on scrolling, it grows till it's where that page has it, and
 * then that's the page it is. Scrolled back up before then, it goes back.
 */

/** how big it is to begin with, and where its top is down the window */
const SMALL = 0.5;
const REST = 0.34;

export function NextWindow({ slug }: { slug: string }) {
  const { page } = lab.use();
  const reduced = usePrefersReducedMotion();
  const next = PROJECT_PAGES[PROJECT_PAGES.findIndex((one) => one.slug === slug) + 1];
  const ref = useRef<HTMLDivElement>(null);
  const on = page === "next" && !reduced && !!next;
  const go = useOnward(on ? `/projects/${next.slug}` : null, ref);

  const begin = useCallback(
    (stage: HTMLElement): Player => {
      const scroller = scrollerOf(stage)!;
      const [ghost, back, hint] = [".onward-page", ".onward-back", ".onward-hint"].map((one) => stage.querySelector<HTMLElement>(one)!);
      const [hero, heading] = [scroller.querySelector<HTMLElement>("article > .proj-card")!, scroller.querySelector<HTMLElement>("button.section-title")!];
      let at = { x: 0, y: 0, w: 0, h: 0 };
      let h = 0;
      return {
        size(_, tall) {
          h = tall;
          at = placeAtTop(hero, scroller);
          ghost.style.cssText = `left:${at.x}px;top:${at.y}px;width:${at.w}px;transform-origin:50% 0`;
          const b = placeAtTop(heading, scroller);
          back.style.cssText = `left:${b.x}px;top:${b.y}px`;
          hint.style.top = `${h * REST - 44}px`;
        },
        play(p) {
          const k = easeInOut(share(p, 0.06, 0.97));
          const size = SMALL + (1 - SMALL) * k;
          ghost.style.transform = k < 1 ? `translateY(${((h * REST - at.y) * (1 - k)).toFixed(1)}px) scale(${size.toFixed(4)})` : "";
          hint.style.opacity = String(1 - share(p, 0.05, 0.3));
          back.style.opacity = String(share(p, 0.8, 0.97));
          if (p >= 1) go();
        },
      };
    },
    [go],
  );

  return (
    <div ref={ref}>
      {on && (
        <Pinned screens={0.95} begin={begin} label={`Next project: ${next.name}`} className="onward">
          <p className="onward-hint">Next project ↓</p>
          <p aria-hidden className="onward-back skills-heading section-title text-left text-[clamp(1.5rem,5vw,2.25rem)] uppercase leading-none">
            ← Projects
          </p>
          <div aria-hidden inert className="onward-page font-mono">
            <div className="proj-card relative">
              {next.frame === "rotom" ? (
                <RotomWindow project={next} sizes="(min-width: 768px) 17rem, 45vw" eager />
              ) : (
                <ProjectWindow project={{ ...next, image: next.pageImage ?? next.image }} sizes="(min-width: 768px) 46rem, 100vw" eager file={false} />
              )}
            </div>
            <div className="flex flex-col gap-3">
              <p className="font-title text-[clamp(1.75rem,5vw,2.75rem)] uppercase leading-tight tracking-wide">{next.name}</p>
              <p className="font-screen text-2xl uppercase leading-none text-[var(--glow)]">{next.period}</p>
            </div>
          </div>
        </Pinned>
      )}
      <Board>
        <Row label="The end of the page" options={PAGE} on={page} onPick={(id) => lab.pick({ page: id as keyof typeof PAGE })} />
      </Board>
    </div>
  );
}

"use client";

import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { ContactSheet } from "../contactSheet";
import { Awards } from "../awards/Awards";
import { further } from "../awards/inside";
import { onScrolled, scrollerOf } from "../scroll/scrolled";
import { SCREENS, laurels } from "./laurels";
import { onRelight, readInks, share, type Box, type Showing } from "./stage";
import "./passage.css";

/**
 * About's film and its awards, and the way from one to the other as the page
 * scrolls: in through a laurel wreath (`laurels.ts`), drawn from how far the
 * page has scrolled and nothing else, so it runs backwards too and stops where
 * the scroll does. By its end the awards have the window to themselves.
 *
 * The wreath and the awards are on a stage the size of the window, pinned
 * (`position: sticky`) for as long as the page is made taller than it needs to
 * be, and pulled up over the intro so that it's under the film from the start:
 * the wreath waits below the film, and comes up the page with it. The film
 * starts out exactly where it'd be without any of this, and goes on up the
 * page and out.
 *
 * Where there's something further in, behind the awards, it's pinned a while
 * longer once they've been scrolled through, to get to it (`awards/inside.ts`).
 * And then for as long as whatever comes next wants it under it (`hold`).
 *
 * With reduced motion nothing's pinned: the awards follow the film.
 */

/** it starts as the film's bottom edge gets this far up the window (a share of
 *  its height, from the top). In a window so tall the film's already past there
 *  it starts at once */
const UNDER = 0.75;
/** from how far through the awards can be used: by then they're all there to
 *  see, if not quite still */
const LIVE = 0.8;
/** px short of its end that it's done (and past the awards that going further
 *  in begins): on a screen that's scaled, the page can
 *  stop scrolling a fraction of one before that */
const NEAR_ENOUGH = 2;
/** the longest it waits for a quiet moment, ms. A busy computer might never
 *  have one, and what's under the film would never show */
const PATIENCE = 300;

/** does something once there's nothing better to do. (Safari can't say when
 *  that is, so there it's soon, and not for long) */
function whenIdle(work: IdleRequestCallback) {
  if ("requestIdleCallback" in window) requestIdleCallback(work, { timeout: PATIENCE });
  else
    setTimeout(() => {
      const until = performance.now() + 8;
      work({ didTimeout: false, timeRemaining: () => Math.max(0, until - performance.now()) });
    }, 30);
}

/** `hold`: how much further, in windows, it stays pinned once it's all been got
 *  to. What comes next is scrolled on over it */
export function Passage({ active, hold }: { active: boolean; hold: number }) {
  const reduced = usePrefersReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const reelRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const filmRef = useRef<HTMLDivElement>(null);
  const awardsRef = useRef<HTMLDivElement>(null);
  const hallRef = useRef<HTMLDivElement>(null);
  const layersRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const holder = reelRef.current;
    const stage = stageRef.current;
    const film = filmRef.current;
    const awards = awardsRef.current;
    const hall = hallRef.current;
    const layers = layersRef.current;
    const scroller = root && scrollerOf(root);
    if (reduced || !root || !holder || !stage || !film || !awards || !hall || !layers || !scroller) return;

    root.dataset.pinned = "";
    let gone = false;
    const player = laurels(layers, hall);
    let runway = 1;
    // how much taller than the window the awards are, scrolled through after
    let over = 0;
    // and how far it scrolls after that, to what's further in
    const beyond = further(hall);
    let inward = 0;
    // how far down the stage the film is
    let down = 0;
    let box: Box | null = null;
    let inks = readInks();
    // how far through it was when it was last drawn, and what that showed
    let shown: { p: number; showing: Showing } | null = null;

    // What's left of getting it ready. It's done in idle moments, so the
    // section opens as smoothly as ever, or all at once if it's wanted already
    let steps: Generator<void, void> | null = null;
    let waiting = false;
    const step = () => {
      if (!steps?.next().done) return;
      steps = null;
      shown = null;
    };
    const idly: IdleRequestCallback = (deadline) => {
      waiting = false;
      if (gone) return;
      do step();
      while (steps && deadline.timeRemaining() > 2);
      if (steps) wait();
      else draw();
    };
    const wait = () => {
      if (waiting) return;
      waiting = true;
      whenIdle(idly);
    };
    const prepare = () => {
      if (!box) return;
      steps = player.ready(box, inks);
      wait();
    };

    const draw = () => {
      const past = scroller.getBoundingClientRect().top - root.getBoundingClientRect().top;
      const p = share(past, 0, runway - NEAR_ENOUGH);
      if (p > 0 && p < 1) while (steps) step();
      if (shown?.p !== p) shown = { p, showing: player.play(p) };
      const { film: filmOn, awards: awardsOn } = shown.showing;
      film.inert = !filmOn;
      film.style.visibility = filmOn ? "" : "hidden";
      // unseen, but still there for a screen reader
      awards.style.opacity = awardsOn ? "" : "0";
      awards.style.pointerEvents = awardsOn && p >= LIVE ? "auto" : "";
      // promoted only while it moves, so it's drawn afresh, and sharp, once it stops
      hall.style.willChange = awardsOn && p < 1 ? "transform" : "";
      hall.style.transform = over && past > runway ? `translateY(${-Math.min(over, past - runway)}px)` : "";
      beyond?.play(share(past - runway - over, NEAR_ENOUGH, inward - NEAR_ENOUGH));
    };

    const measure = () => {
      const reel = film.querySelector<HTMLElement>(".film-reel");
      if (!reel || !scroller.clientHeight) return;
      const [w, h] = [stage.clientWidth, scroller.clientHeight];
      root.style.setProperty("--window", `${h}px`);
      const natural = root.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop + down;
      down = Math.max(0, Math.round(Math.min(h * UNDER - reel.offsetHeight - reel.offsetTop, natural)));
      runway = Math.round(h * SCREENS);
      holder.style.height = stage.style.height = `${h}px`;
      stage.style.marginTop = `${-h}px`;
      over = Math.max(0, hall.offsetHeight - h);
      inward = beyond ? Math.round(h * beyond.screens) : 0;
      root.style.height = `${h + runway + over + inward + Math.round(h * hold)}px`;
      root.style.marginTop = `${-down}px`;
      film.style.top = `${down}px`;
      hall.style.transformOrigin = `50% ${h / 2}px`;

      const edge = down + reel.offsetTop;
      const next: Box = {
        w,
        h,
        px: h > w * 1.3 ? 6 : 3,
        runway,
        reel: { top: edge, bottom: edge + reel.offsetHeight },
      };
      if (JSON.stringify(next) !== JSON.stringify(box)) {
        box = next;
        prepare();
      }
      draw();
    };

    measure();

    const unfollow = onScrolled(scroller, draw);
    // the window, or anything that decides where the film is or how tall the
    // awards are, has changed size…
    const ro = new ResizeObserver(measure);
    for (const el of [scroller, film.firstElementChild, hall, root.parentElement?.previousElementSibling]) if (el) ro.observe(el);
    // …or the desk's section view has put its cards where they go
    const mo = new MutationObserver(measure);
    const cards = root.closest("[data-cards-revealed]");
    if (cards) mo.observe(cards, { attributes: true, attributeFilter: ["style", "data-cards-revealed"] });
    const stop = onRelight(() => {
      inks = readInks();
      prepare();
      draw();
    });

    return () => {
      gone = true;
      steps = null;
      stop();
      unfollow();
      ro.disconnect();
      mo.disconnect();
      player.remove();
      beyond?.remove();
      delete root.dataset.pinned;
      film.inert = false;
      root.style.height = root.style.marginTop = "";
      root.style.removeProperty("--window");
      for (const el of [holder, stage, film, awards, hall]) el.style.cssText = "";
    };
  }, [reduced, hold]);

  return (
    <div ref={rootRef} className="passage">
      <div ref={reelRef} className="passage-reel">
        <div ref={filmRef} className="passage-film">
          <ContactSheet active={active} firstIndex={2} />
        </div>
      </div>
      <div ref={stageRef} className="passage-stage">
        <div ref={layersRef} aria-hidden />
        <div ref={awardsRef} className="passage-awards">
          <div ref={hallRef} className="passage-hall">
            <Awards firstIndex={3} />
          </div>
        </div>
      </div>
    </div>
  );
}

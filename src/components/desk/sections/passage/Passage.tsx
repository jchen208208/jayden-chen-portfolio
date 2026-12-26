"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { ContactSheet } from "../contactSheet";
import { TrophyShelf } from "../trophyShelf";
import { SCREENS, laurels } from "./laurels";
import { onRelight, readInks, share, type Box } from "./stage";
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
 * With reduced motion nothing's pinned: the awards just follow the film.
 */

/** it starts as the film's bottom edge gets this far up the window (a share of
 *  its height, from the top). In a window so tall the film's already past there
 *  it starts at once */
const UNDER = 0.75;
/** px short of its end that it's done: on a screen that's scaled, the page can
 *  stop scrolling a fraction of one before that */
const NEAR_ENOUGH = 2;
/** how many frames it goes on looking for once the page has stopped scrolling */
const LINGER = 4;

/** whatever scrolls `el`: the desk's section view, or a section's own page */
function scrollerOf(el: HTMLElement) {
  let at = el.parentElement;
  while (at && !/auto|scroll/.test(getComputedStyle(at).overflowY)) at = at.parentElement;
  return at;
}

/** the longest it waits for a quiet moment, ms. A busy computer might never
 *  have one, and the wreath would never show */
const PATIENCE = 300;

/** does something once there's nothing better to do. (Safari can't say when
 *  that is, so there it's just soon) */
function whenIdle(work: () => void) {
  if ("requestIdleCallback" in window) requestIdleCallback(work, { timeout: PATIENCE });
  else setTimeout(work, 30);
}

export function Passage({ active }: { active: boolean }) {
  const reduced = usePrefersReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const holderRef = useRef<HTMLDivElement>(null);
  const filmRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const awardsRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const holder = holderRef.current;
    const film = filmRef.current;
    const stage = stageRef.current;
    const awards = awardsRef.current;
    const canvas = canvasRef.current;
    const scroller = root && scrollerOf(root);
    if (reduced || !root || !holder || !film || !stage || !awards || !canvas || !scroller) return;

    root.dataset.pinned = "";
    const wreath = laurels(canvas, awards);
    let gone = false;
    let box: Box | null = null;
    let inks = readInks();
    // how far down the stage the film is
    let down = 0;
    // how much taller than the window the awards are, scrolled through after
    let over = 0;
    // how far through it was when it was last drawn, and whether the awards
    // could be seen then
    let shown = -1;
    let awardsOn = false;

    // It's got ready, for a new size or a new light, in an idle moment, so the
    // section opens as smoothly as ever, or at once if it's wanted already
    let due = false;
    const make = () => {
      if (!due || !box) return;
      due = false;
      wreath.ready(box, inks);
      shown = -1;
    };
    const prepare = () => {
      if (due) return;
      due = true;
      whenIdle(() => {
        if (gone) return;
        make();
        draw();
      });
    };

    const draw = () => {
      if (!box) return;
      const past = scroller.getBoundingClientRect().top - root.getBoundingClientRect().top;
      const p = share(past, 0, box.runway - NEAR_ENOUGH);
      if (p > 0 && p < 1) make();
      if (shown !== p) {
        shown = p;
        awardsOn = wreath.play(p);
      }
      const filmOn = p < 1 && past < box.edge;
      film.inert = !filmOn;
      film.style.visibility = filmOn ? "" : "hidden";
      // unseen, but still there for a screen reader
      awards.style.opacity = awardsOn ? "" : "0";
      awards.style.pointerEvents = p < 1 ? "" : "auto";
      // promoted only while it moves, so it's drawn afresh, and sharp, once it stops
      awards.style.willChange = awardsOn && p < 1 ? "transform" : "";
      awards.style.transform = over && past > box.runway ? `translateY(${-Math.min(over, past - box.runway)}px)` : "";
    };

    const measure = () => {
      const reel = film.querySelector<HTMLElement>(".film-reel");
      const [w, h] = [stage.clientWidth, scroller.clientHeight];
      if (!reel?.offsetHeight || !h) return;
      const natural = root.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop + down;
      down = Math.max(0, Math.round(Math.min(h * UNDER - reel.offsetHeight - reel.offsetTop, natural)));
      const runway = Math.round(h * SCREENS);
      holder.style.height = stage.style.height = `${h}px`;
      stage.style.marginTop = `${-h}px`;
      film.style.top = `${down}px`;
      over = Math.max(0, awards.offsetHeight - h);
      // it ends where the page does, over whatever its ancestors leave empty
      // under it (the desk's section view only settles how much as it opens)
      let under = 0;
      for (let at = root.parentElement; at && at !== scroller; at = at.parentElement) under += parseFloat(getComputedStyle(at).paddingBottom);
      root.style.height = `${h + runway + over}px`;
      root.style.marginTop = `${-down}px`;
      root.style.marginBottom = `${-under}px`;

      const next: Box = { w, h, px: h > w * 1.3 ? 6 : 3, runway, edge: down + reel.offsetTop + reel.offsetHeight };
      if (JSON.stringify(next) !== JSON.stringify(box)) {
        box = next;
        prepare();
      }
      draw();
    };
    measure();

    // it's drawn in the same frame the page moves in, or it'd trail behind the
    // film: whatever scrolls the page smoothly does it at the start of one
    let raf = 0;
    let still = 0;
    const follow = () => {
      draw();
      raf = ++still < LINGER ? requestAnimationFrame(follow) : 0;
    };
    const onScroll = () => {
      still = 0;
      raf ||= requestAnimationFrame(follow);
    };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    // the window, or anything that decides where the film is or how tall the
    // awards are, has changed size…
    const ro = new ResizeObserver(measure);
    for (const el of [scroller, film.firstElementChild, awards, root.previousElementSibling]) if (el) ro.observe(el);
    // …or the desk's section view has put its cards where they go
    const mo = new MutationObserver(measure);
    const cards = root.closest("[data-cards-revealed]");
    if (cards) mo.observe(cards, { attributes: true, attributeFilter: ["style", "data-cards-revealed"] });
    const stop = onRelight(() => {
      inks = readInks();
      prepare();
      draw();
    });
    // the title's as wide as its own face, once that's come
    document.fonts.ready.then(() => {
      if (!gone) prepare();
    });

    return () => {
      gone = true;
      stop();
      scroller.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
      wreath.remove();
      delete root.dataset.pinned;
      film.inert = false;
      for (const el of [root, holder, film, stage, awards]) el.style.cssText = "";
    };
  }, [reduced]);

  return (
    <div ref={rootRef} className="passage">
      <div ref={holderRef} className="passage-reel">
        <div ref={filmRef} className="passage-film">
          <ContactSheet active={active} firstIndex={2} />
        </div>
      </div>
      <div ref={stageRef} className="passage-stage">
        <div ref={awardsRef} className="passage-awards">
          <TrophyShelf firstIndex={3} />
        </div>
        <canvas ref={canvasRef} aria-hidden className="about-in passage-wreath" style={{ "--i": 3 } as CSSProperties} />
      </div>
    </div>
  );
}

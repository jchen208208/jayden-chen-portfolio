"use client";

import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { ContactSheet, type FilmControls } from "../contactSheet";
import { Awards } from "../awards/Awards";
import { further } from "../awards/inside";
import { burn } from "./burn";
import { cup } from "./cup";
import { curtain } from "./curtain";
import { laurels } from "./laurels";
import { PassageLab, useChoice, type WayId } from "./PassageLab";
import { Room } from "./Room";
import { onRelight, readInks, share, type Box, type Showing, type Way } from "./stage";
import { throughFrame } from "./throughFrame";
import "./passage.css";

/**
 * About's film and its awards, and the way from one to the other as the page
 * scrolls. How the film gives way to them is one of a few (`Way`), each drawn
 * from how far the page has scrolled and nothing else, so it runs backwards
 * too and stops where the scroll does. By its end the awards have the window
 * to themselves.
 *
 * They're on a stage the size of the window, pinned (`position: sticky`) for
 * as long as the page is made taller than it needs to be, and pulled up over
 * the intro so that it's under the film from the start: what a way in has
 * waiting below the film is on it, and comes up the page with the film. That
 * starts out exactly where it'd be without any of this, and is either held
 * where it is once the stage is pinned, or goes on up the page and out.
 *
 * Where there's something further in, behind the awards, it's pinned a while
 * longer once they've been scrolled through, to get to it (`awards/inside.ts`).
 *
 * With reduced motion nothing's pinned: the awards follow the film. Either way
 * their room's the last thing on the page, and goes right to its end.
 */

const WAYS: Record<WayId, Way> = { cup, laurels, curtain, frame: throughFrame, burn };

/** it starts as the film's bottom edge gets this far up the window (a share of
 *  its height, from the top), or for a film that's held, as it gets to the
 *  middle. In a window so tall the film's already past there it starts at once */
const UNDER = 0.75;
/** once it's this far through, a film that's held can't be hovered, clicked or
 *  tabbed to */
const LET_GO = 0.03;
/** and from how far through the awards can be used: by then they're all there to
 *  see, if not quite still */
const LIVE = 0.8;
/** px short of its end that it's done (and past the awards that going further
 *  in begins): on a screen that's scaled, the page can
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

export function Passage({ active }: { active: boolean }) {
  const reduced = usePrefersReducedMotion();
  const { way, room, inside } = useChoice();
  const rootRef = useRef<HTMLDivElement>(null);
  const reelRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const filmRef = useRef<HTMLDivElement>(null);
  const awardsRef = useRef<HTMLDivElement>(null);
  const hallRef = useRef<HTMLDivElement>(null);
  const layersRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<FilmControls>(null);
  // how far down the awards it is, once they've been got to: another way in
  // keeps its place
  const place = useRef<number | null>(null);

  // over whatever its ancestors leave empty under it (the desk's section view
  // only settles how much as it opens)
  useEffect(() => {
    const root = rootRef.current;
    const scroller = root && scrollerOf(root);
    if (!root || !scroller) return;
    const sink = () => {
      let under = 0;
      for (let at = root.parentElement; at && at !== scroller; at = at.parentElement) under += parseFloat(getComputedStyle(at).paddingBottom);
      root.style.marginBottom = `${-under}px`;
    };
    sink();
    const mo = new MutationObserver(sink);
    const cards = root.closest("[data-cards-revealed]");
    if (cards) mo.observe(cards, { attributes: true, attributeFilter: ["style"] });
    return () => mo.disconnect();
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const holder = reelRef.current;
    const stage = stageRef.current;
    const film = filmRef.current;
    const awards = awardsRef.current;
    const hall = hallRef.current;
    const layers = layersRef.current;
    const controls = controlsRef.current;
    const scroller = root && scrollerOf(root);
    if (reduced || !root || !holder || !stage || !film || !awards || !hall || !layers || !controls || !scroller) return;

    const { screens, film: becomes, begin } = WAYS[way];
    const held = becomes === "held";
    root.dataset.pinned = becomes;
    let gone = false;
    const again = () => {
      if (gone) return;
      prepare();
      draw();
    };
    const player = begin({ layers, film, awards, hall, controls, again });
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
      const { film: filmOn, awards: awardsOn, moved, lit = 1, room = 1 } = shown.showing;
      root.style.setProperty("--hint", String(held ? 1 - share(p, 0, 0.05) : 1));
      film.inert = held ? p > LET_GO : !filmOn;
      film.style.visibility = filmOn ? "" : "hidden";
      // unseen, but still there for a screen reader
      awards.style.opacity = awardsOn ? "" : "0";
      awards.style.pointerEvents = awardsOn && p >= LIVE ? "auto" : "";
      hall.style.opacity = lit < 1 ? String(lit) : "";
      root.style.setProperty("--room", String(room));
      // promoted only while it moves, so it's drawn afresh, and sharp, once it stops
      hall.style.willChange = awardsOn && p < 1 ? "transform" : "";
      hall.style.transform = moved ?? (over && past > runway ? `translateY(${-Math.min(over, past - runway)}px)` : "");
      beyond?.play(share(past - runway - over, NEAR_ENOUGH, inward - NEAR_ENOUGH));
      place.current = awardsOn && p >= LIVE ? Math.max(0, past - runway) : null;
      root.toggleAttribute("data-arrived", p >= 1);
    };

    const measure = () => {
      const reel = film.querySelector<HTMLElement>(".film-reel");
      const track = film.querySelector<HTMLElement>(".film-track");
      if (!reel || !track?.childElementCount || !scroller.clientHeight) return;
      const [w, h] = [stage.clientWidth, scroller.clientHeight];
      root.style.setProperty("--window", `${h}px`);
      const natural = root.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop + down;
      const top = held ? (h - reel.offsetHeight) / 2 : h * UNDER - reel.offsetHeight;
      down = Math.max(0, Math.round(Math.min(top - reel.offsetTop, natural)));
      runway = Math.round(h * screens);
      holder.style.height = stage.style.height = `${h}px`;
      stage.style.marginTop = `${-h}px`;
      over = Math.max(0, hall.offsetHeight - h);
      inward = beyond ? Math.round(h * beyond.screens) : 0;
      root.style.height = `${h + runway + over + inward}px`;
      root.style.marginTop = `${-down}px`;
      film.style.top = `${down}px`;
      hall.style.transformOrigin = `50% ${h / 2}px`;

      const edge = down + reel.offsetTop;
      const cell = track.offsetWidth / track.childElementCount;
      // the picture in a frame, as `contactSheet.tsx` lays it out (mm of film)
      const photo = { w: (cell * 36) / 38, h: (cell * 27) / 38 };
      const next: Box = {
        w,
        h,
        px: h > w * 1.3 ? 6 : 3,
        runway,
        reel: { top: edge, bottom: edge + reel.offsetHeight },
        photo: { ...photo, x: (w - photo.w) / 2, y: edge + (cell * 5.8) / 38 },
      };
      if (JSON.stringify(next) !== JSON.stringify(box)) {
        box = next;
        prepare();
      }
      draw();
    };

    const stayed = place.current;
    measure();
    if (stayed !== null) {
      const start = scroller.scrollTop + root.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
      scroller.scrollTo({ top: Math.ceil(start + runway + stayed), behavior: "instant" });
    }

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
    for (const el of [scroller, film.firstElementChild, hall, root.previousElementSibling]) if (el) ro.observe(el);
    // …or the desk's section view has put its cards where they go
    const mo = new MutationObserver(measure);
    const cards = root.closest("[data-cards-revealed]");
    if (cards) mo.observe(cards, { attributes: true, attributeFilter: ["style", "data-cards-revealed"] });
    const stop = onRelight(() => {
      inks = readInks();
      again();
    });

    return () => {
      gone = true;
      steps = null;
      stop();
      scroller.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
      player.remove();
      beyond?.remove();
      delete root.dataset.pinned;
      delete root.dataset.arrived;
      film.inert = false;
      root.style.height = root.style.marginTop = "";
      for (const name of ["--hint", "--room", "--window"]) root.style.removeProperty(name);
      for (const el of [holder, stage, film, awards, hall]) el.style.cssText = "";
    };
  }, [reduced, way]);

  return (
    <div ref={rootRef} className="passage">
      <div ref={reelRef} className="passage-reel">
        <div ref={filmRef} className="passage-film">
          <ContactSheet active={active} firstIndex={2} controls={controlsRef} />
        </div>
      </div>
      <div ref={stageRef} className="passage-stage">
        <div ref={layersRef} aria-hidden />
        <PassageLab />
        <div ref={awardsRef} className="passage-awards">
          <div ref={hallRef} className="passage-hall">
            <Room kind={room} />
            <Awards inside={inside} firstIndex={3} />
          </div>
        </div>
      </div>
    </div>
  );
}

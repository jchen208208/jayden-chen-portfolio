"use client";

import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { ContactSheet, type FilmControls } from "../contactSheet";
import { TrophyShelf } from "../trophyShelf";
import { burn } from "./burn";
import { crowd } from "./crowd";
import { PassageLab, useChoice } from "./PassageLab";
import { Room } from "./Room";
import { onRelight, readInks, share, type Box, type Way } from "./stage";
import { throughFrame } from "./throughFrame";
import "./passage.css";

/**
 * About's film and its awards, and the way from one to the other as the page
 * scrolls: the film comes up to the middle of the window and is held there
 * while it gives way to the awards, which then have the window to themselves.
 * How it gives way is one of a few (`Way`), each drawn from how far the page
 * has scrolled and nothing else, so it runs backwards too and stops where the
 * scroll does.
 *
 * The two are laid over each other on a stage the size of the window, pinned
 * (`position: sticky`) for as long as the page is made taller than it needs
 * to be. The film starts out exactly where it'd be without any of this: the
 * stage is pulled up over the intro by as much as the film's down in it. In a
 * window so tall the film's already above its middle (a phone's) it's held
 * where it is.
 *
 * With reduced motion nothing's pinned: the awards follow the film. Either way
 * their room's the last thing on the page, and goes right to its end.
 */

const WAYS: Record<string, Way> = { frame: throughFrame, crowd, burn };

/** once it's this far through, the film can't be hovered, clicked or tabbed to */
const LET_GO = 0.03;
/** px short of its end that it's done: on a screen that's scaled, the page can
 *  stop scrolling a fraction of one before that */
const NEAR_ENOUGH = 2;

/** whatever scrolls `el`: the desk's section view, or a section's own page */
function scrollerOf(el: HTMLElement) {
  let at = el.parentElement;
  while (at && !/auto|scroll/.test(getComputedStyle(at).overflowY)) at = at.parentElement;
  return at;
}

/** does something once there's nothing better to do. (Safari can't say when
 *  that is, so there it's soon, and not for long) */
function whenIdle(work: IdleRequestCallback) {
  if ("requestIdleCallback" in window) requestIdleCallback(work);
  else
    setTimeout(() => {
      const until = performance.now() + 8;
      work({ didTimeout: false, timeRemaining: () => Math.max(0, until - performance.now()) });
    }, 30);
}

export function Passage({ active }: { active: boolean }) {
  const reduced = usePrefersReducedMotion();
  const { way, room } = useChoice();
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const filmRef = useRef<HTMLDivElement>(null);
  const awardsRef = useRef<HTMLDivElement>(null);
  const hallRef = useRef<HTMLDivElement>(null);
  const layersRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<FilmControls>(null);
  // whether the awards have been got to: another way in keeps them there
  const arrived = useRef(false);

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
    const stage = stageRef.current;
    const film = filmRef.current;
    const awards = awardsRef.current;
    const hall = hallRef.current;
    const layers = layersRef.current;
    const controls = controlsRef.current;
    const scroller = root && scrollerOf(root);
    if (reduced || !root || !stage || !film || !awards || !hall || !layers || !controls || !scroller) return;

    root.dataset.pinned = "";
    const { screens, begin } = WAYS[way];
    let gone = false;
    const again = () => {
      if (gone) return;
      prepare();
      draw();
    };
    const player = begin({ layers, film, awards, controls, again });
    let runway = 1;
    // how much taller than the window the awards are, scrolled through after
    let over = 0;
    // how far down the stage the film is
    let down = 0;
    let box: Box | null = null;
    let inks = readInks();

    // What's left of getting it ready. It's done in idle moments, so the
    // section opens as smoothly as ever, or all at once if it's wanted already
    let steps: Generator<void, void> | null = null;
    let waiting = false;
    const step = () => {
      if (steps?.next().done) steps = null;
    };
    const idly: IdleRequestCallback = (deadline) => {
      waiting = false;
      do step();
      while (steps && deadline.timeRemaining() > 2);
      wait();
    };
    const wait = () => {
      if (!steps || waiting) return;
      waiting = true;
      whenIdle(idly);
    };
    const prepare = () => {
      if (box) steps = player.ready(box, inks);
      wait();
    };

    const draw = () => {
      const past = scroller.getBoundingClientRect().top - root.getBoundingClientRect().top;
      const p = share(past, 0, runway - NEAR_ENOUGH);
      if (p > 0 && p < 1) while (steps) step();
      const { film: filmOn, awards: awardsOn, moved } = player.play(p);
      root.style.setProperty("--hint", String(1 - share(p, 0, 0.05)));
      film.inert = p > LET_GO;
      film.style.visibility = filmOn ? "" : "hidden";
      // unseen, but still there for a screen reader
      awards.style.opacity = awardsOn ? "" : "0";
      awards.style.pointerEvents = p >= 1 ? "auto" : "";
      // promoted only while it moves, so it's drawn afresh, and sharp, once it stops
      hall.style.willChange = awardsOn && p < 1 ? "transform" : "";
      hall.style.transform = moved ?? (over && past > runway ? `translateY(${-Math.min(over, past - runway)}px)` : "");
      arrived.current = p >= 1;
    };

    const measure = () => {
      const reel = film.querySelector<HTMLElement>(".film-reel");
      const track = film.querySelector<HTMLElement>(".film-track");
      if (!reel || !track?.childElementCount || !scroller.clientHeight) return;
      const [w, h] = [stage.clientWidth, scroller.clientHeight];
      const natural = root.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop + down;
      down = Math.max(0, Math.round(Math.min((h - reel.offsetHeight) / 2 - reel.offsetTop, natural)));
      runway = Math.round(h * screens);
      stage.style.height = `${h}px`;
      over = Math.max(0, hall.offsetHeight - h);
      root.style.height = `${h + runway + over}px`;
      root.style.marginTop = `${-down}px`;
      film.style.top = `${down}px`;
      hall.style.transformOrigin = `50% ${h / 2}px`;

      const top = down + reel.offsetTop;
      const cell = track.offsetWidth / track.childElementCount;
      // the picture in a frame, as `contactSheet.tsx` lays it out (mm of film)
      const photo = { w: (cell * 36) / 38, h: (cell * 27) / 38 };
      const next: Box = {
        w,
        h,
        px: h > w * 1.3 ? 6 : 3,
        runway,
        reel: { top, bottom: top + reel.offsetHeight },
        photo: { ...photo, x: (w - photo.w) / 2, y: top + (cell * 5.8) / 38 },
      };
      if (JSON.stringify(next) !== JSON.stringify(box)) {
        box = next;
        prepare();
      }
      draw();
    };

    const stayed = arrived.current;
    measure();
    if (stayed) scroller.scrollTo(0, scroller.scrollHeight);

    let raf = 0;
    const onScroll = () => {
      raf ||= requestAnimationFrame(() => {
        raf = 0;
        draw();
      });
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
      delete root.dataset.pinned;
      film.inert = false;
      root.style.height = root.style.marginTop = "";
      root.style.removeProperty("--hint");
      for (const el of [stage, film, awards, hall]) el.style.cssText = "";
    };
  }, [reduced, way]);

  return (
    <div ref={rootRef} className="passage">
      <div ref={stageRef} className="passage-stage">
        <div ref={filmRef} className="passage-film">
          <ContactSheet active={active} firstIndex={2} controls={controlsRef} />
        </div>
        <div ref={layersRef} aria-hidden />
        <div ref={awardsRef} className="passage-awards">
          <div ref={hallRef} className="passage-hall">
            <Room kind={room} />
            <TrophyShelf firstIndex={3} />
            <PassageLab />
          </div>
        </div>
      </div>
    </div>
  );
}

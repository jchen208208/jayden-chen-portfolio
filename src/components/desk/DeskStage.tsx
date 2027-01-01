"use client";

import { useEffect, useRef } from "react";
import Hero from "./Hero";
import DeskScene from "./DeskScene";
import SignOffWords, { WORDS_H } from "./SignOffWords";
import { GHOSTLY } from "./moves/ghost";
import { DESK_POSE, GLIDE, underMiddle } from "./moves/glide";
import { placeIn } from "./sections/passage/stage";
import Souvenir from "../site/souvenir/Souvenir";
import { STAGE } from "../site/souvenir/wall/stage";
import { DESK_FLOOR_START, DESK_FLOOR_Y, DESK_TOP_Y, DESK_VIEWBOX } from "@/lib/desk";
import type { Track } from "@/lib/playlist";
import { PROFILE } from "@/lib/site";
import { clamp } from "@/lib/svg";
import { BUFFER, deskLength, FOOTER_TUCK, runwayVh, SIGN_OFF, SIGN_OFF_RISE, signOffRise } from "@/lib/deskScroll";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

/**
 * Persistent title + desk. Lives in the `(desk)` layout so it stays mounted
 * while a section overlay is open.
 *
 * The desk is fully visible from the first frame, under the title. Scrolling
 * plays a move over the runway (`lib/deskScroll`): the ghost in the name's
 * pipes stays as the title lifts away, and goes down round the desk, which
 * comes up to full frame, and then on through its floor to the sign-off
 * (`moves/ghost`). A window too narrow for the desk only has the plain glide
 * in and out (`moves/glide`).
 *
 * Driven by one rAF-throttled scroll listener writing styles directly (the
 * plain, reliable pattern — no motion-value rig). Falls back to a static
 * stacked layout under `prefers-reduced-motion`.
 */

/**
 * The desk's pose at the top of the page (progress 0), written into the
 * server HTML so the first paint already has it low under the title. The
 * scroll effect only runs after hydration; without this the desk painted
 * centred, over the title, then dropped into place.
 */
const DESK_REST_STYLE = { transform: `translate3d(0, ${DESK_POSE.restY}px, 0) scale(1)` };

/** the parked desk's floor to the "Hi!" and the souvenirs beside it: the same
 *  as the title's résumé button to the top of the desk under it, which grows
 *  with the window, so it's measured (the effect below sets it). In a short
 *  window those two all but touch, and it stops at `LEAST_GAP` px. */
const LEAST_GAP = 44;
const SIGN_OFF_GAP = `var(--sign-off-gap, ${LEAST_GAP}px)`;
/** the souvenirs beside it (`souvenir/wall`), whose foot is level with the
 *  sign-off's: px they keep from the desk's floor at the least, over them */
const SOUVENIRS_CLEAR = 36;
/** from the middle of the stage down to the parked desk's floor; the desk's
 *  as wide as its frame (`DeskScene`: 1180px at most, less its `px-4`), whose
 *  width is `across` */
const parkedFloor = (across: string) =>
  `min(1148px, ${across} - 32px) * ${((DESK_FLOOR_Y - DESK_VIEWBOX.h / 2) / DESK_VIEWBOX.w).toFixed(4)} - ${DESK_POSE.restY}px`;
/** from the desk's floor to the sign-off's top, so whichever of the words and
 *  the souvenirs reaches up further is clear of it */
const GAP_OVER = `max(${SIGN_OFF_GAP}, ${STAGE.h + STAGE.over - WORDS_H + SOUVENIRS_CLEAR}px)`;
/** where the sign-off's top sits in the frame: that far under the desk however
 *  tall the window is — unless that'd run it off the bottom of a short one */
const SIGN_OFF_TOP = `min(50cqh + ${parkedFloor("100cqw")} + ${GAP_OVER}, 100cqh - ${WORDS_H}px)`;
/** …and how far the footer tucks up to be as close under it there as it is after
 *  the ghost's move (`FOOTER_TUCK`), which it never comes up further than */
const GLIDE_TUCK = `min(max(50vh - (${parkedFloor("100vw")}) - ${GAP_OVER}, ${WORDS_H}px) - ${WORDS_H + BUFFER}px, 280px)`;
/** where it sits after that: its foot as far under the middle as `SIGN_OFF` says,
 *  less in a short window */
const ALONE_TOP = `min(50cqh + ${SIGN_OFF.foot - WORDS_H}px, 100cqh - ${WORDS_H + SIGN_OFF.clear}px)`;

export default function DeskStage({ tracks }: { tracks: Track[] }) {
  const runwayRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const deskRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  // a window too narrow for the desk has a list in its place (`DeskCardList`),
  // and none of what the ghost goes round
  const move = useMediaQuery("(max-width: 767.98px)") ? GLIDE : GHOSTLY;

  useEffect(() => {
    if (reduced) {
      for (const el of [heroRef.current, deskRef.current, nextRef.current]) {
        if (el) el.style.cssText = "";
      }
      return;
    }
    const runway = runwayRef.current;
    const stage = stageRef.current;
    const frame = frameRef.current;
    const hero = heroRef.current;
    const desk = deskRef.current;
    const next = nextRef.current;
    if (!runway || !stage || !frame || !hero || !desk || !next) return;
    deskLength.set(move);
    const player = move.begin({ runway, stage, frame, hero, desk, next });

    // A phone or tablet lays the scene out in a desktop window of its own
    // (`.desk-frame`, globals.css), shrunk to fit a screen shorter than it —
    // a phone on its side. On a desktop the frame is the stage, so this is 1.
    const fit = () => {
      const scale = Math.min(1, stage.clientHeight / frame.offsetHeight);
      frame.style.setProperty("--fit", String(scale));

      // the room between the title's button and the desk at rest, for the
      // sign-off to keep to at the other end (`SIGN_OFF_GAP`)
      const button = hero.querySelector<HTMLElement>(`a[href="${PROFILE.resume}"]`);
      const art = desk.querySelector<HTMLElement>("[data-desk]");
      if (button && art) {
        // (laid out, whatever the move's doing to them)
        const { y, h } = placeIn(hero, button);
        const top = frame.offsetHeight / 2 + DESK_POSE.restY + underMiddle(DESK_TOP_Y, art.offsetWidth);
        runway.style.setProperty("--sign-off-gap", `${Math.max(LEAST_GAP, Math.round(top - y - h))}px`);
      }
      player.size?.();
    };

    let raf = 0;
    const apply = () => {
      raf = 0;
      const { innerHeight: h, scrollY } = window;
      const gone = scrollY / h;
      const end = h * (move.into + move.out);
      player.play({
        into: clamp(gone / move.into, 0, 1),
        out: clamp((gone - move.into) / move.out, 0, 1),
        // (after the ghost's move, it only goes on up as far as it's then kept at)
        left: (move.alone ? end + signOffRise(h) : document.documentElement.scrollHeight - h) - Math.max(scrollY, end),
      });
    };
    // The desk is pixel art, so it must stay sharp at whatever size the move
    // leaves it. While it moves it's a promoted layer (`will-change`), which
    // the browser scales as a picture drawn at the size it started at — fine
    // in motion, but soft once it stops at another size. So once the scroll
    // settles the hint comes off and the desk is drawn afresh at its new
    // size, crisp; the next scroll puts it back.
    let settle = 0;
    const SETTLE_MS = 150;
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(apply);
      if (!settle) player.moving?.(true);
      desk.style.willChange = "transform";
      window.clearTimeout(settle);
      settle = window.setTimeout(() => {
        settle = 0;
        desk.style.willChange = "auto";
        player.moving?.(false);
      }, SETTLE_MS);
    };

    const onResize = () => {
      fit();
      onScroll();
    };

    fit();
    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(raf);
      window.clearTimeout(settle);
      desk.style.willChange = "";
      player.remove?.();
      // (the other move starts with none of what this one's done to them)
      for (const el of [hero, next]) el.style.opacity = el.style.pointerEvents = "";
    };
  }, [reduced, move]);

  if (reduced) {
    return (
      <div className="flex flex-col gap-16 pt-16" style={{ paddingBottom: BUFFER }}>
        <Hero />
        <DeskScene tracks={tracks} />
        {/* the souvenirs reach up past the words, so they need that much more */}
        {/* (most of that gap's between them already: the one above, and the room under the desk's floor) */}
        <NextSection style={{ paddingTop: Math.max(0, STAGE.h + STAGE.over - WORDS_H) + 24 }} />
      </div>
    );
  }

  return (
    <div
      ref={runwayRef}
      className="desk-runway"
      // (once the ghost's move is over the sign-off's kept in view, over the room that's
      // under it, for as long as the page goes on: `site/footer/journey` takes it from there.
      // Clipped, as that makes it a lot bigger than the page, which phones zoom out to fit)
      style={{
        height: `${runwayVh(move)}vh`,
        marginBottom: `calc(-1 * ${move.alone ? FOOTER_TUCK : GLIDE_TUCK})`,
        ...(move.alone && { overflow: "clip", position: "sticky", top: `calc(${-100 * (move.into + move.out)}vh - ${SIGN_OFF_RISE})` }),
      }}
    >
      <div
        ref={stageRef}
        className="sticky top-0 flex h-screen items-center justify-center overflow-hidden"
      >
        {/* the frame it's all laid out in: the whole stage on a desktop, a
            desktop-sized window fitted to the screen on a phone or tablet
            (`.desk-frame`, globals.css) */}
        <div ref={frameRef} className="desk-frame">
          {/* desk — visible from the first frame, the scroll only reframes it
              (promoted only while it moves — see the effect above) */}
          <div
            ref={deskRef}
            className="absolute inset-0 flex items-center justify-center"
            style={DESK_REST_STYLE}
          >
            <DeskScene className="w-full" tracks={tracks} />
          </div>
          {/* title — sits over the desk, lifts away on scroll */}
          <div
            ref={heroRef}
            className="absolute inset-x-0 top-0 flex justify-center pt-[2cqh] will-change-transform sm:pt-[3cqh]"
          >
            <Hero />
          </div>
          {/* next section — hidden under the framed desk until it zooms back
              out, close under where it parks */}
          <NextSection
            ref={nextRef}
            className="absolute inset-x-0 flex justify-center opacity-0 will-change-transform"
            style={{ top: move.alone ? ALONE_TOP : SIGN_OFF_TOP }}
          />
        </div>
      </div>
    </div>
  );
}

/**
 * The sign-off under the parked desk, left-aligned under the start of the
 * desk's floor line (`SignOffWords`), with what visitors have left beside it.
 */
function NextSection({
  ref,
  className = "",
  style,
}: {
  ref?: React.Ref<HTMLElement>;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <section ref={ref} aria-labelledby="after-desk" className={className} style={style}>
      {/* the desk scene's own frame (`DeskScene`: centred, capped at 1180px,
          `px-4`), so the floor line's inset, as a share of that width,
          starts the text right under the floor's left end */}
      <div className="mx-auto w-full max-w-[1180px] px-4">
        <div className="relative" style={{ marginInline: DESK_FLOOR_START }}>
          <Souvenir />
          <SignOffWords />
        </div>
      </div>
    </section>
  );
}

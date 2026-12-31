"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import Hero from "./Hero";
import DeskScene from "./DeskScene";
import SignOffWords, { WORDS_H } from "./SignOffWords";
import type { Move } from "./moves/move";
import { DESK_POSE, NOW, underMiddle } from "./moves/now";
import { placeIn } from "./sections/passage/stage";
import Souvenir from "../site/souvenir/Souvenir";
import { STAGE } from "../site/souvenir/wall/stage";
import { DESK_FLOOR_START, DESK_FLOOR_Y, DESK_TOP_Y, DESK_VIEWBOX } from "@/lib/desk";
import type { Track } from "@/lib/playlist";
import { PROFILE } from "@/lib/site";
import { clamp } from "@/lib/svg";
import { deskLength, runwayVh } from "@/lib/deskScroll";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

/**
 * Persistent title + desk. Lives in the `(desk)` layout so it stays mounted
 * while a section overlay is open.
 *
 * The desk is fully visible from the first frame — scrolling is only a camera
 * move over the runway (`lib/deskScroll`), one continuous glide with no
 * stops: the desk rises from "sitting low, title on top" while the title
 * lifts away, swells to full frame as it passes the centre (slowing down
 * there, never halting), then shrinks back to its rest size and rides up out
 * of the way as the next section rises into the space it leaves behind.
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
 *  sign-off's: px they keep from the desk's floor at the least, over them, and
 *  the footer from their foot */
const SOUVENIRS = { clear: 36, below: 90 } as const;
/** from the middle of the stage down to the parked desk's floor; the desk's
 *  as wide as its frame (`DeskScene`: 1180px at most, less its `px-4`), whose
 *  width is `across` */
const parkedFloor = (across: string) =>
  `min(1148px, ${across} - 32px) * ${((DESK_FLOOR_Y - DESK_VIEWBOX.h / 2) / DESK_VIEWBOX.w).toFixed(4)} - ${DESK_POSE.restY}px`;
/** from the desk's floor to the sign-off's top, so whichever of the words and
 *  the souvenirs reaches up further is clear of it */
const GAP_OVER = `max(${SIGN_OFF_GAP}, ${STAGE.h + STAGE.over - WORDS_H + SOUVENIRS.clear}px)`;
/** where the sign-off's top sits in the frame: that far under the desk however
 *  tall the window is — unless that'd run it off the bottom of a short one */
const SIGN_OFF_TOP = `min(50cqh + ${parkedFloor("100cqw")} + ${GAP_OVER}, 100cqh - ${WORDS_H}px)`;
/**
 * How far the footer tucks up over the bottom of the pinned stage: to just
 * under the sign-off and the souvenirs, so the room between them is the same
 * in every window. It's the runway's negative bottom margin, so the pin still
 * releases exactly as the move finishes; the footer comes into view over the
 * last stretch of it, when the desk is long clear of the stage's bottom. Never
 * more than the footer's own height, or the page would end before the move
 * does.
 */
const FOOTER_TUCK = `min(max(50vh - (${parkedFloor("100vw")}) - ${GAP_OVER}, ${WORDS_H}px) - ${WORDS_H + SOUVENIRS.below}px, 280px)`;
/** …and both of those where the desk's gone by the end and the sign-off has the
 *  window to itself: its foot `foot` px under the middle, less in a short one */
const ALONE_FOOT = 140;
const ALONE = {
  top: `min(50cqh + ${ALONE_FOOT - WORDS_H}px, 100cqh - ${WORDS_H + SOUVENIRS.below}px)`,
  tuck: `clamp(0px, 50vh - ${ALONE_FOOT + SOUVENIRS.below}px, 280px)`,
} as const;

/** TO GO: the switch between the designs for the scroll, which is only in
 *  development, and them with it */
const MovesBoard = process.env.NODE_ENV === "development" ? dynamic(() => import("./moves/MovesBoard"), { ssr: false }) : null;

export default function DeskStage({ tracks }: { tracks: Track[] }) {
  const runwayRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const deskRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  const [picked, setPicked] = useState<Move>(NOW);
  // a window too narrow for the desk has a list in its place (`DeskCardList`),
  // and none of what the others move
  const move = useMediaQuery("(max-width: 767.98px)") ? NOW : picked;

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
      player.play({
        into: clamp(gone / move.into, 0, 1),
        out: clamp((gone - move.into) / move.out, 0, 1),
        left: document.documentElement.scrollHeight - h - Math.max(scrollY, h * (move.into + move.out)),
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
    };
  }, [reduced, move]);

  if (reduced) {
    return (
      <div className="flex flex-col gap-16 py-16">
        <Hero />
        <DeskScene tracks={tracks} />
        {/* the souvenirs reach up past the words, so they need that much more */}
        <NextSection style={{ paddingTop: Math.max(0, STAGE.h + STAGE.over - WORDS_H) }} />
      </div>
    );
  }

  return (
    <>
      {MovesBoard && <MovesBoard onPick={setPicked} />}
      <div
        // (another move starts afresh)
        key={move.id}
        ref={runwayRef}
        className="desk-runway"
        data-move={move.id}
        data-into={move.into}
        style={{ height: `${runwayVh(move)}vh`, marginBottom: `calc(-1 * ${move.alone ? ALONE.tuck : FOOTER_TUCK})` }}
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
              <DeskScene className="w-full" tracks={tracks} layers={move.layers} />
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
              style={{ top: move.alone ? ALONE.top : SIGN_OFF_TOP }}
            />
          </div>
        </div>
      </div>
    </>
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

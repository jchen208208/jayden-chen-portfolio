"use client";

import { useEffect, useRef } from "react";
import Hero from "./Hero";
import DeskScene from "./DeskScene";
import SignOffWords, { WORDS_H } from "./SignOffWords";
import Souvenir from "../site/souvenir/Souvenir";
import { STAGE } from "../site/souvenir/wall/stage";
import { DESK_FLOOR_START, DESK_FLOOR_Y, DESK_TOP_Y, DESK_VIEWBOX } from "@/lib/desk";
import type { Track } from "@/lib/playlist";
import { PROFILE } from "@/lib/site";
import { clamp } from "@/lib/svg";
import { DESK_RUNWAY_VH, DESK_SCROLL, deskRise, deskZoom } from "@/lib/deskScroll";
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
 * The desk's pose at each beat of the runway. The two ends are mirror images:
 * the desk starts at its natural size sitting `restY` *below* centre with the
 * title above it, and parks at that same size `restY` *above* centre with the
 * next section below it — the opening composition, flipped.
 */
const DESK_POSE = {
  /** px off centre the desk sits at either end — below at rest, above once parked */
  restY: 184,
  /** scale at the framed beat in the middle; both ends sit at 1 */
  framed: 1.35,
} as const;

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
 *  how much further down the footer goes, so its machine's clear of them */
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
 * under the sign-off, so the room between them is the same in every window
 * (it's the footer's own headroom, `--walk` in capsuleFooter.css), and a
 * bit lower for the souvenirs. It's the runway's negative bottom margin, so
 * the pin still releases exactly as the move finishes; the footer comes into
 * view over the last stretch of it, when the desk is long clear of the stage's
 * bottom. Never more than the footer's own height, or the page would end
 * before the move does.
 */
const FOOTER_TUCK = `min(max(50vh - (${parkedFloor("100vw")}) - ${GAP_OVER}, ${WORDS_H}px) - ${WORDS_H + SOUVENIRS.below}px, 380px)`;

/** ease-out cubic */
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
/** ease-in-out sine — sets off and settles without a jolt */
const easeInOut = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;

/** the stretch of the move (as progress, 0–1) over which each piece plays */
const BEATS = {
  /** the title has faded out by here */
  heroFade: 0.21,
  /** …and finished lifting by here */
  heroLift: 0.44,
  /** the next section starts rising here, a beat behind the desk, and has
   *  arrived by the end of the move */
  nextIn: 0.62,
} as const;

/** how the pieces of the sign-off trail a scroll (`lag`), on top of how spread
 *  out they come in: by up to `most` of their full trail, nearly all of it by
 *  twice `rush` px a ms, going by the scroll's speed over the last `over` ms */
const TRAILING = { most: 0.8, rush: 0.6, over: 50 } as const;

export default function DeskStage({ tracks }: { tracks: Track[] }) {
  const runwayRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const deskRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();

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

    // A phone or tablet lays the scene out in a desktop window of its own
    // (`.desk-frame`, globals.css), shrunk to fit a screen shorter than it —
    // a phone on its side. On a desktop the frame is the stage, so this is 1.
    const fit = () => {
      const scale = Math.min(1, stage.clientHeight / frame.offsetHeight);
      frame.style.setProperty("--fit", String(scale));

      // the room between the title's button and the desk at rest, for the
      // sign-off to keep to at the other end (`SIGN_OFF_GAP`)
      const button = hero.querySelector(`a[href="${PROFILE.resume}"]`);
      const art = desk.querySelector<HTMLElement>("[data-desk]");
      if (!button || !art) return;
      const foot = (button.getBoundingClientRect().bottom - hero.getBoundingClientRect().top) / scale;
      const top = frame.offsetHeight / 2 + DESK_POSE.restY + ((DESK_TOP_Y - DESK_VIEWBOX.h / 2) / DESK_VIEWBOX.w) * art.offsetWidth;
      runway.style.setProperty("--sign-off-gap", `${Math.max(LEAST_GAP, Math.round(top - foot))}px`);
    };

    // how fast the page is scrolling, px a ms, down the page
    let speed = 0;
    let seen = { y: window.scrollY, at: 0 };
    const clock = (now: number) => {
      const ms = now - seen.at;
      const y = window.scrollY;
      // after a rest, there's nothing to go by yet
      if (ms > 100) speed = 0;
      else if (ms > 0) speed += ((y - seen.y) / ms - speed) * Math.min(1, ms / TRAILING.over);
      seen = { y, at: now };
    };

    let raf = 0;
    const apply = () => {
      raf = 0;
      // progress through the whole move, 0 → 1
      const t = clamp(window.scrollY / (window.innerHeight * DESK_SCROLL), 0, 1);

      // title: fully visible at rest, fades + lifts quickly as the desk takes over
      const fade = clamp(t / BEATS.heroFade, 0, 1);
      const lift = easeOut(clamp(t / BEATS.heroLift, 0, 1));
      hero.style.opacity = String(1 - fade);
      hero.style.transform = `translate3d(0, ${(-56 * lift).toFixed(1)}px, 0)`;
      hero.style.pointerEvents = fade > 0.95 ? "none" : "auto";

      // desk: always visible, always moving. It rises steadily from `restY`
      // below centre to `restY` above it — slowest as it passes the centre —
      // while it swells to its framed size and back, peaking right there.
      const ty = DESK_POSE.restY * (1 - 2 * deskRise(t));
      const scale = 1 + (DESK_POSE.framed - 1) * deskZoom(t);
      desk.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;

      // next section: rises into the room the shrinking desk vacates, a beat
      // behind it so the two moves read as one handover rather than a crossfade
      const n = easeInOut(clamp((t - BEATS.nextIn) / (1 - BEATS.nextIn), 0, 1));
      next.style.opacity = String(n);
      next.style.transform = `translate3d(0, ${((1 - n) * 56).toFixed(1)}px, 0)`;
      // …with what's in it spread out behind it, closing up as it gets there,
      // and trailing whichever way the page goes from then on
      const trail = n > 0 ? Math.tanh(speed / TRAILING.rush) * TRAILING.most : 0;
      next.style.setProperty("--drift", clamp(1 - n + trail, -TRAILING.most, 1).toFixed(3));
      next.style.pointerEvents = n > 0.5 ? "auto" : "none";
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
      if (!raf) {
        raf = requestAnimationFrame((now) => {
          clock(now);
          apply();
        });
      }
      desk.style.willChange = "transform";
      window.clearTimeout(settle);
      settle = window.setTimeout(() => {
        desk.style.willChange = "auto";
        speed = 0;
        apply();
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
    };
  }, [reduced]);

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
    <div
      ref={runwayRef}
      className="desk-runway"
      style={{ height: `${DESK_RUNWAY_VH}vh`, marginBottom: `calc(-1 * ${FOOTER_TUCK})` }}
    >
      {/* cut off at its sides only: what trails the scroll can be under its
          foot for a moment (`TRAILING`) */}
      <div
        ref={stageRef}
        className="sticky top-0 flex h-screen items-center justify-center overflow-x-clip"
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
            style={{ top: SIGN_OFF_TOP }}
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

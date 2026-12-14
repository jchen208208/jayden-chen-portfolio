"use client";

import { useEffect, useRef } from "react";
import Hero from "./Hero";
import DeskScene from "./DeskScene";
import { ContributionWord } from "./ContributionName";
import LotusBloom from "./LotusBloom";
import { DESK_FLOOR_INSET, DESK_VIEWBOX } from "@/lib/desk";
import type { Track } from "@/lib/playlist";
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

/**
 * How far the footer tucks up over the bottom of the pinned stage, in `vh`,
 * so less empty black sits between the parked desk's floor and the footer.
 * It's the runway's negative bottom margin, so the pin still releases exactly
 * as the move finishes; the footer only comes into view over the last ~10% of
 * the move, when the desk is long clear of the stage's bottom. The next
 * section's bottom padding (`pb-[…cqh]` below — a share of the frame's
 * height, which on a desktop is the viewport's) must stay above this — it's
 * 9–10vh above now — or the footer covers it. (It was 16 until the sign-off
 * grew to three lines under a big "Hi!" and needed the room, then 12 until
 * the footer became the lotus's pond, whose surface sits `LOTUS_WATER`
 * under the sign-off's last line and needs the room above the footer.) On a
 * phone held upright the frame is a band across the middle of the stage,
 * well clear of the footer.
 */
const FOOTER_TUCK_VH = 2;
/** the "Hi!"'s shades (`ContributionWord`) — picked so the gold strokes (the
 *  H's left column, the "!") each carry a couple of grey squares, apart */
const HI_SEED = 62;
/** where the desk's floor line starts, as a share of the desk scene's width */
const FLOOR_START = `${(DESK_FLOOR_INSET / DESK_VIEWBOX.w) * 100}%`;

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

export default function DeskStage({ tracks }: { tracks: Track[] }) {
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
    const stage = stageRef.current;
    const frame = frameRef.current;
    const hero = heroRef.current;
    const desk = deskRef.current;
    const next = nextRef.current;
    if (!stage || !frame || !hero || !desk || !next) return;

    // A phone or tablet lays the scene out in a desktop window of its own
    // (`.desk-frame`, globals.css), shrunk to fit a screen shorter than it —
    // a phone on its side. On a desktop the frame is the stage, so this is 1.
    const fit = () => {
      const scale = Math.min(1, stage.clientHeight / frame.offsetHeight);
      frame.style.setProperty("--fit", String(scale));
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
      if (!raf) raf = requestAnimationFrame(apply);
      desk.style.willChange = "transform";
      window.clearTimeout(settle);
      settle = window.setTimeout(() => {
        desk.style.willChange = "auto";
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
        <NextSection />
      </div>
    );
  }

  return (
    <div
      className="desk-runway"
      style={{ height: `${DESK_RUNWAY_VH}vh`, marginBottom: `-${FOOTER_TUCK_VH}vh` }}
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
            className="absolute inset-x-0 top-0 flex justify-center pt-[6cqh] will-change-transform sm:pt-[7cqh]"
          >
            <Hero />
          </div>
          {/* next section — hidden under the framed desk until it zooms back
              out. Its padding clears the footer tucked over the stage's
              bottom (`FOOTER_TUCK_VH`) by 9–10vh, room for the pond's
              surface under it (was 16–17cqh: lowered to leave more room
              between the parked desk's floor and the "Hi!") */}
          <NextSection
            ref={nextRef}
            className="absolute inset-x-0 bottom-0 flex justify-center pb-[11cqh] opacity-0 will-change-transform sm:pb-[12cqh]"
          />
        </div>
      </div>
    </div>
  );
}

/**
 * The sign-off under the parked desk, left-aligned under the start of the
 * desk's floor line: a "Hi!" in contribution squares like the hero name
 * (`ContributionWord`, squares the same size), then, in the desk screens'
 * face (VT323, `font-screen`, as their `/projects`-style labels), an
 * invitation and what Jayden's looking for, with `#opentowork` in the one
 * light (`--glow`). Update the term once it's filled. To its right, on a
 * still pond under the floor's right end, a pixel-art lotus blooms as the
 * sign-off arrives (`LotusBloom`).
 */
function NextSection({
  ref,
  className = "",
}: {
  ref?: React.Ref<HTMLElement>;
  className?: string;
}) {
  return (
    <section ref={ref} aria-labelledby="after-desk" className={className}>
      {/* the desk scene's own frame (`DeskScene`: centred, capped at 1180px,
          `px-4`), so the floor line's inset, as a share of that width,
          starts the text right under the floor's left end, and ends the
          lotus beside it right under its right end */}
      <div className="mx-auto w-full max-w-[1180px] px-4">
        <div className="relative" style={{ paddingLeft: FLOOR_START }}>
          {/* low beside the text, its water a little under the text's foot
              (`LotusBloom`), on the wide screens with room for it */}
          <LotusBloom className="absolute hidden xl:block" style={{ right: FLOOR_START }} />
          <div className="relative flex flex-col items-start text-left">
            <h2 id="after-desk">
              <span className="sr-only">Hi!</span>
              <ContributionWord text="Hi!" seed={HI_SEED} />
            </h2>
            <p className="mt-4 font-screen text-2xl text-white/80 sm:text-4xl">
              Like my work? Let&apos;s build something together!
            </p>
            <p className="mt-2 font-screen text-xl text-white/65 sm:text-[1.625rem]">
              <span className="text-[var(--glow)]">#opentowork</span> · Looking for a Summer 2027 internship
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

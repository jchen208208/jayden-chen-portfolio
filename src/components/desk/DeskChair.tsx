"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CHAIR } from "./pixel/deskArt";
import { planNudge, planSwivel, swivelAt, type Swivel } from "./pixel/chairSwivel";

/**
 * The office chair's top — seat, back, arms — laid over the pixel desk's
 * still chair base, inside `DeskSvg`'s art-pixel group. Left alone it sits
 * as it always has; very now and then it swivels on its post, as if someone
 * in it shifted (`chairSwivel`: a random turn, a hold, maybe a swing back
 * the other way, then home). Brushed by the pointer (`nudge`, counted up by
 * `DeskScene` each time it comes onto the chair), it swivels slightly.
 *
 * Each angle is its own frame of `CHAIR`'s sheet, drawn whole by the desk's
 * generator — the top, and any rim or shadow it changes on the desk behind
 * — so a swivel only moves which frame shows. One swivel at a time: a nudge
 * mid-swivel is let go. Held still (`still`) with reduced motion, and while
 * a section covers the desk, like the lamp's and fans' own idle switching.
 */

/** the sheet's frame for the chair as it stands, and how many frames it
 *  turns either way */
const REST = CHAIR.angles.indexOf(0);
const REACH = Math.min(REST, CHAIR.angles.length - 1 - REST);
/** the wait before each swivel by itself (ms, a random wait in this range) */
const WAIT_MS: [number, number] = [25_000, 60_000];

/** every frame of it side by side, each `w` × `h` art pixels from (`x`, `y`) */
export type ChairSheet = { sheet: string; x: number; y: number; w: number; h: number; angles: readonly number[] };

export default function DeskChair({
  still,
  nudge,
  chair = CHAIR,
}: {
  still: boolean;
  nudge: number;
  /** the same frames, whole: for when it isn't laid over the still scene
   *  (`moves/room`) */
  chair?: ChairSheet;
}) {
  // frames off from how it stands
  const [turn, setTurn] = useState(0);
  // the swivel playing, if any — its next frame's request
  const playing = useRef<number | null>(null);

  const play = useCallback((plan: Swivel, done?: () => void) => {
    let start: number | undefined;
    const tick = (now: number) => {
      start ??= now;
      const t = now - start;
      if (t >= plan.total) {
        playing.current = null;
        setTurn(0);
        done?.();
        return;
      }
      setTurn(swivelAt(plan, t));
      playing.current = requestAnimationFrame(tick);
    };
    playing.current = requestAnimationFrame(tick);
  }, []);

  // by itself, now and then — unless a nudge is playing, then it waits again
  useEffect(() => {
    if (still) return;
    let timer = 0;
    const wait = () => {
      timer = window.setTimeout(
        () => (playing.current === null ? play(planSwivel(Math.random, REACH), wait) : wait()),
        WAIT_MS[0] + Math.random() * (WAIT_MS[1] - WAIT_MS[0]),
      );
    };
    wait();
    return () => {
      window.clearTimeout(timer);
      if (playing.current !== null) cancelAnimationFrame(playing.current);
      playing.current = null;
      // stopped mid-turn, it's back as it stands
      setTurn(0);
    };
  }, [still, play]);

  // brushed: a slight swivel, once per time the pointer comes onto it
  const seen = useRef(nudge);
  useEffect(() => {
    if (nudge === seen.current) return;
    seen.current = nudge;
    if (still || playing.current !== null) return;
    play(planNudge(Math.random));
  }, [nudge, still, play]);

  const frame = REST + (still ? 0 : turn);
  return (
    <svg
      x={chair.x}
      y={chair.y}
      width={chair.w}
      height={chair.h}
      viewBox={`${frame * chair.w} 0 ${chair.w} ${chair.h}`}
      overflow="hidden"
    >
      <image
        href={chair.sheet}
        width={chair.w * chair.angles.length}
        height={chair.h}
        preserveAspectRatio="none"
        style={{ imageRendering: "pixelated" }}
      />
    </svg>
  );
}

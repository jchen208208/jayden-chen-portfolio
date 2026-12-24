"use client";

import { useCallback, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import type { Stage } from "../cast/CastStage";
import type { DesignProps } from "../FooterDesign";
import { toTop } from "../toTop";
import Corner from "./Corner";
import { CHAIN, LAMP_H } from "./lampArt";
import { makeLights, type LightsScene } from "./lightsScene";

/** the desk's lamp comes on as the top of the page is reached: this close to
 *  it (in windows), unless it hasn't been by this long after (ms) */
const CLOSE = 0.5;
const GIVE_UP = 4000;
/** the longest the page waits on the lamp (ms) */
const WAIT = 1000;

function lampOnArrival() {
  const done = () => {
    window.removeEventListener("scroll", look);
    window.clearTimeout(late);
    window.dispatchEvent(new Event("desk-lamp"));
  };
  const look = () => window.scrollY < window.innerHeight * CLOSE && done();
  const late = window.setTimeout(() => window.removeEventListener("scroll", look), GIVE_UP);
  window.addEventListener("scroll", look, { passive: true });
  look();
}

/**
 * Someone under a lamp in the corner. On the way back to the top they put
 * the light out, and the one on the desk comes on (`DeskScene`).
 */
export default function LightsOut({ copyright }: DesignProps) {
  const scene = useRef<LightsScene>(null);
  const [on, setOn] = useState(true);
  const [leaving, setLeaving] = useState(false);
  const reduced = usePrefersReducedMotion();
  const make = useCallback((stage: Stage) => {
    const made = makeLights(stage, (lit) => {
      setOn(lit);
      if (lit) setLeaving(false);
    });
    scene.current = made;
    return made;
  }, []);
  const up = () => {
    let gone = false;
    const go = () => {
      if (gone) return;
      gone = true;
      toTop(reduced ? "instant" : "smooth");
      lampOnArrival();
    };
    if (!scene.current?.leave(go)) return go();
    setLeaving(true);
    // however the lamp gets on, the page goes
    window.setTimeout(go, WAIT);
  };
  return (
    <div className="fd-lights" data-off={!on || undefined} data-leaving={(leaving && !on) || undefined}>
      <Corner copyright={copyright} walk={128} rows={LAMP_H} below={1} make={make} up={up}>
        {(px) => (
          <button
            type="button"
            aria-label={on ? "Turn the footer's lamp off" : "Turn the footer's lamp on"}
            aria-pressed={on}
            onClick={() => scene.current?.pull()}
            className="fd-press z-[2]"
            style={{ left: (CHAIN.x - 7) * px, top: (CHAIN.top - 1) * px, width: 15 * px, height: (CHAIN.end - CHAIN.top + 5) * px }}
          />
        )}
      </Corner>
    </div>
  );
}

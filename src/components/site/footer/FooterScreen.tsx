"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { DESK_GREYS } from "@/components/desk/pixel/palette";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import MosaicLine from "./MosaicLine";
import { CHIN_PX, FRAME_BORDER, POWER_ART, PX, STAND_ART } from "./monitorArt";
import "./footerScreen.css";

/** how long (ms) the picture takes to go, as `fs-off` has it */
const OFF_MS = 420;
/** the page is well on its way up by this long after (ms); if the screen's
 *  still in view the scroll was stopped, and it comes back on */
const STAYED_MS = 2500;

/**
 * `waiting`: off the page, its last words down under the bezel, ready to come
 * up. `on`: it's been reached. `off`: the power button's been pressed.
 */
type Phase = "waiting" | "on" | "off";

/** to the top of the page, taking the keyboard's place on it along */
function toTop(behavior: ScrollBehavior) {
  window.scrollTo({ top: 0, behavior });
  const { body } = document;
  body.tabIndex = -1;
  body.focus({ preventScroll: true });
  body.removeAttribute("tabindex");
}

/**
 * The page's end, on one last screen: a wide monitor in the desk's own pixels
 * (`monitorArt`), standing on a floor line like the desk's. The footer's
 * links (`children`) are on its glass, over the last words set huge in the
 * desk screens' mosaic (`MosaicLine`).
 *
 * Its power button ends the visit: the picture folds to a line and out, as an
 * old tube's does, and the page goes back up to the desk. The screen's on
 * again the next time it's reached.
 *
 * It's all there in the server's HTML, on; only once the page is running, and
 * the screen's out of view, are the last words put away to come up again.
 */
export default function FooterScreen({ line, seed, children }: { line: string; seed: number; children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>("on");
  const monitor = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const timer = useRef<number>(undefined);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced || !monitor.current || !words.current) return;
    const left = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) return;
      window.clearTimeout(timer.current);
      setPhase("waiting");
    });
    const reached = new IntersectionObserver(
      ([e]) => e.isIntersecting && setPhase((p) => (p === "waiting" ? "on" : p)),
      { threshold: 0.6 },
    );
    left.observe(monitor.current);
    reached.observe(words.current);
    return () => {
      left.disconnect();
      reached.disconnect();
      window.clearTimeout(timer.current);
    };
  }, [reduced]);

  const press = () => {
    if (reduced) return toTop("instant");
    window.clearTimeout(timer.current);
    if (phase === "off") return setPhase("on");
    setPhase("off");
    timer.current = window.setTimeout(() => {
      toTop("smooth");
      timer.current = window.setTimeout(() => setPhase("on"), STAYED_MS);
    }, OFF_MS);
  };

  return (
    <div className="fs" data-phase={phase}>
      <div ref={monitor} className="relative" style={FRAME_BORDER}>
        <div className="fs-glass">
          <div className="fs-picture" inert={phase === "off"}>
            {children}
            <div ref={words} className="mt-9">
              <MosaicLine text={line} seed={seed} />
            </div>
          </div>
          <span aria-hidden className="fs-beam" />
        </div>
        <button type="button" onClick={press} className="fs-power" style={{ height: CHIN_PX, bottom: -CHIN_PX }}>
          Back to top
          <span aria-hidden className="fs-led" />
          <svg
            aria-hidden
            viewBox={`0 0 ${POWER_ART.w} ${POWER_ART.h}`}
            width={POWER_ART.w * PX}
            height={POWER_ART.h * PX}
            shapeRendering="crispEdges"
          >
            <path d={POWER_ART.d} fill="currentColor" />
          </svg>
        </button>
      </div>
      <svg
        aria-hidden
        viewBox={`0 0 ${STAND_ART.w} ${STAND_ART.h}`}
        width={STAND_ART.w * PX}
        height={STAND_ART.h * PX}
        shapeRendering="crispEdges"
        className="mx-auto block"
      >
        {STAND_ART.paths.map(({ letter, d }) => (
          <path key={letter} d={d} fill={DESK_GREYS[letter as keyof typeof DESK_GREYS]} />
        ))}
      </svg>
      {/* the floor, as the desk's is drawn */}
      <div aria-hidden style={{ height: PX, background: DESK_GREYS.c }} />
    </div>
  );
}

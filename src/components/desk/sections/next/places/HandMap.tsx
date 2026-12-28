"use client";

import { useCallback, useRef, type CSSProperties, type ReactNode } from "react";
import { PLACES } from "@/lib/site";
import { Ink } from "../../hand/Ink";
import { Writing, wordsIn } from "../../hand/Writing";
import { easeInOut, share } from "../../passage/stage";
import { Pinned, type Player } from "../../scroll/Pinned";
import { Print } from "../Print";
import { MAP, coasts, hop, placed, ring, tape } from "./mapArt";
import { STOPS } from "./stops";

/** A map drawn by hand. A line's drawn from one place to the next, and a photo's
 *  taped down at each as it's got to. */

/** where each photo's top left goes on it, in its units: by its place, and clear
 *  of the coasts */
const TAPED = [
  [160, 34],
  [71, 106],
  [7, 24],
  [5, 115],
  [193, 114],
] as const;
/** how wide they are */
const WIDE = 60;

const AT = STOPS.map(({ at }) => placed(at));
/** when each is got to, and the first's there from the start */
const ARRIVES = STOPS.map((_, n) => 0.08 + (n * 0.8) / (STOPS.length - 1));
const LANDS = 0.075;

const begin = (stage: HTMLElement): Player => {
  const board = stage.querySelector<HTMLElement>(".map-board")!;
  const hops = [...stage.querySelectorAll<SVGPathElement>(".map-hop")];
  const stops = [...stage.querySelectorAll<HTMLElement>(".map-stop")];
  const plane = stage.querySelector<SVGGElement>(".map-plane")!;
  const lengths = hops.map((path) => path.getTotalLength());
  return {
    play(p, come) {
      // it's drawn as it comes up the window
      board.dataset.drawing = come > 0.55 ? "yes" : come < 0.3 ? "no" : (board.dataset.drawing ?? "no");
      let flying = false;
      hops.forEach((path, n) => {
        const t = easeInOut(share(p, ARRIVES[n] + LANDS * 0.8, ARRIVES[n + 1]));
        path.style.strokeDashoffset = String(1.001 - t);
        path.style.opacity = t > 0 ? "" : "0";
        if (t <= 0 || t >= 1) return;
        flying = true;
        const [here, soon] = [path.getPointAtLength(lengths[n] * t), path.getPointAtLength(Math.min(lengths[n], lengths[n] * t + 0.5))];
        plane.setAttribute("transform", `translate(${here.x.toFixed(2)} ${here.y.toFixed(2)}) rotate(${((Math.atan2(soon.y - here.y, soon.x - here.x) * 180) / Math.PI).toFixed(1)})`);
      });
      plane.style.visibility = flying ? "" : "hidden";
      stops.forEach((stop, n) => {
        const t = share(p, ARRIVES[n], ARRIVES[n] + LANDS);
        stop.dataset.drawing = t > 0 ? "yes" : "no";
        stop.toggleAttribute("data-seen", t >= 1);
        const print = stop.querySelector<HTMLElement>(".map-photo")!;
        print.style.opacity = String(Math.min(1, t * 2.4));
        // put down from over it
        print.style.transform = t >= 1 ? "" : `translateY(${((1 - t) ** 2 * -26).toFixed(1)}px) scale(${(1 + (1 - t) ** 2 * 0.16).toFixed(3)})`;
      });
    },
  };
};

const pct = (n: number, of: number) => `${((n / of) * 100).toFixed(3)}%`;

export function HandMap({ children }: { children?: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const start = useCallback((stage: HTMLElement) => begin(stage), []);
  return (
    <Pinned screens={4} begin={start} label="Places I've been" className="next map">
      <div ref={root} className="map-board">
        <Ink drawing={coasts} w={MAP.w} h={MAP.h} seed={8} step={2.2} takes={1500} className="map-coasts" />
        <svg viewBox={`0 0 ${MAP.w} ${MAP.h}`} aria-hidden className="ink map-coasts">
          {AT.slice(1).map((to, n) => (
            <path key={n} d={hop(AT[n], to)} pathLength={1} className="map-hop" />
          ))}
          <g className="map-plane">
            <path d="M5,0L-4,-3.6L-1.6,0L-4,3.6ZM-1.6,0L5,0" />
          </g>
        </svg>
        <h3 className="hand map-title">
          <Writing words={wordsIn("Places").map((word) => ({ ...word, heavy: true }))} />
          <span className="sr-only">{PLACES.title}</span>
        </h3>
        {STOPS.map(({ slug, label, image }, n) => (
          <div key={slug} className="map-stop">
            <Ink drawing={RINGS[n]} w={MAP.w} h={MAP.h} seed={n + 3} nib={RING} step={1.4} takes={320} className="map-coasts" />
            <div className="map-photo hand" style={{ left: pct(TAPED[n][0], MAP.w), top: pct(TAPED[n][1], MAP.h), width: pct(WIDE, MAP.w) } as CSSProperties}>
              <Print label={label} image={image} sizes="20rem" />
              {[0, 1].map((side) => (
                <Ink key={side} drawing={tape} w={28} h={10} seed={n * 2 + side + 1} takes={200} after={220} className="map-tape" />
              ))}
            </div>
          </div>
        ))}
      </div>
      {children}
    </Pinned>
  );
}

const RINGS = AT.map(ring);
const RING = { ink: "var(--glow)", width: 0.7 };

"use client";

import { useCallback, type CSSProperties } from "react";
import { PLACES } from "@/lib/site";
import { Ink } from "../../hand/Ink";
import { Writing, wordsIn } from "../../hand/Writing";
import { easeInOut, share } from "../../passage/stage";
import { Scene } from "../chain/Chain";
import type { ScenePlayer } from "../chain/links";
import { Print } from "../Print";
import { MAP, coasts, cover, hop, reverse, ring, tape, tie } from "./mapArt";
import { STOPS } from "./stops";
import "./places.css";

/** A map drawn by hand. A line's drawn from one place to the next, and a photo's
 *  taped down for each as it's got to. */

/** when the first's got to and the last, how much further on the photo's down, and
 *  how much of the way each takes to get to from the one before */
const [FIRST, LAST] = [0.06, 0.845];
const LANDS = 0.07;
/** (a long way takes longer, but not by as much) */
const ARRIVES = (() => {
  const far = STOPS.slice(1).map(({ spot }, n) => Math.sqrt(Math.hypot(spot[0] - STOPS[n].spot[0], spot[1] - STOPS[n].spot[1])) + 9);
  const all = far.reduce((sum, one) => sum + one, 0);
  let gone = 0;
  return [FIRST, ...far.map((one) => FIRST + ((gone += one) / all) * (LAST - FIRST))];
})();

const begin = (stage: HTMLElement): ScenePlayer => {
  const hops = [...stage.querySelectorAll<SVGPathElement>(".map-hop")];
  const stops = [...stage.querySelectorAll<HTMLElement>(".map-stop")];
  const plane = stage.querySelector<SVGGElement>(".map-plane")!;
  const lengths = hops.map((path) => path.getTotalLength());
  let last = -1;
  return {
    play(p) {
      if (p === last) return;
      last = p;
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
const [END] = STOPS.slice(-1);

export function HandMap() {
  const start = useCallback((stage: HTMLElement) => begin(stage), []);
  return (
    <Scene begin={start} label="Places I've been" className="map">
      <div data-map className="map-board">
        <Ink drawing={coasts} w={MAP.w} h={MAP.h} seed={8} step={2.2} takes={1500} className="map-layer" />
        <p aria-hidden className="hand map-sea">
          <Writing words={wordsIn("Pacific Ocean")} seed={3} />
        </p>
        <svg viewBox={`0 0 ${MAP.w} ${MAP.h}`} aria-hidden className="ink map-layer">
          {STOPS.slice(1).map(({ spot }, n) => (
            <path key={n} d={hop(STOPS[n].spot, spot)} pathLength={1} className="map-hop" />
          ))}
          <g className="map-plane">
            <path d="M5,0L-4,-3.6L-1.6,0L-4,3.6ZM-1.6,0L5,0" />
          </g>
        </svg>
        <i data-end className="map-end" style={{ left: pct(END.spot[0], MAP.w), top: pct(END.spot[1], MAP.h) }} />
        <h3 className="hand map-title">
          <Writing words={TITLE} />
          <span className="sr-only">{PLACES.title}</span>
        </h3>
        {STOPS.map(({ slug, label, image, wide, tall }, n) => (
          <div key={slug} className="map-stop">
            {(["ring", "wide", "tall"] as const).map((what) => (
              <Ink key={what} drawing={LINES[n][what]} w={MAP.w} h={MAP.h} seed={n + 3} nib={RING} step={1.4} takes={320} after={what === "ring" ? 0 : 200} className={`map-layer map-${what}`} />
            ))}
            <div className="map-photo hand" style={{ "--x": wide.photo[0], "--y": wide.photo[1], "--tall-x": tall.photo[0], "--tall-y": tall.photo[1] } as CSSProperties}>
              <Print label={label} image={image} sizes="20rem" />
              {[0, 1].map((side) => (
                <Ink key={side} drawing={tape} w={28} h={10} seed={n * 2 + side + 1} takes={200} after={220} className="map-tape" />
              ))}
            </div>
          </div>
        ))}
      </div>
      {/* (these two are only there to be copied: see `fold.ts`) */}
      <div hidden className="map-reverse">
        <Ink drawing={reverse} w={72} h={180} seed={4} step={2} />
      </div>
      <div hidden className="map-cover">
        <Ink drawing={cover} w={200} h={250} seed={5} step={5} nib={BOLD} />
        <p className="hand">
          <Writing words={TITLE} />
        </p>
      </div>
    </Scene>
  );
}

const TITLE = [{ text: "Places", heavy: true }];
const BOLD = { ink: "#ececee", width: 2 };
const RING = { ink: "var(--glow)", width: 0.7 };
const LINES = STOPS.map(({ spot, wide, tall }) => ({ ring: ring(spot), wide: tie(...wide.tie), tall: tie(...tall.tie) }));

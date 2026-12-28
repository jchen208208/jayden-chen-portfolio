"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { onRelight, share } from "../../passage/stage";
import { Panorama } from "../../panorama";
import { onScrolled, scrollerOf } from "../../scroll/scrolled";
import { lab } from "./lab";
import { MAP, cityToCity, lightsOn, type Skyline } from "./skylines";

/** Development only: Experience's skyline, as it is or following the scroll. */

export function SkylineWays() {
  const reduced = usePrefersReducedMotion();
  const { list } = lab.use();
  return list === "none" || reduced ? <Panorama /> : <Moving key={list} list={list} />;
}

/** the role that's the first of the ones back home: the city's changed by when
 *  it's got to */
const HOME = 4;

function Moving({ list }: { list: "cities" | "lights" }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    const scroller = canvas && scrollerOf(canvas);
    if (!canvas || !scroller) return;
    let skyline: Skyline | null = null;
    let gone = false;
    let shown = -1;
    /** how far a role's got up the window: 1 once its middle's this far up it */
    const far = () => Math.max(1, scroller.scrollHeight - scroller.clientHeight);
    const stretch = (): [number, number] => {
      const role = scroller.querySelectorAll<HTMLElement>(".xp-item")[HOME];
      if (!role) return [0.35, 0.65];
      const top = role.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
      const h = scroller.clientHeight;
      return [(top - h * 1.02) / far(), (top - h * 0.3) / far()];
    };
    const draw = () => {
      if (!skyline) return;
      const p = share(scroller.scrollTop, 0, far());
      if (p === shown) return;
      shown = p;
      skyline.play(list === "lights" ? 0.06 + 0.94 * share(p, 0, 0.92) : p);
    };
    const fit = () => {
      if (!skyline?.size()) return;
      shown = -1;
      draw();
      setDrawn(true);
    };
    (list === "cities" ? cityToCity(canvas, stretch) : lightsOn(canvas))
      .then((made) => {
        if (gone) return;
        skyline = made;
        fit();
      })
      .catch(() => {});
    const stop = onScrolled(scroller, draw);
    let timer = 0;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(fit, 150);
    });
    ro.observe(canvas);
    const unlight = onRelight(() => {
      shown = -1;
      draw();
    });
    return () => {
      gone = true;
      stop();
      ro.disconnect();
      unlight();
      window.clearTimeout(timer);
    };
  }, [list]);

  return <canvas ref={ref} aria-hidden data-drawn={drawn || undefined} className="panorama" style={{ "--map-aspect": MAP.w / MAP.h } as CSSProperties} />;
}

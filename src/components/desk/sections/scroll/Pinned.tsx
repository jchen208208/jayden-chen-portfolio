"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { share } from "../passage/stage";
import { onScrolled, scrollerOf, useLast } from "./scrolled";
import "./scroll.css";

/**
 * A stage the size of the window that's pinned to it while the page scrolls on
 * for a few windows more, with something on it that's drawn from how far that's
 * got (`Player.play`) and nothing else: it runs backwards too, and stops where
 * the scroll does. With reduced motion it isn't pinned, and is as it ends up.
 */

export type Player = {
  /** it's `w` by `h` px now. Always called before anything's played */
  size?(w: number, h: number): void;
  /** `p` of the way through, 0 to 1, having come `come` of the way up the
   *  window to get there */
  play(p: number, come: number): void;
  remove?(): void;
};

/** takes it to `p` of the way through, from something on the stage: scrolls it
 *  there (or puts it there `at once`), or, where it isn't pinned, just shows it */
export function goTo(from: HTMLElement, p: number, atOnce = false) {
  from.closest(".pinned")?.dispatchEvent(new CustomEvent("pinned-go", { detail: { p, atOnce } }));
}

/** px short of its end that it's done: on a screen that's scaled, the page can
 *  stop scrolling a fraction of one before that */
const NEAR_ENOUGH = 2;

export function Pinned({
  screens,
  begin,
  className = "",
  label,
  last = true,
  children,
}: {
  screens: number;
  begin: (stage: HTMLElement, reduced: boolean) => Player;
  className?: string;
  label: string;
  /** the last thing on its page, and goes right to the end of it */
  last?: boolean;
  children?: ReactNode;
}) {
  const reduced = usePrefersReducedMotion();
  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  useLast(rootRef, last);

  useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    const scroller = root && scrollerOf(root);
    if (!root || !stage || !scroller) return;
    const player = begin(stage, reduced);
    let [w, h] = [0, 0];
    let shown = "";
    const draw = () => {
      if (!h) return;
      const past = scroller.getBoundingClientRect().top - root.getBoundingClientRect().top;
      const p = reduced ? 1 : share(past, 0, h * screens - NEAR_ENOUGH);
      const come = reduced ? 1 : share(past, -h, 0);
      if (shown === `${p} ${come}`) return;
      shown = `${p} ${come}`;
      root.toggleAttribute("data-here", come > 0.5);
      player.play(p, come);
    };
    const measure = () => {
      const [nw, nh] = [root.clientWidth, scroller.clientHeight];
      if (!nw || !nh || (nw === w && nh === h)) return;
      [w, h] = [nw, nh];
      root.style.setProperty("--window", `${h}px`);
      root.style.height = reduced ? "" : `${Math.round(h * (1 + screens))}px`;
      player.size?.(w, h);
      shown = "";
      draw();
    };
    measure();
    const stop = onScrolled(scroller, draw);
    const go = (e: Event) => {
      const { p, atOnce } = (e as CustomEvent<{ p: number; atOnce: boolean }>).detail;
      if (reduced) return player.play(p, 1);
      const top = root.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
      scroller.scrollTo({ top: top + p * h * screens, behavior: atOnce ? "instant" : "smooth" });
    };
    root.addEventListener("pinned-go", go);
    const ro = new ResizeObserver(measure);
    ro.observe(scroller);
    ro.observe(root);
    return () => {
      stop();
      root.removeEventListener("pinned-go", go);
      ro.disconnect();
      player.remove?.();
      root.style.height = "";
      root.removeAttribute("data-here");
    };
  }, [screens, begin, reduced]);

  return (
    <section ref={rootRef} aria-label={label} className={`pinned ${className}`}>
      <div ref={stageRef} className="pinned-stage">
        {children}
      </div>
    </section>
  );
}

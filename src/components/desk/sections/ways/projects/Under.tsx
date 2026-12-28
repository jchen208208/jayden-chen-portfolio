"use client";

import { useCallback } from "react";
import { easeInOut } from "../../passage/stage";
import { Pinned, type Player } from "../../scroll/Pinned";
import { scrollerOf } from "../../scroll/scrolled";
import { goingOn, settle } from "../onward";
import { NextPage, setOut } from "./NextPage";
import { Arrow, NextLink, type WayOn } from "./Stop";

/**
 * Development only: the page that's been read is a sheet of paper, and the next
 * one's lying under it. As it's scrolled on the sheet's lifted off, bending a
 * little, and the one under it comes up into the light.
 */

/** how many windows it takes */
const SCREENS = 1.5;
/** how the next page lies there: how big, how much further down (of the window),
 *  and how much of it is in the dark */
const LIES = { size: 0.92, down: 0.1, dark: 0.75 };
/** how far under the sheet's edge its shadow reaches, of the window */
const SHADOW = 0.3;

export function Under({ next, near, reduced, reach }: WayOn) {
  const begin = useCallback(
    (stage: HTMLElement): Player => {
      if (reduced) return { play() {} };
      const place = (h: number) => settle(stage, Math.round(h * (1 + SCREENS)));
      if (!near) return { size: (_, h) => place(h), play() {} };
      const [sheet, edge, page, dark] = [".onward-sheet", ".onward-edge", ".onward-next", ".onward-dark"].map((part) => stage.querySelector<HTMLElement>(part)!);
      let tall = 0;
      const { again, ...going } = goingOn(stage, (p) => {
        const up = easeInOut(p);
        stage.toggleAttribute("data-moving", p > 0 && p < 1);
        sheet.style.transform = up ? `translateY(${(-up * tall * (1 + SHADOW)).toFixed(2)}px)` : "";
        sheet.style.visibility = up < 1 ? "" : "hidden";
        // (it bends most half way)
        edge.style.transform = `scaleY(${Math.sin(Math.PI * up).toFixed(4)})`;
        page.style.transform = up < 1 ? `translateY(${((1 - up) * LIES.down * tall).toFixed(2)}px) scale(${(1 - (1 - LIES.size) * (1 - up)).toFixed(5)})` : "";
        dark.style.opacity = (LIES.dark * (1 - up)).toFixed(4);
        reach(p);
      });
      return {
        ...going,
        size(_, h) {
          place(h);
          tall = h;
          page.style.transform = "";
          setOut(stage, scrollerOf(stage)!);
          page.style.transformOrigin = `50% ${h / 2}px`;
          again();
        },
      };
    },
    [reduced, near, reach],
  );

  return (
    <Pinned screens={SCREENS} begin={begin} label={`Next project: ${next.name}`} className="onward onward-under">
      {near && !reduced && (
        <div aria-hidden inert className="onward-all">
          <div className="onward-next">
            <NextPage project={next} />
          </div>
          <div className="onward-dark" />
        </div>
      )}
      <div className="onward-sheet">
        <div aria-hidden className="onward-shadow" />
        <div aria-hidden className="onward-edge" />
        <div className="onward-stop">
          <h2 className="onward-heading skills-heading section-title">Next project</h2>
          <NextLink project={next} reduced={reduced} className="onward-name font-title">
            {next.name}
          </NextLink>
          <Arrow project={next} reduced={reduced} />
        </div>
      </div>
    </Pinned>
  );
}

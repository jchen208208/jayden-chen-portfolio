"use client";

import { useCallback, useMemo } from "react";
import { easeInOut, share } from "../../passage/stage";
import { Pinned, type Player } from "../../scroll/Pinned";
import { scrollerOf } from "../../scroll/scrolled";
import { goingOn, settle } from "../onward";
import { NextPage, setOut } from "./NextPage";
import { GoOn, NextLink, Place, type WayOn } from "./Stop";
import { layOut, under } from "./filling";

/**
 * Development only: the next project's name in very big, empty letters, which the
 * light fills up as the page is scrolled on. Once they're full they open down the
 * middle, like a pair of doors, and its page is behind them.
 */

/** when each part of it starts and stops, in windows scrolled */
const FILL = [0.5, 1.8];
const SAID = [1.9, 2.1];
const OPEN = [2.1, 2.9];
const SCREENS = 3;

/** the most room the name's given, as shares of the window's width and height */
const ROOM = { w: 0.74, h: 0.42 };
/** the capitals' own top and bottom, ems from their line's */
const CAPITALS = { top: 0.12, under: 0.1 };
/** how thick the surface is, px */
const SURFACE = 6;
/** the room between the page and either half, px */
const GAP = 14;
/** how big the page is before it's gone in to */
const FROM = 0.88;

/** the name's there four times over: empty, the surface, and full, which is two
 *  halves */
const LAYERS = ["empty", "surface", "left", "right"];

export function FillUp({ next, index, of, near, reduced, reach }: WayOn) {
  const words = useMemo(() => next.name.split(" "), [next.name]);

  const begin = useCallback(
    (stage: HTMLElement): Player => {
      const find = (part: string) => stage.querySelector<HTMLElement>(part)!;
      const [stop, name, mark, many] = [".onward-stop", ".onward-big", ".onward-mark", ".onward-mark b"].map(find);
      const [empty, surface, left, right] = LAYERS.map((layer) => find(`[data-layer=${layer}]`));
      const said = [find(".onward-heading"), find(".onward-where"), find(".onward-go-on"), empty, mark];
      const layers = [empty, surface, left, right].map((layer) => [...layer.children] as HTMLElement[]);
      /** the letters' size, and what the name takes up, px */
      let [size, wide, tall] = [1, 0, 0];
      let middle = 0;

      const lay = (w: number, h: number) => {
        middle = w / 2;
        name.style.fontSize = "100px";
        // (a word's own spacing comes after its last letter too)
        const widths = layers[0].map((word) => word.offsetWidth / 100 - 0.05);
        const laid = layOut(words, widths, w * ROOM.w, Math.min(h * ROOM.h, w * 0.5));
        [size, wide, tall] = [laid.size, laid.w * laid.size, laid.h * laid.size];
        name.style.cssText = `font-size:${size}px;width:${wide}px;height:${tall}px`;
        for (const layer of layers) layer.forEach((word, i) => (word.style.cssText = `left:${laid.at[i].x}em;top:${laid.at[i].y}em`));
      };

      /** how full it is, 0 to 1 */
      const fill = (f: number) => {
        const [top, bottom] = [CAPITALS.top * size, tall - CAPITALS.under * size];
        const at = bottom + (top - bottom) * f;
        // (it's all the way under them to begin with, and over them once it's full)
        const level = Math.round((at + SURFACE * (4 - 8 * f)) / 3) * 3;
        surface.style.clipPath = under(level, f, wide, tall * 1.2);
        left.style.clipPath = right.style.clipPath = under(level + SURFACE, f, wide, tall * 1.2);
        surface.style.visibility = f < 1 ? "" : "hidden";
        mark.style.transform = `translateY(${at.toFixed(1)}px)`;
        many.textContent = `${Math.floor(f * 100)}%`;
      };

      if (reduced) return { size: lay, play: () => fill(1) };
      const place = (w: number, h: number) => {
        settle(stage, Math.round(h * (1 + SCREENS)));
        lay(w, h);
      };
      if (!near) return { size: place, play: () => fill(0) };
      const [all, page] = [find(".onward-all"), find(".onward-next")];

      const { again, ...going } = goingOn(stage, play);
      return {
        ...going,
        size(w, h) {
          place(w, h);
          page.style.transform = "";
          setOut(stage, scrollerOf(stage)!);
          page.style.transformOrigin = `50% ${h / 2}px`;
          again();
        },
      };

      function play(p: number) {
        const gone = p * SCREENS;
        fill(share(gone, FILL[0], FILL[1]));
        const still = 1 - share(gone, SAID[0], SAID[1]);
        for (const one of said) one.style.opacity = String(still);
        // (not `inert`: the name may have the focus, and the arrow keys with it)
        stop.style.pointerEvents = still < 1 ? "none" : "";

        const open = easeInOut(share(gone, OPEN[0], OPEN[1]));
        const apart = middle * open;
        if (open > 0) {
          left.style.clipPath = "inset(-20% 50% -20% -20%)";
          right.style.clipPath = "inset(-20% -20% -20% 50%)";
        }
        left.style.transform = open > 0 ? `translateX(${(-apart).toFixed(1)}px)` : "";
        right.style.transform = open > 0 ? `translateX(${apart.toFixed(1)}px)` : "";
        left.style.visibility = right.style.visibility = open < 1 ? "" : "hidden";
        all.style.visibility = open > 0 ? "visible" : "hidden";
        all.style.clipPath = open < 1 ? `inset(0 ${(middle - Math.max(0, apart - GAP)).toFixed(1)}px)` : "";
        page.style.transform = open < 1 ? `scale(${(FROM + (1 - FROM) * open).toFixed(5)})` : "";
        reach(p);
      }
    },
    [reduced, near, words, reach],
  );

  return (
    <Pinned screens={SCREENS} begin={begin} label={`Next project: ${next.name}`} className="onward onward-fill">
      {near && !reduced && (
        <div aria-hidden inert className="onward-all">
          <div className="onward-next">
            <NextPage project={next} />
          </div>
        </div>
      )}
      <div className="onward-stop">
        <h2 className="onward-heading skills-heading section-title">Next project</h2>
        <NextLink project={next} reduced={reduced} className="onward-big font-title">
          {LAYERS.map((layer) => (
            <span key={layer} aria-hidden data-layer={layer}>
              {words.map((word, i) => (
                <span key={i}>{word}</span>
              ))}
            </span>
          ))}
          <span aria-hidden className="onward-mark">
            <b>0%</b>
          </span>
        </NextLink>
        <Place index={index} of={of} />
        <GoOn project={next} reduced={reduced}>Keep scrolling to fill it up</GoOn>
      </div>
    </Pinned>
  );
}

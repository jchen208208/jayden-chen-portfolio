"use client";

import { useCallback } from "react";
import { easeInOut, share } from "../../passage/stage";
import { Pinned, type Player } from "../../scroll/Pinned";
import { scrollerOf } from "../../scroll/scrolled";
import { goingOn, settle } from "../onward";
import { NextPage, light, setOut, windowIn } from "./NextPage";
import { Arrow, NextLink, type WayOn } from "./Stop";

/**
 * Development only: the next project's picture is waiting small at the end of
 * this one, with its name beside it. As the page is scrolled on it grows, in one
 * go, into the top of its own page, and the name goes round under it.
 */

/** how many windows it takes */
const SCREENS = 1.5;
/** the most room its picture has while it's waiting, as shares of the window */
const SMALL = { w: 0.3, h: 0.46 };
/** the room between that and its name, and at the sides, px */
const [BETWEEN, SIDES] = [64, 56];
/** the name leads: it's down out of the picture's way, then under it (when each
 *  starts and stops, 0 to 1). It's all one movement, so they overlap */
const [PICTURE, DOWN, IN] = [
  [0.12, 1],
  [0, 0.4],
  [0.28, 0.98],
];

export function Grows({ next, near, reduced, reach }: WayOn) {
  const begin = useCallback(
    (stage: HTMLElement): Player => {
      if (reduced) return { play() {} };
      const place = (h: number) => settle(stage, Math.round(h * (1 + SCREENS)));
      if (!near) return { size: (_, h) => place(h), play() {} };
      const find = (part: string) => stage.querySelector<HTMLElement>(part)!;
      const [top, picture, words, title, dates, back, esc] = [".onward-page", ".onward-picture", ".onward-words", ".onward-title", ".onward-dates", ".onward-back", ".onward-esc"].map(find);
      const [said, link, arrow] = [".onward-said", ".onward-spot", ".onward-go-on"].map(find);
      /** where they wait, from where their page has them, px, and how big */
      let from = { x: 0, y: 0, size: 1, wordsX: 0, wordsSize: 1 };
      /** the picture's bottom, down its own box, px, and how far under that the name
       *  is: as it waits, and on its page. (It goes by that, so that it's round the
       *  picture wherever they've both to go) */
      let [bottom, waits, ends] = [0, 0, 0];

      const { again, ...going } = goingOn(stage, (p) => {
        const [grown, down, across] = [PICTURE, DOWN, IN].map(([a, b]) => easeInOut(share(p, a, b)));
        stage.toggleAttribute("data-moving", p > 0 && p < 1);
        const size = from.size + (1 - from.size) * grown;
        picture.style.transform = grown < 1 ? `translate(${(from.x * (1 - grown)).toFixed(2)}px, ${(from.y * (1 - grown)).toFixed(2)}px) scale(${size.toFixed(5)})` : "";
        const lower = from.y * (1 - grown) + bottom * (size - 1) + (waits - ends) * (1 - down);
        const wordsSize = from.wordsSize + (1 - from.wordsSize) * across;
        words.style.transform = across < 1 || down < 1 ? `translate(${(from.wordsX * (1 - across)).toFixed(2)}px, ${lower.toFixed(2)}px) scale(${wordsSize.toFixed(5)})` : "";
        light(top, 0.35 + 0.65 * easeInOut(share(p, 0, 0.5)));
        const still = 1 - share(p, 0.02, 0.2);
        said.style.opacity = arrow.style.opacity = still.toFixed(3);
        said.style.transform = `translateY(${(-24 * easeInOut(share(p, 0, 0.3))).toFixed(2)}px)`;
        link.style.pointerEvents = p > 0.2 ? "none" : "";
        dates.style.opacity = share(p, 0.6, 0.9).toFixed(3);
        back.style.opacity = esc.style.opacity = share(p, 0.65, 0.95).toFixed(3);
        reach(p);
      });

      return {
        ...going,
        size(w, h) {
          place(h);
          picture.style.transform = words.style.transform = "";
          const at = setOut(stage, scrollerOf(stage)!);
          const its = windowIn(top);
          const name = document.createRange();
          name.selectNodeContents(title);
          const wide = Math.max(...[...name.getClientRects()].map((r) => r.width));
          const size = Math.min((w * SMALL.w) / its.w, (h * SMALL.h) / its.h);
          const room = w - SIDES * 2 - its.w * size - BETWEEN;
          const wordsSize = Math.min(1, room / wide);
          // the two of them side by side, in the middle
          const both = its.w * size + BETWEEN + Math.max(wide * wordsSize, said.offsetWidth);
          const x = Math.max(SIDES, (w - both) / 2);
          const beside = x + its.w * size + BETWEEN;
          const tall = said.offsetHeight + title.offsetHeight * wordsSize;
          const middle = h * 0.47;
          const y = middle - tall / 2;
          said.style.left = `${beside}px`;
          said.style.top = `${y}px`;
          from = {
            size,
            x: x - at.x - its.x * size,
            y: middle - (its.h * size) / 2 - at.y - its.y * size,
            wordsX: beside - at.x,
            wordsSize,
          };
          bottom = its.y + its.h;
          waits = y + said.offsetHeight - (middle + (its.h * size) / 2);
          ends = words.offsetTop - bottom;
          link.style.cssText = `left:${x - 16}px;top:${middle - Math.max(tall, its.h * size) / 2 - 16}px;width:${both + 32}px;height:${Math.max(tall, its.h * size) + 32}px`;
          again();
        },
      };
    },
    [reduced, near, reach],
  );

  return (
    <Pinned screens={SCREENS} begin={begin} label={`Next project: ${next.name}`} className="onward onward-grows">
      {near && !reduced && (
        <div aria-hidden inert className="onward-all">
          <NextPage project={next} />
        </div>
      )}
      {reduced ? (
        <div className="onward-stop">
          <h2 className="onward-heading skills-heading section-title">Next project</h2>
          <NextLink project={next} reduced className="onward-name font-title">
            {next.name}
          </NextLink>
          <Arrow project={next} reduced />
        </div>
      ) : (
        <>
          <h2 className="onward-said skills-heading section-title">Next project</h2>
          <NextLink project={next} reduced={false} className="onward-spot">
            {null}
          </NextLink>
          <Arrow project={next} reduced={false} />
        </>
      )}
    </Pinned>
  );
}

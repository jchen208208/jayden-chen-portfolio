"use client";

import { useCallback } from "react";
import { easeInOut, share } from "../../passage/stage";
import { Pinned, type Player } from "../../scroll/Pinned";
import { scrollerOf } from "../../scroll/scrolled";
import { goingOn, settle } from "../onward";
import { NextPage, PageTop, light, setOut } from "./NextPage";
import { Arrow, NextLink, type WayOn } from "./Stop";

/**
 * Development only: the projects hang side by side on one long wall. At the end of
 * one its picture's come back to, with the next one's already coming in at the
 * right; and scrolling on goes along the wall to it.
 */

/** how many windows it takes */
const SCREENS = 1.5;
/** how far across the window the next one's left side is to begin with */
const COMING = 0.66;
/** the wall between two pictures, px */
const WALL = 104;
/** a name's a bit nearer than its picture, so it goes by faster: this much further
 *  on the way, px */
const NEARER = 72;
/** the room there has to be at the right of the next one's name, and under it, px */
const [SIDE, UNDER] = [48, 84];

export function Across({ now, next, near, reduced, reach }: WayOn) {
  const begin = useCallback(
    (stage: HTMLElement): Player => {
      if (reduced) return { play() {} };
      const place = (h: number) => settle(stage, Math.round(h * (1 + SCREENS)));
      if (!near) return { size: (_, h) => place(h), play() {} };
      const find = (part: string) => stage.querySelector<HTMLElement>(part)!;
      const [mine, page, back, esc, said, link] = [".onward-mine", ".onward-page", ".onward-back", ".onward-esc", ".onward-said", ".onward-spot"].map(find);
      const myWords = mine.querySelector<HTMLElement>(".onward-words")!;
      const [words, title] = [".onward-words", ".onward-title"].map((part) => page.querySelector<HTMLElement>(part)!);
      /** how far there is to go along, and how much lower they are to begin with (on
       *  a tall window), px */
      let [far, low] = [0, 0];
      /** the two of them, one to the other, px */
      let apart = 0;
      /** how big it all is to begin with, as it's seen from a step back if the
       *  window's not tall enough for the name; and the name by itself */
      let [small, size] = [1, 1];

      const { again, ...going } = goingOn(stage, (p) => {
        const gone = easeInOut(p);
        stage.toggleAttribute("data-moving", p > 0 && p < 1);
        const left = far * (1 - gone);
        const down = (low * (1 - gone)).toFixed(2);
        const as = small + (1 - small) * gone;
        const put = (el: HTMLElement, x: number) => (el.style.transform = `translate(${x.toFixed(2)}px, ${down}px) scale(${as.toFixed(5)})`);
        put(mine, left - apart * as);
        myWords.style.transform = `translateX(${(-NEARER * gone).toFixed(2)}px)`;
        said.style.transform = `translate(${left.toFixed(2)}px, ${down}px)`;
        if (gone < 1) {
          put(page, left);
          words.style.transform = `translateX(${(NEARER * (1 - gone)).toFixed(2)}px) scale(${(size + (1 - size) * gone).toFixed(5)})`;
        } else page.style.transform = words.style.transform = "";
        mine.style.visibility = gone < 1 ? "" : "hidden";
        // the light goes along with it, and leaves the one before in the dark
        mine.style.opacity = (1 - easeInOut(share(p, 0.3, 0.9))).toFixed(3);
        light(mine, 1 - easeInOut(share(p, 0.1, 0.7)));
        light(page, easeInOut(share(p, 0.2, 0.85)));
        said.style.opacity = (1 - share(p, 0.15, 0.55)).toFixed(3);
        link.style.pointerEvents = p > 0.2 ? "none" : "";
        back.style.opacity = esc.style.opacity = share(p, 0.65, 0.95).toFixed(3);
        reach(p);
      });

      return {
        ...going,
        size(w, h) {
          place(h);
          page.style.transform = words.style.transform = "";
          const at = setOut(stage, scrollerOf(stage)!);
          mine.style.cssText += `;left:${at.x}px;top:${at.y}px;width:${at.w}px`;
          const starts = Math.max(w * COMING, at.x + 1);
          far = starts - at.x;
          apart = at.w + WALL;
          low = Math.max(0, (h - Math.max(mine.offsetHeight, page.offsetHeight)) / 2 - at.y);
          if (low < 40) low = 0;
          const name = document.createRange();
          name.selectNodeContents(title);
          const wide = Math.max(...[...name.getClientRects()].map((r) => r.width));
          const named = words.offsetTop + title.offsetHeight;
          small = Math.min(1, (h - UNDER - at.y) / named);
          size = Math.min(1, ((w - starts - SIDE) / small - NEARER) / wide);
          said.style.left = `${at.x}px`;
          said.style.top = `${at.y}px`;
          link.style.cssText = `left:${starts - 12}px;top:${at.y + low - 12}px;width:${w - starts + 12}px;height:${page.offsetHeight * small + 24}px`;
          again();
        },
      };
    },
    [reduced, near, reach],
  );

  return (
    <Pinned screens={SCREENS} begin={begin} label={`Next project: ${next.name}`} className="onward onward-across">
      {near && !reduced && (
        <div aria-hidden inert className="onward-all">
          <PageTop project={now} className="onward-mine" />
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
          <h2 className="onward-said skills-heading section-title">
            Next project
            <Arrow project={next} reduced={false} />
          </h2>
          <NextLink project={next} reduced={false} className="onward-spot">
            {null}
          </NextLink>
        </>
      )}
    </Pinned>
  );
}

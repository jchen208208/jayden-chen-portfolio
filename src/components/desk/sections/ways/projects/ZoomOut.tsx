"use client";

import { useCallback } from "react";
import { clamp, easeInOut, share } from "../../passage/stage";
import { projectsCards } from "../../projects";
import { Pinned, type Player } from "../../scroll/Pinned";
import { scrollerOf } from "../../scroll/scrolled";
import { CardWindow, DEX, NextPage, hasOwnFace, setOut } from "./NextPage";
import { GoOn, NextLink, Place, type WayOn } from "./Stop";
import { between, placed, putting, seen, type Rect, type View } from "./camera";

/**
 * Development only: the end of a project's page, which turns out to have been in
 * that project's window, in the grid of all of them. It's seen from further and
 * further off till it's one of the grid; the light goes on to the next one; and
 * that one's gone into, till it's where its own page has it.
 */

/** when each part of it starts and stops, in windows scrolled */
const BACK = [0.5, 1.45];
const ACROSS = [1.6, 2.05];
const INTO = [2.25, 3.15];
const SCREENS = 3.25;

/** a window's own measurements, as shares of its width: how much of it is its
 *  screen, and where the middle of that is */
const SCREEN = { w: 352 / 360, h: 246 / 360, middle: 155 / 360 };
/** how much of the grid is seen at its furthest off, px of its own */
const SEEN = { w: 1250, h: 1000 };
/** how far the view goes along with whichever window it's on */
const ALONG = 0.3;
/** the light left on the ones it isn't on */
const DIM = 0.5;
/** the room there's left over the grid, for its title, and under it, px of its own */
const ROOM = { over: 210, under: 56 };

/** how brightly a window's lit */
function light(el: HTMLElement, lit: number) {
  el.style.setProperty("--light", lit.toFixed(3));
  el.style.setProperty("--lit", `${Math.round(100 * lit)}%`);
}

export function ZoomOut({ now, next, index, of, near, reduced, reach }: WayOn) {
  const begin = useCallback(
    (stage: HTMLElement): Player => {
      if (reduced || !near) return { play() {} };
      const find = (part: string) => stage.querySelector<HTMLElement>(part)!;
      const [all, grid, mine, stop, page, picture, words, dates] = [".onward-all", ".onward-grid", ".onward-mine", ".onward-stop", ".onward-page", ".onward-picture", ".onward-words", ".onward-dates"].map(find);
      const [back, esc] = [find(".onward-back"), find(".onward-esc")];
      const face = stage.querySelector<HTMLElement>(".onward-face");
      const cards = [...grid.querySelectorAll<HTMLElement>("li")];
      const [read, coming] = [cards[index - 1], cards[index]];
      read.dataset.card = "mine";
      coming.dataset.card = "next";
      // (they aren't to come up one by one as they're seen)
      for (const img of grid.querySelectorAll("img")) img.loading = "eager";
      const scroller = scrollerOf(stage)!;

      let at: Rect = { x: 0, y: 0, w: 1, h: 1 };
      let [mineIs, nextIs]: Rect[] = [at, at];
      let views: View[] = [];
      let first: Rect = at;
      /** the Dex: how much further down its page has its name when it's a window */
      let drop = 0;
      /** how wide the Dex is on its page */
      let dex = 0;

      /** the project that's been read: what was on the screen goes off with it, and
       *  it's a picture again */
      const showMine = (view: View, off: number, across: number, into: number) => {
        const { x, y, w } = seen(mineIs, view);
        const shrunk = w / first.w;
        const said = 1 - share(off, 0.1, 0.4);
        stop.style.transform = off > 0 ? placed(x - first.x * shrunk, y - first.y * shrunk, shrunk) : "";
        stop.style.opacity = String(said);
        // (not `inert`: the name may have the focus, and the arrow keys with it)
        stop.style.pointerEvents = said < 1 ? "none" : "";
        mine.style.transform = placed(x, y, w / at.w);
        mine.style.opacity = String((1 - (1 - DIM) * across) * (1 - share(into, 0, 0.6)));
        grid.style.setProperty("--mine", mine.style.opacity);
        mine.style.setProperty("--shown", String(share(off, 0.3, 0.75)));
        light(mine, 1 - across);
      };

      /** the next one, which is its page from the start */
      const showNext = (view: View, across: number, into: number) => {
        const { x, y, w } = seen(nextIs, view);
        const place = into < 1 ? placed(x - at.x, y - at.y, w / at.w) : "";
        const bright = DIM + (1 - DIM) * across;
        page.style.transform = place;
        page.style.opacity = String(bright);
        light(page, across);
        // (it hops as it does in the list when it's pointed at)
        stage.style.setProperty("--hop", (easeInOut(share(across, 0.4, 1)) * (1 - easeInOut(share(into, 0, 0.7)))).toFixed(4));
        stage.style.setProperty("--file", String(1 - share(into, 0.1, 0.45)));
        words.style.transform = into < 1 && drop ? `translateY(${(drop * (1 - into)).toFixed(2)}px)` : "";
        dates.style.opacity = String(share(into, 0.35, 0.7));
        back.style.opacity = esc.style.opacity = String(share(into, 0.85, 1));
        grid.style.setProperty("--next", String(bright * (1 - share(into, 0.05, 0.3))));
        if (!face) return;
        // its page's picture comes up over its card's, or, the Dex, out of it
        const come = share(into, 0.3, 0.6);
        picture.style.opacity = String(come);
        face.style.transform = place;
        face.style.opacity = String(bright * (dex ? 1 - share(into, 0.45, 0.75) : 1 - Math.floor(come)));
        light(face, across);
        if (!dex) return;
        const k = share(into, 0.3, 1);
        const small = (at.w * DEX.w) / dex;
        const [x0, y0] = [at.w * DEX.x - ((at.w - dex) / 2) * small, at.w * DEX.y];
        picture.style.transform = k < 1 ? placed(x0 * (1 - k), y0 * (1 - k), small + (1 - small) * k) : "";
      };

      return {
        size(w, h) {
          at = setOut(stage, scroller);
          grid.style.transform = "none";
          grid.style.width = `${Math.min(1152, w * 0.94)}px`;
          const corner = grid.getBoundingClientRect();
          const windowOf = (card: HTMLElement): Rect => {
            const r = card.querySelector(".proj-window")!.getBoundingClientRect();
            return { x: r.left - corner.left, y: r.top - corner.top, w: r.width, h: r.height };
          };
          [mineIs, nextIs] = [windowOf(read), windowOf(coming)];
          drop = (at.w * 282) / 360 - picture.offsetHeight;
          dex = picture.querySelector<HTMLElement>(".rotom-window")?.offsetWidth ?? 0;
          mine.style.width = `${at.w}px`;
          if (face) face.style.cssText = `left:${at.x}px;top:${at.y}px;width:${at.w}px`;

          // inside this project's screen, which is as black as the page
          const wide = Math.max(w / SCREEN.w, h / SCREEN.h) * 1.01;
          first = { x: w / 2 - wide / 2, y: h / 2 - wide * SCREEN.middle, w: wide, h: (wide * 282) / 360 };
          const zoom = Math.min(1, w / SEEN.w, h / SEEN.h);
          /** the grid from far off, with one of its windows more or less in the middle */
          const farOff = (one: Rect): View => {
            const x = corner.width / 2 + (one.x + one.w / 2 - corner.width / 2) * ALONG;
            const [top, bottom] = [h / 2 / zoom - ROOM.over, corner.height + ROOM.under - h / 2 / zoom];
            const y = bottom < top ? corner.height / 2 : clamp(one.y + one.h * 0.75, top, bottom);
            return { x: w / 2 - x * zoom, y: h / 2 - y * zoom, zoom };
          };
          views = [putting(mineIs, first), farOff(mineIs), farOff(nextIs), putting(nextIs, at)];
        },
        play(p) {
          const [off, across, into] = [BACK, ACROSS, INTO].map(([from, to]) => easeInOut(share(p * SCREENS, from, to)));
          const view = into > 0 ? between(views[2], views[3], into) : across > 0 ? between(views[1], views[2], across) : between(views[0], views[1], off);
          all.style.visibility = off > 0 ? "visible" : "hidden";
          grid.style.transform = placed(view.x, view.y, view.zoom);
          grid.style.setProperty("--others", String(DIM * (1 - share(into, 0.1, 0.65))));
          showMine(view, off, across, into);
          showNext(view, across, into);
          reach(p);
        },
      };
    },
    [reduced, near, index, next, reach],
  );

  return (
    <Pinned screens={SCREENS} begin={begin} label={`Next project: ${next.name}`} className="onward onward-out">
      {near && !reduced && (
        <div aria-hidden inert className="onward-all">
          <div className="onward-grid">
            <p className="onward-grid-title skills-heading section-title">Projects</p>
            {projectsCards()[0].body}
          </div>
          <div className="onward-mine proj-card">
            <CardWindow project={now} />
          </div>
          <NextPage project={next} />
          {hasOwnFace(next) && (
            <div className="onward-face proj-card">
              <CardWindow project={next} />
            </div>
          )}
        </div>
      )}
      <div className="onward-stop">
        <h2 className="onward-heading skills-heading section-title">Next project</h2>
        <NextLink project={next} reduced={reduced} className="onward-name font-title">
          {next.name}
        </NextLink>
        <Place index={index} of={of} />
        <GoOn reduced={reduced}>Keep scrolling</GoOn>
      </div>
    </Pinned>
  );
}

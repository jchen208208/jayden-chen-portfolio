"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect } from "react";
import { play, wake, type Cue } from "./sounds";

/**
 * Going from one project's page to the next, by a button at the
 * end of it. The browser keeps a picture of the page that's being left and puts it
 * over (or under) the one that's really there now, so what's done to a page can be
 * done to the whole of it: thrown, cleared away, pulled up (a view transition:
 * `next/dist/docs/01-app/02-guides/view-transitions.md`).
 */

const root = () => document.documentElement;

/** the page that's being gone to, and who's to be told that it's there */
let going: { href: string; there: () => void } | null = null;
/** whether something's in the middle of going */
let busy = false;

/** as long as a page is waited for, ms: the browser gives up at 4000 */
const LONGEST = 3500;

/** the next page takes over just as it'll be: its window's lit already, and it
 *  doesn't hop under a mouse that's only there by chance (`projects.css`) */
const mark = (arriving: boolean) => root().toggleAttribute("data-arriving", arriving);

/** how to put the page at `href` in this one's place (in the history as well, so
 *  back still goes to the list). It's done once that's there to be seen */
export function useChange(href: string) {
  const router = useRouter();
  useEffect(() => {
    router.prefetch(href);
  }, [router, href]);
  return useCallback(
    () =>
      new Promise<void>((there) => {
        going = { href, there };
        mark(true);
        router.replace(href, { scroll: false });
        window.setTimeout(there, LONGEST);
      }),
    [router, href],
  );
}

/** on the page that's been got to: says that it's there */
export function useArrival() {
  useLayoutEffect(() => {
    if (going?.href === location.pathname) {
      const { there } = going;
      going = null;
      const pictures = [...document.querySelectorAll<HTMLImageElement>("article > .proj-card img")];
      void Promise.allSettled(pictures.map((one) => one.decode())).then(there);
    }
    const moved = (e: PointerEvent) => {
      if (busy || !(e.movementX || e.movementY)) return;
      window.removeEventListener("pointermove", moved);
      mark(false);
    };
    window.addEventListener("pointermove", moved);
    return () => {
      window.removeEventListener("pointermove", moved);
      // (unless it's on to the one after)
      if (!busy) mark(false);
    };
  }, []);
}

/** what's done to the page that's being left, or to the one that's there now */
export type Part = "old" | "new";
export type Move = { on: Part | string; frames: Keyframe[]; easing?: string; from?: number; ms?: number };

/** a page's change with something to see: its first `ms` are before the next page is
 *  there, and after that the two pages can both be seen */
export type Turn = {
  change: () => Promise<void>;
  /** before it, ms, and what's drawn then, `at` ms into it */
  before: number;
  /** after it, ms */
  after: number;
  /** drawn all the way through: `at` counts on from before to after */
  draw?: (at: number) => void;
  /** what's heard, each when it's got to: `at` counts as it does for what's drawn */
  sounds?: readonly Cue[];
  /** just before the picture of this page is taken, and once the next is there */
  leaving?: () => void;
  arrived?: () => void;
  /** what's to be done to the two pages (their `from` and `ms` are after it).
   *  Nothing, if neither can be seen as it changes: there's something over them */
  pages?: (old: { w: number; h: number }) => Move[];
  /** everything's put away again, however it ended */
  done?: () => void;
};

const NAMES: Record<Part, string> = { old: "::view-transition-old(root)", new: "::view-transition-new(root)" };

/** does it, once: a second press while it's going does nothing. Leaving some other
 *  way meanwhile ends it where it is */
export async function turn({ change, before, after, draw, sounds = [], leaving, arrived, pages, done }: Turn) {
  if (busy) return;
  busy = true;
  wake();
  const toCome = [...sounds].sort((a, b) => a[0] - b[0]);
  let [raf, over] = [0, false];
  let shown: ViewTransition | null = null;
  const stop = () => {
    if (over) return;
    over = true;
    cancelAnimationFrame(raf);
    shown?.skipTransition();
    window.removeEventListener("popstate", stop);
    window.removeEventListener("keydown", left, true);
    window.removeEventListener("resize", stop);
    root().removeAttribute("data-turning");
    busy = false;
    done?.();
  };
  const left = (e: KeyboardEvent) => e.key === "Escape" && stop();
  window.addEventListener("popstate", stop);
  window.addEventListener("resize", stop);
  window.addEventListener("keydown", left, true);

  /** counts from 0 to `ms`, by `clock` or by the frames */
  const count = (ms: number, from: number, clock?: Animation) =>
    new Promise<void>((counted) => {
      let began: number | null = null;
      const step = (now: number) => {
        began ??= now;
        const at = Math.min(ms, clock ? Number(clock.currentTime ?? ms) : now - began);
        draw?.(from + at);
        while (!over && toCome.length && toCome[0][0] <= from + at) play(toCome.shift()![1]);
        if (at >= ms || over) counted();
        else raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    });

  await count(before, 0);
  if (over) return;
  leaving?.();
  if (!pages || !document.startViewTransition) {
    await change();
    if (over) return;
    arrived?.();
    if (!pages) await count(after, before);
    return stop();
  }
  root().setAttribute("data-turning", "");
  shown = document.startViewTransition(async () => {
    await change();
    if (!over) arrived?.();
  });
  try {
    await shown.ready;
  } catch {
    // (it's there, but this can't be seen: a window that's hidden, say)
    return stop();
  }
  const clock = root().animate([{ opacity: 1 }, { opacity: 1 }], { duration: after, pseudoElement: "::view-transition", fill: "both" });
  for (const { on, frames, easing = "linear", from = 0, ms = after - from } of pages({ w: innerWidth, h: innerHeight }))
    root().animate(frames, { duration: ms, delay: from, easing, fill: "both", pseudoElement: NAMES[on as Part] ?? on });
  await count(after, before, clock);
  stop();
}

/** 0 to 1, how far `at` is from `from` to `to` */
export const share = (at: number, from: number, to: number) => Math.min(1, Math.max(0, (at - from) / (to - from)));

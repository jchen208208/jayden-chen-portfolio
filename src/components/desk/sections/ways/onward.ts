"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, type RefObject } from "react";
import { scrollerOf } from "../scroll/scrolled";

/** Development only: going on from one page to the next by scrolling past the
 *  end of it. */

let left = -Infinity;
/** a wheel (or a trackpad) that's still turning when it gets there doesn't turn
 *  the new page: that's held still till it's let up for this many looks in a
 *  row, or for this many at most. (Looks, not time: while the page is busy being
 *  drawn, what the wheel's done is still to be heard of) */
const [LOOK, LET_UP, AT_MOST] = [40, 5, 40];

/** goes to `href`, once. It takes this page's place in the history, so back still
 *  goes to the list */
export function useOnward(href: string | null, ref: RefObject<HTMLElement | null>) {
  const router = useRouter();
  const gone = useRef(false);

  useEffect(() => {
    if (href) router.prefetch(href);
  }, [router, href]);

  // just got here that way: the rest of that scroll isn't for this page
  useEffect(() => {
    const scroller = ref.current && scrollerOf(ref.current);
    if (!scroller || performance.now() - left > 3000) return;
    // (a wheel can't be told to stop once it's turning, so it's given nothing to
    // turn: `onward.css`)
    scroller.toggleAttribute("data-hold-scroll", true);
    let [quiet, looks] = [0, 0];
    const turned = () => {
      quiet = 0;
    };
    const free = () => {
      window.clearInterval(timer);
      window.removeEventListener("wheel", turned);
      scroller.removeAttribute("data-hold-scroll");
    };
    const timer = window.setInterval(() => {
      if (++quiet > LET_UP || ++looks > AT_MOST) free();
    }, LOOK);
    window.addEventListener("wheel", turned, { passive: true });
    return free;
  }, [ref]);

  return useCallback(() => {
    if (gone.current || !href) return;
    gone.current = true;
    left = performance.now();
    router.replace(href, { scroll: false });
  }, [router, href]);
}

/** where something on this page is while it's scrolled to its top, px from the
 *  window's corner: where the next page will have its own */
export function placeAtTop(el: HTMLElement, scroller: HTMLElement) {
  const [at, view] = [el.getBoundingClientRect(), scroller.getBoundingClientRect()];
  return { x: at.left - view.left, y: at.top - view.top + scroller.scrollTop, w: at.width, h: at.height };
}

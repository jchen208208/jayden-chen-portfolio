"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, type RefObject } from "react";
import { goTo } from "../scroll/Pinned";
import { onScrolled, scrollerOf } from "../scroll/scrolled";

/** Development only: going on from one page to the next by scrolling past the
 *  end of it. */

/** the page that's being gone to, till it's there and the wheel's let up */
let going: string | null = null;

/** a wheel (or a trackpad) that's still turning when it gets there doesn't turn
 *  the new page: that's held still till it's let up for this many looks in a
 *  row, or for this many at most. (Looks, not time: while the page is busy being
 *  drawn, what the wheel's done is still to be heard of) */
const [LOOK, LET_UP, AT_MOST] = [40, 5, 40];
/** a page that's put straight back at its end as it opens (by the browser, say)
 *  hasn't been scrolled there, ms */
const SETTLED = 800;
/** what the new page has that the last one didn't lead up to comes up in, ms */
const COME_UP = 900;

/** (a wheel can't be told to stop once it's turning, so it's given nothing to
 *  turn: `onward.css`) */
function hold(scroller: HTMLElement, held: boolean) {
  if (!held) scroller.removeAttribute("data-hold-scroll");
  // (its bar's room is kept, if that takes any, so that nothing shifts)
  else if (!scroller.hasAttribute("data-hold-scroll")) scroller.dataset.holdScroll = scroller.offsetWidth > scroller.clientWidth ? "bar" : "";
}

/** the new page starts out just as the last one left it (`onward.css`) */
const mark = (arriving: boolean) => document.documentElement.toggleAttribute("data-onward", arriving);

/** says where the page has got to, 0 to 1 through the end of it, and goes to
 *  `href` at 1: once, and in this page's place in the history, so back still
 *  goes to the list */
export function useOnward(href: string, ref: RefObject<HTMLElement | null>) {
  const router = useRouter();
  const opened = useRef(0);
  const gone = useRef(false);

  useEffect(() => {
    router.prefetch(href);
  }, [router, href]);

  useEffect(() => {
    opened.current = performance.now();
  }, []);

  return useCallback(
    (p: number) => {
      const scroller = ref.current && scrollerOf(ref.current);
      if (p < 1 || gone.current || !scroller || performance.now() - opened.current < SETTLED) return;
      gone.current = true;
      going = href;
      hold(scroller, true);
      mark(true);
      router.replace(href, { scroll: false });
    },
    [router, href, ref],
  );
}

/** on a page that's been got to that way: the rest of that scroll isn't for it,
 *  and its picture doesn't mind the mouse till it's moved */
export function useArrival(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const scroller = ref.current && scrollerOf(ref.current);
    const here = location.pathname;
    if (!scroller || going !== here) return;
    const came = performance.now();
    hold(scroller, true);
    mark(true);
    let [quiet, looks] = [0, 0];
    const turned = () => {
      quiet = 0;
    };
    const timer = window.setInterval(() => {
      if (++quiet <= LET_UP && ++looks <= AT_MOST) return;
      window.clearInterval(timer);
      hold(scroller, false);
      going = null;
    }, LOOK);
    const moved = (e: PointerEvent) => {
      if (performance.now() - came < COME_UP || !(e.movementX || e.movementY)) return;
      window.removeEventListener("pointermove", moved);
      mark(false);
    };
    window.addEventListener("wheel", turned, { passive: true });
    window.addEventListener("keydown", turned);
    window.addEventListener("pointermove", moved);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("wheel", turned);
      window.removeEventListener("keydown", turned);
      window.removeEventListener("pointermove", moved);
      hold(scroller, false);
      // (or it's on to the one after)
      if (!going || going === here) mark(false);
    };
  }, [ref]);
}

/** how long it's stopped for, ms */
const CATCH = 350;

/** a full stop at the start of `.pinned` in `ref`: the first time the wheel
 *  carries the page there it's caught, for a moment, and so one hard flick can't
 *  go straight through. And the End key goes there, not past it */
export function useFullStop(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const pinned = ref.current?.querySelector<HTMLElement>(".pinned");
    const scroller = pinned && scrollerOf(pinned);
    if (!pinned || !scroller) return;
    let raf = 0;
    let caught = false;
    let wheeled = -Infinity;
    /** how far past it the page is, px */
    const past = () => scroller.getBoundingClientRect().top - pinned.getBoundingClientRect().top;
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY > 0) wheeled = performance.now();
    };
    const keep = (until: number) => {
      const over = past();
      if (over > 0) scroller.scrollBy({ top: -over, behavior: "instant" });
      raf = performance.now() < until ? requestAnimationFrame(() => keep(until)) : 0;
    };
    const stop = onScrolled(scroller, () => {
      const over = past();
      // (being put back can leave it a fraction of a px short)
      if (over < -scroller.clientHeight / 4) caught = false;
      if (over < 0 || caught) return;
      caught = true;
      // (nothing's moved yet that far in, so being put back isn't seen)
      if (over < scroller.clientHeight / 2 && performance.now() - wheeled < 500) keep(performance.now() + CATCH);
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "End" || e.ctrlKey || e.metaKey || e.altKey || past() > -1) return;
      e.preventDefault();
      goTo(pinned, 0);
    };
    scroller.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      stop();
      scroller.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
    };
  }, [ref]);
}

/** ms to a window of it, going there by itself */
const RIDE = 780;

/** scrolls the rest of the way to the end, from something in the page: anything
 *  the reader does stops it where it is */
export function ride(from: HTMLElement) {
  const scroller = scrollerOf(from);
  if (!scroller) return;
  const start = scroller.scrollTop;
  const far = scroller.scrollHeight - scroller.clientHeight - start;
  const lasts = (far / scroller.clientHeight) * RIDE;
  const began = performance.now();
  const ends = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
  let raf = 0;
  const stop = () => {
    cancelAnimationFrame(raf);
    ends.forEach((end) => window.removeEventListener(end, stop));
  };
  const on = (now: number) => {
    const t = Math.min(1, Math.max(0, now - began) / lasts);
    // (evenly, but for its start and its end)
    const eased = t < 0.1 ? (t * t) / 0.18 : t > 0.9 ? 1 - ((1 - t) * (1 - t)) / 0.18 : (t - 0.05) / 0.9;
    scroller.scrollTo({ top: start + far * eased + (t === 1 ? 2 : 0), behavior: "instant" });
    raf = requestAnimationFrame(on);
    if (t === 1 || !from.isConnected) stop();
  };
  ends.forEach((end) => window.addEventListener(end, stop, { passive: true }));
  raf = requestAnimationFrame(on);
}

/** where something on this page is while it's scrolled to its top, px from
 *  `stage`'s left and the window's top: where the next page will have its own */
export function placeAtTop(el: HTMLElement, stage: HTMLElement, scroller: HTMLElement) {
  const [at, on, view] = [el, stage, scroller].map((one) => one.getBoundingClientRect());
  return { x: at.left - on.left, y: at.top - view.top + scroller.scrollTop, w: at.width, h: at.height };
}

/** moves the pinned part that `stage` is in down to a whole px of the page, which
 *  is where the next page has everything: a fraction off, and its letters would
 *  look a little different */
export function onWholePixel(stage: HTMLElement, scroller: HTMLElement) {
  const pinned = stage.parentElement!;
  pinned.style.marginTop = "";
  const top = pinned.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
  pinned.style.marginTop = `${(parseFloat(getComputedStyle(pinned).marginTop) + Math.ceil(top) - top).toFixed(3)}px`;
}

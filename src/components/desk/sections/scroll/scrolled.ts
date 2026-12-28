import { useEffect, type RefObject } from "react";

/** What everything that's drawn from how far the page has scrolled has in
 *  common: what scrolls it, and being told when it has. */

/** how many frames it goes on looking for once the page has stopped scrolling */
const LINGER = 4;

/** whatever scrolls `el`: the desk's section view, or a section's own page */
export function scrollerOf(el: HTMLElement) {
  let at = el.parentElement;
  while (at && !at.hasAttribute("data-hold-scroll") && !/auto|scroll/.test(getComputedStyle(at).overflowY)) at = at.parentElement;
  return at;
}

/** calls `draw` whenever `scroller`'s been scrolled. In the same frame the page
 *  moves in, or it'd trail behind: whatever scrolls it smoothly does it at the
 *  start of one. Returns how to stop it */
export function onScrolled(scroller: HTMLElement, draw: () => void) {
  let raf = 0;
  let still = 0;
  const follow = () => {
    draw();
    raf = ++still < LINGER ? requestAnimationFrame(follow) : 0;
  };
  const onScroll = () => {
    still = 0;
    raf ||= requestAnimationFrame(follow);
  };
  scroller.addEventListener("scroll", onScroll, { passive: true });
  return () => {
    scroller.removeEventListener("scroll", onScroll);
    cancelAnimationFrame(raf);
  };
}

/** what's `last` on the page goes right to its end, over whatever its ancestors
 *  leave empty under it (the desk's section view only settles how much as it
 *  opens) */
export function useLast(ref: RefObject<HTMLElement | null>, last: boolean) {
  useEffect(() => {
    const root = ref.current;
    const scroller = root && scrollerOf(root);
    if (!last || !root || !scroller) return;
    const sink = () => {
      let under = 0;
      for (let at = root.parentElement; at && at !== scroller; at = at.parentElement) under += parseFloat(getComputedStyle(at).paddingBottom);
      root.style.marginBottom = `${-under}px`;
    };
    sink();
    const mo = new MutationObserver(sink);
    const cards = root.closest("[data-cards-revealed]");
    if (cards) mo.observe(cards, { attributes: true, attributeFilter: ["style"] });
    return () => {
      mo.disconnect();
      root.style.marginBottom = "";
    };
  }, [ref, last]);
}

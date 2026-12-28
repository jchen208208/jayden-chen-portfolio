import { clamp, easeInOut, share } from "../../passage/stage";
import { onScrolled, scrollerOf } from "../../scroll/scrolled";

/**
 * The projects start out as a pile of windows, like a screen with too much open
 * on it, and as the page scrolls they're dealt out into their grid: the first
 * rows while it's held still, and the rest as they come up the page. By then the
 * pile's sunk to the bottom of the window, out of the way.
 */

/** how much more it scrolls for it, in windows: that's how long it's held */
const HELD = 0.9;
/** where the grid's held, px down the window */
const AT = 96;
/** when the first's dealt, how long after it the next is, and how long each
 *  takes to get there, in windows */
const [FIRST, NEXT, TAKES] = [0.1, 0.11, 0.36];
/** one that's further down the page has got there by the time it's this far up
 *  the window */
const BY = 0.6;
/** the pile: how far each window's from the one on it, px, how big they are, and
 *  where it is down the window, first and once it's sunk */
const STEP = { x: 25, y: 19 };
const SIZE = 0.9;
const [HIGH, LOW] = [0.56, 1.17];

type Home = { x: number; y: number; w: number; h: number };

/** deals out whatever's in `grid`, which is held by `root`. Returns how to stop */
export function pile(root: HTMLElement, held: HTMLElement, grid: HTMLElement) {
  const scroller = scrollerOf(root);
  if (!scroller) return () => {};
  const cards = [...grid.children] as HTMLElement[];
  let homes: Home[] = [];
  let ends: number[] = [];
  let h = 0;
  let top = 0;
  root.dataset.way = "pile";

  const draw = () => {
    if (!h) return;
    const past = scroller.scrollTop;
    const box = grid.getBoundingClientRect();
    const view = scroller.getBoundingClientRect();
    // the pile sinks as the second row's dealt
    const low = easeInOut(share(past, h * 0.3, h * 0.85));
    const middle = { x: view.width / 2, y: h * (HIGH + (LOW - HIGH) * low) };
    cards.forEach((card, i) => {
      const t = share(past, ends[i] - TAKES * h, ends[i]);
      const { x, y, w, h: tall } = homes[i];
      card.toggleAttribute("data-dealt", t >= 1);
      if (t >= 1) {
        card.style.transform = card.style.zIndex = "";
        return;
      }
      const k = easeInOut(t);
      // the first's on top, furthest down and to the right
      const deep = (cards.length - 1) / 2 - i;
      const from = { x: middle.x + deep * STEP.x, y: middle.y + deep * STEP.y };
      const now = { x: box.left - view.left + x + w / 2, y: box.top - view.top + y + tall / 2 };
      // over in an arc, a little bigger as it goes
      const lift = Math.sin(k * Math.PI) * -46;
      const size = SIZE + (1 - SIZE) * k + Math.sin(k * Math.PI) * 0.05;
      card.style.transform = `translate(${((from.x - now.x) * (1 - k)).toFixed(1)}px, ${((from.y - now.y) * (1 - k) + lift).toFixed(1)}px) scale(${size.toFixed(4)})`;
      card.style.zIndex = String(t > 0 ? 60 - i : 30 - i);
    });
  };

  const measure = () => {
    const tall = scroller.clientHeight;
    if (!tall) return;
    for (const card of cards) card.style.transform = "";
    const box = grid.getBoundingClientRect();
    homes = cards.map((card) => {
      const at = card.getBoundingClientRect();
      return { x: at.left - box.left, y: at.top - box.top, w: at.width, h: at.height };
    });
    h = tall;
    root.style.height = `${Math.round(grid.offsetHeight + HELD * h)}px`;
    held.style.top = `${AT}px`;
    top = root.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
    const freed = Math.max(0, top - AT) + HELD * h;
    ends = homes.map(({ y }, i) => Math.max((FIRST + i * NEXT + TAKES) * h, freed + AT + y - BY * h + (i % 3) * 0.05 * h));
    // (all of them by the page's end, however little's left of it)
    const last = scroller.scrollHeight - tall;
    ends = ends.map((end) => clamp(end, 0, Math.max(1, last - 4)));
    draw();
  };

  measure();
  const stop = onScrolled(scroller, draw);
  const ro = new ResizeObserver(measure);
  ro.observe(scroller);
  ro.observe(grid);
  // (the desk's section view moves it all as it opens)
  const mo = new MutationObserver(measure);
  const view = root.closest("[data-cards-revealed]");
  if (view) mo.observe(view, { attributes: true, attributeFilter: ["style", "data-cards-revealed"] });
  return () => {
    stop();
    ro.disconnect();
    mo.disconnect();
    delete root.dataset.way;
    root.style.height = held.style.top = "";
    for (const card of cards) {
      card.style.transform = card.style.zIndex = "";
      card.removeAttribute("data-dealt");
    }
  };
}

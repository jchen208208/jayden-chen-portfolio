import type { Player } from "../../scroll/Pinned";
import { easeInOut, share } from "../../passage/stage";
import { Easel, PX, easelOn } from "../easel";

/**
 * A box of recipe cards. They come up out of it, and as the page scrolls the one
 * in front falls forward to show the next.
 */

const UP = [0.02, 0.14] as const;
/** how much of the way through one after another falls */
const FALLS = 0.17;
/** when the `n`th of `many` falls */
const fallsAt = (n: number, many: number) => 0.2 + ((n + 1) * 0.72) / many - FALLS / 2;
/** when it's in front and still */
export const shownAt = (n: number, many: number) => (n === many - 1 ? 1 : n ? (fallsAt(n - 1, many) + FALLS + fallsAt(n, many)) / 2 : 0.24);

/** how tall the box's front is, a share of the window */
export const FRONT = 0.24;

export const recipeBox = (parts: { cards: readonly HTMLElement[]; tabs: readonly HTMLElement[] }) => (stage: HTMLElement): Player => {
  const { cards, tabs } = parts;
  const many = cards.length;

  const box = (easel: Easel, back: boolean) => {
    const { w, h } = easel;
    const [l, r] = [Math.round(w * 0.11), Math.round(w * 0.89)];
    const top = Math.round(h * (1 - FRONT));
    if (back) return void easel.box(l + 5, top - 13, r - l - 10, h, "k", "b", "k").rect(l + 7, top - 11, r - l - 14, h, "2");
    easel.rect(l - 2, top, r - l + 4, h, "k").box(l, top, r - l, h, "e", "a", "k").rect(l + 1, top + 1, r - l - 2, 2, "b");
    // its grain, and how it's joined at the corners
    for (let n = 0; n < 5; n++) {
      const y = top + 13 + n * 12;
      for (let x = l + 14; x < r - 14; x++) if ((x * 7 + n * 53) % 97 < 58 + n * 5) easel.set(x, y + (Math.sin(x / 23 + n * 2) > 0.55 ? 1 : 0), "c");
    }
    for (let y = top + 3; y < h; y += 14) easel.box(l + 1, y, 9, 7, "c", "b", "k").box(r - 10, y, 9, 7, "c", "b", "k");
    // the holder its name's in
    const mid = Math.round(w / 2);
    easel.rect(mid - 62, top + 15, 124, 30, "k").box(mid - 60, top + 17, 120, 26, "2", "k", "b");
    easel.rect(mid - 62, top + 15, 124, 1, "a").rect(mid - 62, top + 15, 1, 30, "a").rect(mid + 61, top + 15, 1, 30, "b").rect(mid - 62, top + 44, 124, 1, "b");
    for (const x of [mid - 57, mid + 54]) easel.rect(x, top + 28, 3, 3, "a");
  };
  const behind = easelOn(stage, 0, (at) => box(at, true));
  const infront = easelOn(stage, 5, (at) => box(at, false));

  return {
    size(w, h) {
      behind.size(w, h);
      infront.size(w, h);
      stage.style.setProperty("--front", `${Math.round((h * FRONT) / PX) * PX}px`);
      behind.play(0, 1);
      infront.play(0, 1);
    },
    play(p) {
      const up = 1 - (1 - share(p, ...UP)) ** 3;
      let front = 0;
      cards.forEach((card, n) => {
        const fell = n === many - 1 ? 0 : easeInOut(share(p, fallsAt(n, many), fallsAt(n, many) + FALLS)) ** 1.25;
        if (fell > 0.5) front = n + 1;
        // how many are still in front of it
        const before = cards.slice(0, n).reduce((sum, _, i) => sum + 1 - easeInOut(share(p, fallsAt(i, many), fallsAt(i, many) + FALLS)), 0);
        card.style.transform = `translateY(${((1 - up) * 104 - before * 2.4).toFixed(2)}%) scale(${(1 - before * 0.035).toFixed(4)}) rotateX(${(-fell * 104).toFixed(2)}deg)`;
        card.style.visibility = fell >= 1 ? "hidden" : "";
        card.style.zIndex = String(many - n);
        card.style.setProperty("--dim", String(Math.min(0.75, before * 0.55 + fell * 0.6)));
        card.toggleAttribute("data-seen", before < 0.35 && up > 0.9);
        card.inert = before > 0.5 || fell > 0.3;
      });
      tabs.forEach((tab, n) => {
        tab.setAttribute("aria-current", String(n === front));
        tab.style.transform = `translateY(${((1 - up) * 1.04 * cards[0].offsetHeight).toFixed(0)}px)`;
      });
    },
    remove() {
      behind.remove();
      infront.remove();
    },
  };
};

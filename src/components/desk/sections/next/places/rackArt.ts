import type { Player } from "../../scroll/Pinned";
import { easeInOut, share } from "../../passage/stage";
import { PX, easelOn } from "../easel";

/**
 * A rack of postcards, the sort that stands outside a shop. It's turned by the
 * scroll, a card at a time, and the one in front can be clicked to turn it over.
 */

const [FROM, TO] = [0.16, 0.95];
/** how much of each card's turn it's stopped for */
const STOPPED = 0.42;

export const shownAt = (n: number, many: number) => (n === many - 1 ? 1 : FROM + (n * (TO - FROM)) / (many - 1) + 0.01);

/** which card's in front, part of the way to the next between two */
function facing(p: number, many: number) {
  const along = share(p, FROM, TO) * (many - 1);
  const n = Math.min(many - 2, Math.floor(along));
  return n + easeInOut(share(along - n, STOPPED / 2, 1 - STOPPED / 2));
}

export const rack = (parts: { cards: readonly HTMLElement[]; names: readonly HTMLElement[] }) => (stage: HTMLElement): Player => {
  const { cards, names } = parts;
  const many = cards.length;
  let [w, wide] = [0, 0];

  const pole = easelOn(stage, 2, (at, p) => {
    const mid = Math.round(at.w / 2);
    const turn = facing(p, many);
    // the pole, and the rings the pockets hang from
    at.box(mid - 3, 34, 7, at.h, "b", "a", "k").rect(mid - 1, 36, 1, at.h, "m");
    // (they're just over and just under the cards)
    const high = (wide / PX) * 0.75;
    const [top, foot] = [Math.round(at.h * 0.52 - high * 0.57), Math.round(at.h * 0.52 + high * 0.59)];
    const half = Math.round(Math.min(at.w * 0.36, (wide / PX) * 1.02));
    for (const y of [top, foot]) {
      at.box(mid - half, y, half * 2, 4, "c", "a", "k");
      // a notch in it for each wire, going round with it
      for (let n = 0; n < 40; n++) {
        const a = ((n / 40 - turn / many) * Math.PI * 2) % (Math.PI * 2);
        if (Math.cos(a) > 0) at.rect(Math.round(mid + Math.sin(a) * (half - 2)), y + 1, 1, 2, "m");
      }
    }
    // its foot
    at.box(mid - 9, foot + 4, 19, 6, "b", "a", "k");
  });

  // the sign on top, which doesn't turn
  const sign = easelOn(stage, 40, (at) => {
    const mid = Math.round(at.w / 2);
    at.box(mid - 60, 10, 120, 27, "e", "a", "k").box(mid - 57, 13, 114, 21, "k", "k", "b");
  });

  return {
    size(nw, h) {
      w = nw;
      wide = cards[0].offsetWidth;
      pole.size(w, h);
      sign.size(w, h);
      sign.play(0, 1);
    },
    play(p, come) {
      pole.play(p, come);
      const turn = facing(p, many);
      const out = Math.min(w * 0.33, wide * 0.98);
      cards.forEach((card, n) => {
        const a = ((n - turn) / many) * Math.PI * 2;
        const [front, side] = [Math.cos(a), Math.sin(a)];
        const near = 0.8 + 0.2 * front;
        card.style.transform = `translateX(${(side * out).toFixed(1)}px) scale(${(near * Math.max(0.02, Math.abs(front))).toFixed(4)}, ${near.toFixed(4)})`;
        // (the pole's between the ones at the front and the ones at the back)
        card.style.zIndex = String(front > 0 ? 10 + Math.round(front * 20) : 1);
        card.toggleAttribute("data-back", front <= 0);
        card.style.setProperty("--dim", (front > 0 ? (1 - front) * 0.6 : 0.8).toFixed(3));
        const here = front > 0.94;
        card.toggleAttribute("data-seen", here);
        card.inert = !here;
        if (!here) card.removeAttribute("data-flipped");
        names[n].setAttribute("aria-current", String(here));
      });
    },
    remove() {
      pole.remove();
      sign.remove();
    },
  };
};

import { easeInOut, share } from "../../passage/stage";
import { PX } from "../easel";

/**
 * How the recipes' cards come up out of their box (`Cards.tsx`), and one's put
 * back for another by its tab. The box's front hides whatever of them is lower
 * than the foot of what they're in.
 */

/** a card, art px, and how far its tab sticks up over it */
export const CARD = { w: 198, h: 188 };
export const TAB = 15;
/** how much further up the ones behind stand */
const BEHIND = 3;
/** how long one takes to go down and another to come up, ms */
const SWAP = 560;

export type Up = {
  /** how far they've come up, 0 to 1, and to where: how much of a card's seen */
  up: number;
  seen: number;
};

/** `box`: what they're in, `tall` art px of it. `first`: which is out to begin
 *  with. `changed`: another is */
export function shuffling(box: HTMLElement, tall: number, first: number, changed: (n: number) => void) {
  const cards = [...box.querySelectorAll<HTMLElement>("[data-card]")];
  const tabs = cards.map((card) => card.querySelector<HTMLElement>("[data-tab]")!);
  const faces = cards.map((card) => card.querySelector<HTMLElement>("[data-face]")!);
  let on = first;
  let last: Up = { up: 0, seen: 0 };
  let swapping = 0;

  /** `went` has gone down so far */
  const draw = (went = -1, down = 0) => {
    const { up, seen } = last;
    cards.forEach((card, n) => {
      const rest = tall - seen - TAB - (n === on ? 0 : BEHIND);
      const risen = easeInOut(up) * (n === went ? 1 - down : 1);
      card.style.transform = `translateY(${((tall + (rest - tall) * risen) * PX).toFixed(1)}px)`;
      card.style.visibility = risen > 0 ? "" : "hidden";
    });
  };
  /** which is in front, and which next behind it */
  const order = (front: number, next = -1) =>
    cards.forEach((card, n) => {
      card.style.zIndex = n === front ? "3" : n === next ? "2" : "1";
      card.toggleAttribute("data-out", n === front);
      tabs[n].setAttribute("aria-pressed", String(n === front));
      faces[n].inert = n !== front;
    });
  order(on);

  return {
    get on() {
      return on;
    },
    play(now: Up) {
      last = now;
      if (!swapping) draw();
    },
    turnTo(n: number) {
      if (n === on || swapping) return;
      const went = on;
      const land = () => {
        swapping = 0;
        draw();
      };
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        on = n;
        order(n);
        changed(n);
        return land();
      }
      order(went, n);
      const began = performance.now();
      const step = (now: number) => {
        const t = share(now, began, began + SWAP);
        // down it goes, off the one that's wanted, and comes up again behind it
        if (t >= 0.55 && on !== n) {
          on = n;
          order(n);
          changed(n);
        }
        if (t >= 1) return land();
        draw(went, on === went ? easeInOut(share(t, 0, 0.55)) : 1 - easeInOut(share(t, 0.55, 1)));
        swapping = requestAnimationFrame(step);
      };
      swapping = requestAnimationFrame(step);
    },
    remove() {
      cancelAnimationFrame(swapping);
    },
  };
}

import { PAGE } from "../../awards/layouts/planner";
import { easeInOut, share } from "../../passage/stage";
import type { ScenePlayer } from "../chain/links";
import { PX, easelOn, type Easel } from "../easel";
import { buns, cookies, snip, wrap, type Steps } from "./cooking";
import { goThrough } from "./recipe";

/**
 * How the notebook's next page plays (`NextPage.tsx`): the page turns over, the
 * list's ticked off, the recipe's gone through a step at a time and its photo's
 * taped in. All of it's from how far the page has scrolled, but for turning to
 * another recipe, which is by its tab.
 */

/** the stretch of the way each part of it takes, and each thing on the list */
const TURN = [0.02, 0.18] as const;
const LIST = 0.21;
const ITEM = 0.06;
const COOK = [0.47, 0.86] as const;
const PHOTO = [0.87, 0.92] as const;
/** how long turning to another recipe takes, ms */
const FLIP = 620;

/** where what's being made is, art px: along the foot of the page */
export const FOOD = { w: 215, h: 68 };
/** and the steam off it */
export const STEAM = { x: 8, y: 180, w: 199, h: 16 };

/** how far the cover goes past the pages, px */
export const COVER = 15;
/** and the furthest up the tabs go */
const FURTHEST = 78;

const MADE: Record<string, (easel: Easel, steps: Steps) => void> = {
  "pineapple-buns": (easel, steps) => buns(easel, 8, 56, 199, 3, steps),
  "pb-cookies": (easel, steps) => cookies(easel, 5, 15, 205, 47, 5, steps),
  breakfast: (easel, steps) => wrap(easel, 107, 62, 66, steps),
};

export type Turning = ScenePlayer & { turnTo(recipe: number): void };

/** a page seen as it's turned: `t` 0's flat on the right, 1's flat on the left */
const across = (t: number) => Math.cos(t * Math.PI);

/** turns a page of a notebook over (`Notebook.tsx`), `wide()` px of it: what's on
 *  its back is the part that's called that */
export function turner(stage: HTMLElement, wide: () => number) {
  const back = stage.querySelector<HTMLElement>("[data-part=back]")!;
  const edge = stage.querySelector<HTMLElement>("[data-edge]")!;
  return (leaf: HTMLElement, t: number) => {
    const moving = t > 0 && t < 1;
    const [c, s] = [across(t), Math.sin(t * Math.PI)];
    for (const [side, much] of [
      [leaf, c],
      [back, -c],
    ] as const) {
      side.style.visibility = much > 0 && t < 1 ? "" : "hidden";
      side.style.transform = moving && much > 0 ? `scaleX(${much.toFixed(4)})` : "";
      side.style.willChange = moving ? "transform" : "";
      side.style.setProperty("--shade", moving ? s.toFixed(3) : "0");
    }
    // its edge, and what it casts on whichever page is under it
    edge.style.visibility = moving ? "" : "hidden";
    edge.style.transform = `translateX(${(c * wide()).toFixed(1)}px)`;
    edge.dataset.over = c > 0 ? "right" : "left";
    edge.style.setProperty("--shade", s.toFixed(3));
  };
}

export function turning(stage: HTMLElement, first: number): Turning {
  const week = stage.querySelector<HTMLElement>("[data-part=leaf]")!;
  const book = stage.querySelector<HTMLElement>(".notes")!;
  const recipes = [...stage.querySelectorAll<HTMLElement>("[data-part^=recipe]")];
  const all = (what: string) => [...stage.querySelectorAll<HTMLElement>(`[data-${what}]`)];
  const [items, steps, photos] = [all("item"), all("step"), all("photo")];
  const steam = recipes.map((page) => page.querySelector<HTMLElement>(".notes-steam")!);
  let on = first;
  let wide = 1;
  let over = 0;
  let how: Steps = [0, 0, 0];
  let flipping = 0;

  const foods = all("food").map((el) => {
    const easel = easelOn(el, 1, (at) => {
      MADE[el.dataset.food!]?.(at, how);
      snip(at);
    });
    easel.size(FOOD.w * PX, FOOD.h * PX);
    return { easel, shown: "" };
  });
  const cook = () => {
    const food = foods[on];
    if (!food || food.shown === String(how)) return;
    food.shown = String(how);
    food.easel.play(0, 0);
  };

  /** `leaf`, turned so far over, with the list on its back */
  const turned = turner(stage, () => wide);

  // (the way on from here is through the steam of the one that's open)
  const show = () =>
    recipes.forEach((page, n) => {
      page.style.visibility = n === on ? "" : "hidden";
      steam[n].toggleAttribute("data-steam", n === on);
    });
  show();

  return {
    size(w, h) {
      wide = w / 2 - COVER;
      // the tabs go up to the page's top edge, or not far if that's a long way
      const sheet = recipes[on].querySelector<HTMLElement>(".scene")!.getBoundingClientRect();
      const over = (sheet.top - book.getBoundingClientRect().top - COVER) / (sheet.height / (PAGE.h * PX));
      book.style.setProperty("--over", `${Math.min(over, FURTHEST).toFixed(1)}px`);
      book.toggleAttribute("data-tall", h > w * 1.3);
    },
    play(p) {
      over = easeInOut(share(p, ...TURN));
      if (!flipping) turned(week, over);
      // (its own list, and its cover, once the old page is covered)
      book.toggleAttribute("data-over", over >= 1);
      items.forEach((item) => {
        const n = Number(item.dataset.item);
        const from = LIST + n * ITEM;
        item.style.setProperty("--drawn", share(p, from, from + ITEM * 0.5).toFixed(3));
        const landed = share(p, from + ITEM * 0.3, from + ITEM);
        item.style.setProperty("--up", ((1 - landed) ** 2).toFixed(3));
        item.style.setProperty("--here", Math.min(1, landed * 3).toFixed(3));
      });
      how = goThrough(steps, p, ...COOK);
      cook();
      const landed = share(p, ...PHOTO);
      for (const photo of photos) {
        photo.style.opacity = String(Math.min(1, landed * 2.5));
        photo.style.setProperty("--up", ((1 - landed) ** 2).toFixed(3));
        photo.style.setProperty("--drawn", share(p, PHOTO[1] - 0.005, PHOTO[1] + 0.02).toFixed(3));
        photo.toggleAttribute("data-seen", landed > 0.4);
      }
      for (const one of steam) one.style.setProperty("--drawn", share(p, COOK[1] - 0.02, PHOTO[1]).toFixed(3));
    },
    turnTo(n) {
      if (n === on || flipping) return;
      const [from, to] = [recipes[on], recipes[n]];
      const forward = n > on;
      const leaf = forward ? from : to;
      on = n;
      cook();
      const focused = from.contains(document.activeElement);
      const land = () => {
        flipping = 0;
        for (const page of recipes) page.style.zIndex = page.style.transform = page.style.willChange = "";
        turned(week, over);
        show();
        if (focused) to.querySelector<HTMLElement>(`[data-tab="${n}"]`)?.focus({ preventScroll: true });
      };
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return land();
      from.style.visibility = to.style.visibility = "";
      leaf.style.zIndex = "3";
      const began = performance.now();
      const step = (now: number) => {
        const t = share(now, began, began + FLIP);
        if (t >= 1) return land();
        turned(leaf, easeInOut(forward ? t : 1 - t));
        flipping = requestAnimationFrame(step);
      };
      flipping = requestAnimationFrame(step);
    },
    remove() {
      cancelAnimationFrame(flipping);
      for (const { easel } of foods) easel.remove();
    },
  };
}

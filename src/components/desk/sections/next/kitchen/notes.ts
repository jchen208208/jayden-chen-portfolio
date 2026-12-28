import { KITCHEN, photoOf } from "@/lib/site";
import { PX, type Easel } from "../easel";
import { TRAY, buns, cookiesOn, wrap, tray, type Steps } from "./cooking";

/** What's written in the kitchen, and which pictures go with it (`foodArt.ts`). */

/** what's on the list: each has a picture of its own name */
export const LIST = KITCHEN.list.items;

/** what's stuck in beside each recipe, by its photo */
const BESIDE: Record<string, string> = { "pb-cookies": "spoon", "pineapple-buns": "milk", breakfast: "pepper" };

export const RECIPES = KITCHEN.recipes.map(({ photo, needs, steps }) => ({ ...photoOf(photo), needs, steps, food: BESIDE[photo] }));

/** the one that's open to begin with */
export const FIRST = Math.max(
  0,
  RECIPES.findIndex(({ slug }) => slug === "pineapple-buns"),
);

/** how tall each of them is once it's made, art px: a bun's as big as there's room
 *  for */
const TALL: Record<string, number> = { "pb-cookies": 10, breakfast: 41 };

/** sets the steam over whichever's out, `n`, from where it is over buns that are
 *  `tall`: there's one drawing of it for each */
export function steamOver(steam: HTMLElement, n: number, tall: number) {
  steam.style.transform = `translateY(${(tall - (TALL[RECIPES[n].slug] ?? tall)) * PX}px)`;
  [...steam.children].forEach((one, k) => ((one as SVGElement).style.visibility = k === n ? "" : "hidden"));
}

/** what each makes, on a tray that stands on `foot`, `w` wide: `many` buns, or
 *  what goes in instead of them */
export const TRAYFUL = RECIPES.map(({ slug }) => (easel: Easel, x: number, foot: number, w: number, steps: Steps, many = 2) => {
  if (slug === "pb-cookies") return cookiesOn(easel, x, foot - TRAY, w, many + 2, steps);
  if (slug !== "breakfast") return buns(easel, x, foot - TRAY, w, many, steps);
  wrap(easel, x + w / 2, foot - TRAY, Math.min(w * 0.42, 58), steps);
  tray(easel, x, foot - TRAY, w);
});

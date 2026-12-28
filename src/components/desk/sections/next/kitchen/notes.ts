import { KITCHEN, photoOf } from "@/lib/site";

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

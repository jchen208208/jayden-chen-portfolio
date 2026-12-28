import type { Easel } from "../easel";
import { TOP, worktop } from "./boxArt";

/**
 * The kitchen, seen straight on (`KitchenCounter.tsx`): a worktop along all of it,
 * the cupboards it stands on, and one on the wall. It's all as dark as it can be,
 * for what's on it to be seen. No React in here, so Node can draw it out.
 */

/** a cupboard's door, with a panel let into it and a handle at `at` */
function cupboard(easel: Easel, x: number, y: number, w: number, h: number, handle: readonly [x: number, y: number]) {
  easel.box(x, y, w, h, "3", "d", "0").rect(x + 1, y + 1, w - 2, 1, "4");
  easel.box(x + 9, y + 9, w - 18, h - 18, "2", "0", "4").box(x + 11, y + 11, w - 22, h - 22, "k", "4", "0");
  const [hx, hy] = [x + handle[0], y + handle[1]];
  easel.rect(hx, hy + 1, 4, 18, "0").rect(hx, hy, 3, 18, "m").rect(hx, hy, 1, 18, "a").rect(hx, hy + 17, 3, 1, "b");
}

/** a drawer */
function drawer(easel: Easel, x: number, y: number, w: number, h: number) {
  easel.box(x, y, w, h, "3", "d", "0").rect(x + 1, y + 1, w - 2, 1, "4");
  const at = x + Math.round(w / 2) - 14;
  easel.rect(at, y + Math.round(h / 2) - 1, 29, 4, "0").rect(at, y + Math.round(h / 2) - 1, 28, 3, "m").rect(at, y + Math.round(h / 2) - 1, 28, 1, "a");
}

/** how high it all is under the worktop, and the plinth it stands on */
export const UNDER = 118;
const PLINTH = 7;
/** a cupboard under it, side to side */
const UNIT = 120;
const DRAWER = 25;

/** `top`: where the worktop is, down the easel. `door`: the cupboard on the wall
 *  that the list goes on, from the easel's top. `gap`: where there's an oven
 *  instead of cupboards */
export function room(easel: Easel, top: number, door: { x: number; w: number; foot: number }, gap: { x: number; w: number }) {
  const { w } = easel;
  const [from, foot] = [top + TOP, top + UNDER];
  easel.rect(0, from, w, UNDER - TOP - PLINTH, "1").rect(0, foot - PLINTH, w, PLINTH, "0").rect(0, foot - PLINTH, w, 1, "4").rect(0, foot - 1, w, 1, "3");
  // one after another, from the oven both ways
  const units = [];
  for (let x = gap.x - UNIT; x > -UNIT; x -= UNIT) units.push(x);
  for (let x = gap.x + gap.w; x < w; x += UNIT) units.push(x);
  units.forEach((x, n) => {
    drawer(easel, x + 1, from + 1, UNIT - 2, DRAWER);
    cupboard(easel, x + 1, from + DRAWER + 3, UNIT - 2, foot - PLINTH - from - DRAWER - 4, [n % 2 ? 3 : UNIT - 8, 8]);
  });
  worktop(easel, top);
  // (what the worktop casts under it)
  easel.rect(0, from, w, 1, "0");
  easel.box(door.x - 3, 0, door.w + 6, door.foot + 3, "1", "d", "0");
  cupboard(easel, door.x, 3, door.w, door.foot - 3, [door.w - 6, door.foot - 36]);
}

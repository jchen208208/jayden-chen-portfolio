import { easeInOut, share } from "../../passage/stage";
import type { ScenePlayer } from "../chain/links";
import { PX, easelOn } from "../easel";
import { recipeBox } from "./boxArt";
import { COUNTERTOP, DOORWAY, countertop, type OvenLook } from "./cookerArt";
import type { Steps } from "./cooking";
import { TRAYFUL, steamOver } from "./notes";
import { goThrough } from "./recipe";
import { CARD, shuffling } from "./shuffling";
import { tearing } from "./tearing";

/**
 * How the recipe and the oven work together (`BakeAlong.tsx`). All of it's from
 * how far the page has scrolled, but for another card being taken out, which is by
 * its tab.
 */

/** all of it, art px, which is made as big as the window has room for */
export const STAGE = { w: 480, h: 300 };
const [TOP, BOX] = [261, 46];
const RIM = TOP - BOX;
const OVEN = { x: 233, y: TOP - COUNTERTOP.h, ...COUNTERTOP };
/** where everything is in it: `cards` is what the cards come up in, down to the
 *  box's rim */
export const AT = {
  top: TOP,
  list: { x: 33, y: 10, w: 164, h: RIM - 22 },
  cards: { x: 17, y: 4, w: CARD.w, h: RIM - 4 },
  box: { x: 12, y: RIM, w: 208, h: BOX },
  oven: OVEN,
  steam: { x: OVEN.x + DOORWAY.x + 10, y: OVEN.y + 55, w: 150, h: 16 },
};
/** how much of a card's seen while it's gone through, and then with its photo */
const SEEN = [104, CARD.h] as const;

/** the stretch of the way each part of it takes */
const TURN = [0.02, 0.12] as const;
const TEAR = [0.125, 0.175] as const;
const GO = [0.175, 0.3] as const;
const TICKS = [0.31, 0.42] as const;
const FILED = [0.43, 0.49] as const;
const UP = [0.475, 0.54] as const;
const COOK = [0.55, 0.82] as const;
const DONE = [0.82, 0.86] as const;
const RAISED = [0.83, 0.885] as const;
const PHOTO = [0.88, 0.92] as const;

/** what the timer's set to, seconds */
const BAKES = 25 * 60;

export type Baking = ScenePlayer & { turnTo(recipe: number): void };

export function bakingAlong(stage: HTMLElement, first: number): Baking {
  const find = (what: string) => stage.querySelector<HTMLElement>(`[data-${what}]`)!;
  const all = (what: string) => [...stage.querySelectorAll<HTMLElement>(`[data-${what}]`)];
  const [room, set, listAt, steam] = ["room", "set", "list", "steam"].map(find);
  const [items, steps, photos] = [all("item"), all("step"), all("photo")];
  const torn = tearing(stage);
  let how: Steps = [0, 0, 0];
  let look: OvenLook = { open: 0, lit: 0, dial: 0, left: null };
  let shown = "";
  let [rim, fall] = [0, 0];

  const box = easelOn(find("box"), 0, (easel) => recipeBox(easel, 0, 0, AT.box.w, AT.box.h));
  const oven = easelOn(find("oven"), 0, (easel) => countertop(easel, 0, 0, look, (on, x, foot, w) => TRAYFUL[cards.on](on, x, foot, w, how)));
  const bake = () => {
    const now = JSON.stringify([look, how, cards.on]);
    if (now === shown) return;
    shown = now;
    oven.play(0, 0);
    steamOver(steam, cards.on, 43);
  };
  const cards = shuffling(find("cards"), AT.cards.h, first, bake);
  box.size(AT.box.w * PX, AT.box.h * PX);
  box.play(0, 0);
  oven.size(OVEN.w * PX, OVEN.h * PX);

  return {
    size(w, h) {
      const zoom = Math.min(1.3, w / (STAGE.w * PX), h / (STAGE.h * PX));
      set.style.zoom = zoom.toFixed(4);
      set.style.left = `${((w / zoom - STAGE.w * PX) / 2).toFixed(1)}px`;
      set.style.top = `${((h / zoom - STAGE.h * PX) / 2).toFixed(1)}px`;
      const [home, to] = [stage.getBoundingClientRect(), listAt.getBoundingClientRect()];
      torn.size(w, h, { x: to.left - home.left, y: to.top - home.top, w: to.width, h: to.height });
      rim = find("box").getBoundingClientRect().top - home.top;
      fall = rim - (to.top - home.top);
    },
    play(p) {
      const filed = share(p, ...FILED);
      const turn = share(p, ...TURN);
      room.style.visibility = turn >= 1 ? "" : "hidden";
      torn.play({ turn, tear: share(p, ...TEAR), go: share(p, ...GO), by: [0, filed ** 1.6 * fall], behind: filed > 0 ? rim : undefined });
      const each = (TICKS[1] - TICKS[0]) / items.length;
      items.forEach((item) => item.style.setProperty("--drawn", share(p, TICKS[0] + each * Number(item.dataset.item), TICKS[0] + each * (Number(item.dataset.item) + 0.6)).toFixed(3)));

      cards.play({ up: share(p, ...UP), seen: SEEN[0] + (SEEN[1] - SEEN[0]) * easeInOut(share(p, ...RAISED)) });
      const through = goThrough(steps, p, ...COOK);
      const third = (COOK[1] - COOK[0]) / 3;
      const last = (n: number) => COOK[0] + third * (2 + n);
      // it's opened for what's to go in, shut for that to bake, and opened again
      const bakes = share(p, last(0.36), last(1));
      how = [through[0], through[1], share(bakes, 0.04, 0.96)];
      const open = share(p, COOK[0] - 0.012, COOK[0] + third * 0.2) - share(p, last(0), last(0.24)) + share(p, ...DONE);
      look = {
        open: easeInOut(open),
        lit: share(p, COOK[0] - 0.02, COOK[0] + 0.01),
        dial: easeInOut(share(p, last(0.14), last(0.36))) * 0.7,
        left: p < last(0.18) ? null : Math.round((1 - bakes) * (BAKES / 5)) * 5,
      };
      bake();
      const landed = share(p, ...PHOTO);
      for (const photo of photos) {
        photo.style.opacity = String(Math.min(1, landed * 2.5));
        photo.style.setProperty("--up", ((1 - landed) ** 2).toFixed(3));
        photo.style.setProperty("--drawn", share(p, PHOTO[1] - 0.005, PHOTO[1] + 0.02).toFixed(3));
        photo.toggleAttribute("data-seen", landed > 0.4);
      }
      steam.style.setProperty("--drawn", share(p, DONE[1] - 0.01, DONE[1] + 0.05).toFixed(3));
    },
    turnTo: cards.turnTo,
    remove() {
      cards.remove();
      box.remove();
      oven.remove();
    },
  };
}

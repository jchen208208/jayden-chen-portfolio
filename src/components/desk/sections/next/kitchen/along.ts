import { easeInOut, share } from "../../passage/stage";
import type { ScenePlayer } from "../chain/links";
import { PX, easelOn } from "../easel";
import { recipeBox } from "./boxArt";
import { BUILT_IN, UNDER_DOOR, UNDER_TRAY, builtIn, type OvenLook } from "./cookerArt";
import type { Steps } from "./cooking";
import { FOODS } from "./foodArt";
import { LIST, TRAYFUL, steamOver } from "./notes";
import { goThrough } from "./recipe";
import { room } from "./roomArt";
import { CARD, shuffling } from "./shuffling";
import { tearing } from "./tearing";

/**
 * How the kitchen's gone along (`KitchenCounter.tsx`). All of it's from how far
 * the page has scrolled, but for another card being taken out, which is by its tab.
 */

/** what of it's seen at once, art px, which is made as big as the window has room
 *  for */
export const STAGE = { w: 480, h: 300 };
/** how far along the second half of it is: far enough for neither to be seen from
 *  the other, unless the window's very wide */
const FURTHER = 560;
const [TOP, BOX] = [174, 34];
const RIM = TOP - BOX;
const OVEN = { x: FURTHER + 242, y: TOP + 11, ...BUILT_IN };
/** (it goes on past both ends of what's seen, for a wider window) */
const KITCHEN = { x: -240, y: -16, w: 1560, h: STAGE.h + 16 };
const DOOR = { x: 34, w: 144, foot: 136 };
// (each dot of it falls where it did in the oven)
const TRAY = { w: UNDER_TRAY.w, h: 61 };
/** where everything is, along it */
export const AT = {
  top: TOP,
  kitchen: KITCHEN,
  list: { x: DOOR.x + 14, y: 10, w: DOOR.w - 28, h: DOOR.foot - 18 },
  cards: { x: FURTHER + 17, y: 2, w: CARD.w, h: RIM - 2 },
  box: { x: FURTHER + 12, y: RIM, w: 208, h: BOX },
  oven: OVEN,
  tray: { x: OVEN.x + UNDER_TRAY.x, y: TOP - TRAY.h, ...TRAY },
  photo: { x: OVEN.x + (OVEN.w - 108) / 2, y: 16, w: 108, h: 81 },
  steam: { x: OVEN.x + UNDER_TRAY.x, y: TOP - 60, w: TRAY.w, h: 16 },
};
/** how much of a card's seen */
const SEEN = 104;
/** what's bought, along the worktop: where each starts */
export const GOODS = (() => {
  const wide = LIST.map((item) => FOODS[item]?.w ?? 0);
  const [from, to] = [DOOR.x + DOOR.w + 22, STAGE.w - 14];
  const gap = (to - from - wide.reduce((sum, w) => sum + w, 0)) / (LIST.length - 1);
  return wide.map((_, n) => Math.round(from + wide.slice(0, n).reduce((sum, w) => sum + w + gap, 0)));
})();

/** the stretch of the way each part of it takes */
const TURN = [0.02, 0.11] as const;
const TEAR = [0.115, 0.155] as const;
const GO = [0.155, 0.265] as const;
const TICKS = [0.275, 0.43] as const;
const ON = [0.432, 0.53] as const;
const UP = [0.485, 0.55] as const;
const COOK = [0.56, 0.8] as const;
const OPENED = [0.8, 0.83] as const;
const OUT = [0.828, 0.88] as const;
const PHOTO = [0.88, 0.92] as const;

/** what the timer's set to, seconds */
const BAKES = 25 * 60;

/** how far under where it ends up what's been made is while it's in the oven */
const DOWN = OVEN.y + UNDER_DOOR.y + UNDER_DOOR.foot - TOP;

export type Along = ScenePlayer & { turnTo(recipe: number): void };

export function goingAlong(stage: HTMLElement, first: number): Along {
  const find = (what: string) => stage.querySelector<HTMLElement>(`[data-${what}]`)!;
  const all = (what: string) => [...stage.querySelectorAll<HTMLElement>(`[data-${what}]`)];
  const [roomEl, set, world, listAt, steam, trayEl] = ["room", "set", "world", "list", "steam", "tray"].map(find);
  const [items, steps, photos] = [all("item"), all("step"), all("photo")];
  const goods = [...stage.querySelectorAll<SVGElement>(".kitchen-good")];
  const torn = tearing(stage);
  let how: Steps = [0, 0, 0];
  let look: OvenLook = { open: 0, lit: 0, dial: 0, left: null };
  let out = 0;
  let shown = "";
  let zoom = 1;

  const kitchen = easelOn(find("kitchen"), 0, (easel) => room(easel, TOP - KITCHEN.y, { x: DOOR.x - KITCHEN.x, w: DOOR.w, foot: DOOR.foot - KITCHEN.y }, { x: OVEN.x - KITCHEN.x, w: OVEN.w }));
  const box = easelOn(find("box"), 0, (easel) => recipeBox(easel, 0, 0, AT.box.w, AT.box.h));
  const oven = easelOn(find("oven"), 0, (easel) =>
    builtIn(easel, 0, 0, look, (on, x, foot, w) => {
      if (out <= 0) TRAYFUL[cards.on](on, x, foot, w, how, 3);
    }),
  );
  const tray = easelOn(trayEl, 1, (easel) => TRAYFUL[cards.on](easel, 0, TRAY.h, TRAY.w, how, 3));
  const bake = () => {
    const now = JSON.stringify([look, how, cards.on, out > 0]);
    if (now === shown) return;
    shown = now;
    oven.play(0, 0);
    if (out > 0) tray.play(0, 0);
    trayEl.style.visibility = out > 0 ? "" : "hidden";
    steamOver(steam, cards.on, 34);
    photos.forEach((photo, n) => (photo.style.visibility = n === cards.on ? "" : "hidden"));
  };
  const cards = shuffling(find("cards"), AT.cards.h, first, bake);
  for (const [easel, { w, h }] of [[kitchen, AT.kitchen], [box, AT.box], [oven, AT.oven], [tray, AT.tray]] as const) easel.size(w * PX, h * PX);
  kitchen.play(0, 0);
  box.play(0, 0);

  return {
    size(w, h) {
      zoom = Math.min(1.3, w / (STAGE.w * PX), h / (STAGE.h * PX));
      set.style.zoom = zoom.toFixed(4);
      set.style.left = `${((w / zoom - STAGE.w * PX) / 2).toFixed(1)}px`;
      set.style.top = `${((h / zoom - STAGE.h * PX) / 2).toFixed(1)}px`;
      world.style.transform = "";
      const [home, to] = [stage.getBoundingClientRect(), listAt.getBoundingClientRect()];
      torn.size(w, h, { x: to.left - home.left, y: to.top - home.top, w: to.width, h: to.height });
    },
    play(p) {
      const turn = share(p, ...TURN);
      roomEl.style.visibility = turn >= 1 ? "" : "hidden";
      const along = Math.round(easeInOut(share(p, ...ON)) * FURTHER) * PX;
      world.style.transform = `translateX(${-along}px)`;
      world.style.willChange = p > ON[0] - 0.02 && p < ON[1] ? "transform" : "";
      torn.play({ turn, tear: share(p, ...TEAR), go: share(p, ...GO), by: [-along * zoom, 0], stuck: share(p, GO[1] - 0.012, GO[1] + 0.005) });

      const each = (TICKS[1] - TICKS[0]) / items.length;
      items.forEach((item) => {
        const n = Number(item.dataset.item);
        const from = TICKS[0] + each * n;
        item.style.setProperty("--drawn", share(p, from, from + each * 0.45).toFixed(3));
        const landed = share(p, from + each * 0.25, from + each * 0.95);
        goods[n]?.style.setProperty("--up", ((1 - landed) ** 2).toFixed(3));
        goods[n]?.style.setProperty("--here", Math.min(1, landed * 3).toFixed(3));
      });

      cards.play({ up: share(p, ...UP), seen: SEEN });
      const through = goThrough(steps, p, ...COOK);
      const third = (COOK[1] - COOK[0]) / 3;
      const last = (n: number) => COOK[0] + third * (2 + n);
      // it's opened for what's to go in, shut for that to bake, opened again for it
      // to come out, and then it's done with
      const bakes = share(p, last(0.36), last(1));
      how = [through[0], through[1], share(bakes, 0.04, 0.96)];
      out = share(p, ...OUT);
      const open = share(p, COOK[0] - 0.012, COOK[0] + third * 0.2) - share(p, last(0), last(0.24)) + share(p, ...OPENED) - share(p, ...PHOTO);
      look = {
        open: easeInOut(open),
        lit: share(p, COOK[0] - 0.02, COOK[0] + 0.01) - share(p, OUT[1], PHOTO[1]),
        dial: easeInOut(share(p, last(0.14), last(0.36)) - share(p, OUT[1], PHOTO[1])) * 0.7,
        left: p < last(0.18) || p > OUT[1] ? null : Math.round((1 - bakes) * (BAKES / 5)) * 5,
      };
      bake();
      trayEl.style.transform = `translateY(${Math.round((1 - easeInOut(out)) * DOWN) * PX}px)`;
      const landed = share(p, ...PHOTO);
      for (const photo of photos) {
        photo.style.opacity = String(Math.min(1, landed * 2.5));
        photo.style.setProperty("--up", ((1 - landed) ** 2).toFixed(3));
        photo.style.setProperty("--drawn", share(p, PHOTO[1] - 0.005, PHOTO[1] + 0.02).toFixed(3));
        photo.toggleAttribute("data-seen", landed > 0.4);
      }
      steam.style.setProperty("--drawn", share(p, OUT[1], PHOTO[1]).toFixed(3));
    },
    turnTo: cards.turnTo,
    remove() {
      cards.remove();
      for (const easel of [kitchen, box, oven, tray]) easel.remove();
    },
  };
}

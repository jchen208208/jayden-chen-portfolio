import lidPicture from "@/assets/skills/laptop/lid.webp";
import plan from "@/assets/skills/laptop/spots.json";
import { easeInOut, share } from "../../passage/stage";
import { along, arriving, leftToRight, pastBy, underTitle, type SkillsWay, type Spot } from "./show";

/**
 * The laptop lid: they're all on a shut MacBook that's covered in stickers, on
 * top of the ones that are there for fun. One after another's peeled off and goes
 * to its place, a group at a time, while the laptop's slid away to the right from
 * under the rest. `scripts/skills_laptop.py` makes its picture, and says where on
 * it each of them is.
 */

/** the lid's height, and most of the width it can have, as shares of the window's */
const [TALL, WIDE] = [0.7, 0.66];
/** when each thing happens, ms */
const UP = 800;
const [FIRST, EVERY, BETWEEN] = [1450, 108, 90];
const [PEEL, TOSS] = [360, 620];
/** after the first's got hold of: when it starts to slide, and how long for */
const [SLIDE, SLIDES] = [820, 2500];

export const lid: SkillsWay = async (stage) => {
  const { stickers, names, scale, w, h } = stage;
  const tall = Math.min(h * TALL, (w * WIDE * plan.h) / plan.w);
  /** px on the page to one of the picture's */
  const k = tall / plan.h;
  const wide = plan.w * k;
  const [cx, cy] = [w / 2, h * 0.553];

  const el = new Image();
  el.src = lidPicture.src;
  el.alt = "";
  el.className = "skills-lid";
  const room = plan.room * k;
  el.style.cssText = `left:${cx - wide / 2 - room}px;top:${cy - tall / 2 - room}px;width:${wide + room * 2}px;height:${tall + room * 2}px`;
  await el.decode();

  const away = w - (cx - wide / 2) + room;
  const slid = (t: number) => ({
    x: away * easeInOut(share(t, FIRST + SLIDE, FIRST + SLIDE + SLIDES)),
    y: (1 - arriving(share(t, 0, UP))) * (h - cy + tall / 2 + room),
  });
  const leftEdge = (t: number) => cx - wide / 2 + slid(t).x;

  const order = leftToRight(stage).flatMap((group) => stickers.map((_, i) => i).filter((i) => stickers[i].group === group).sort((a, b) => stickers[a].x - stickers[b].x));
  const groups = leftToRight(stage);
  const trips = stickers.map((home, i) => {
    const go = FIRST + order.indexOf(i) * EVERY + groups.indexOf(home.group) * BETWEEN;
    const off = go + PEEL;
    // it isn't put down till the laptop's out from under there
    const clear = pastBy(leftEdge, home.x + stage.cuts[i].right + 8, 0, FIRST + SLIDE + SLIDES);
    const spot = plan.spots[i % plan.spots.length];
    // it's peeled from the far side of where it's going
    const corner = (cx + spot.x * wide > home.x ? 42 : 138) - spot.turn;
    return { go, off, land: Math.max(off + TOSS, clear), corner, high: underTitle(stage, home.y, cy + spot.y * tall) };
  });
  const lasts = Math.max(...trips.map((trip) => trip.land), FIRST + SLIDE + SLIDES) + 40;

  return {
    opens: UP,
    lasts,
    named: names.map(({ x, w: long }, g) =>
      Math.max(Math.min(...trips.filter((_, i) => stickers[i].group === g).map((trip) => trip.land)) - 120, pastBy(leftEdge, x + long / 2 + 6, 0, FIRST + SLIDE + SLIDES)),
    ),
    at: (t) =>
      stickers.map((home, i) => {
        const spot = plan.spots[i % plan.spots.length];
        const from = (at: number): Spot => {
          const { x, y } = slid(at);
          return { x: cx + spot.x * wide + x, y: cy + spot.y * tall + y, turn: spot.turn, size: (spot.size * plan.life * k) / scale, over: 0, lift: 1.2 };
        };
        return along(trips[i], from, home, t);
      }),
    thing: { el, at: slid },
  };
};

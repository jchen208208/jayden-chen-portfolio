import lidPicture from "@/assets/skills/laptop/lid.webp";
import drawings from "@/assets/skills/laptop/pixels.png";
import plan from "@/assets/skills/laptop/spots.json";
import withLogos from "@/assets/skills/laptop/with-logos.webp";
import withPixels from "@/assets/skills/laptop/with-pixels.webp";
import { easeInOut, share } from "../../passage/stage";
import { cutOf } from "./cuts";
import { along, arriving, leftToRight, pastBy, underTitle, type SkillsWay, type Spot, type Stage, type There } from "./show";

/**
 * The laptop lid: they're all on a shut MacBook that's covered in stickers, in
 * among the ones that are there for fun. One after another's peeled off and goes
 * to its place, a group at a time, while the laptop's slid away to the right from
 * under the rest. `scripts/skills_laptop.py` makes its pictures, and says where on
 * it each of them is.
 *
 * Till it's peeled, one's just part of a picture: in the same light as all the
 * others, with some of them lying over its edges. It only stands out once it's
 * coming off, and in the air it turns from how it looked there to how it does on
 * the page.
 */

/** the lid's height, and most of the width it can have, as shares of the window's */
const [TALL, WIDE] = [0.7, 0.66];
/** when each thing happens, ms */
const UP = 800;
const [FIRST, EVERY, BETWEEN] = [1450, 108, 90];
const [PEEL, TOSS] = [360, 620];
/** after the first's got hold of: when it starts to slide, and how long for */
const [SLIDE, SLIDES] = [820, 2500];
const GONE = FIRST + SLIDE + SLIDES;
/** it's out from under the others in the last of its peeling, ms, and what it
 *  looks like changes over this much of the way */
const OUT = 150;
const CHANGES = [0.06, 0.4] as const;
/** round one on the picture of them, for its shadow, px of that */
const SHADOW = 20;
/** how big a gap in one's closed up when it's cut out, in the page's own units
 *  (as `skills_laptop.py` has it) */
const CLOSE = 12.6;

const pictureOf = async (src: string) => {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
};

/** each as it is on the lid, that being drawn `k` px to one of its own */
async function onTheLid({ els, scale, look }: Stage, k: number): Promise<There[]> {
  const fine = Math.min(2, Math.max(1, window.devicePixelRatio));
  const [among, pixels] = await Promise.all([pictureOf((look === "pixels" ? withPixels : withLogos).src), pictureOf(drawings.src)]);
  /** the picture's pixels to one of the lid's, and the canvas's */
  const saved = among.naturalWidth / (plan.w + plan.room * 2);
  const to = k * fine;
  const all: There[] = [];
  for (const [i, el] of els.entries()) {
    const spot = plan.spots[i % plan.spots.length];
    // px on the page to one of the lid's
    const px = scale / (spot.size * plan.life);
    const [x, w, h] = spot.drawn;
    const drawing = { from: pixels, x, w, h, dot: plan.dot * px, middle: [spot.middle[0] * scale, spot.middle[1] * scale] as const };
    const cut = await cutOf(el, { close: CLOSE * scale, soft: plan.edge * px, slope: 14, less: 0.6 }, look === "pixels" ? drawing : undefined);
    // cut from the picture along a box round it, turned as it is
    const turn = (spot.turn * Math.PI) / 180;
    const [cos, sin] = [Math.abs(Math.cos(turn)), Math.abs(Math.sin(turn))];
    const [bw, bh] = [(cut.left + cut.right) / px + SHADOW * 2, (cut.top + cut.bottom) / px + SHADOW * 2];
    const [aside, down] = [(cut.right - cut.left) / 2 / px, (cut.bottom - cut.top) / 2 / px];
    const r = Math.hypot(aside, down);
    const [hw, hh] = [(bw * cos + bh * sin) / 2 + r, (bw * sin + bh * cos) / 2 + r];
    const patch = document.createElement("canvas");
    patch.width = Math.ceil(hw * 2 * to);
    patch.height = Math.ceil(hh * 2 * to);
    const ctx = patch.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.setTransform(Math.cos(turn) * to, Math.sin(turn) * to, -Math.sin(turn) * to, Math.cos(turn) * to, hw * to, hh * to);
    ctx.beginPath();
    ctx.rect(aside - bw / 2, down - bh / 2, bw, bh);
    ctx.clip();
    ctx.setTransform(to, 0, 0, to, 0, 0);
    const [sx, sy] = [(spot.x + 0.5) * plan.w + plan.room - hw, (spot.y + 0.5) * plan.h + plan.room - hh];
    ctx.drawImage(among, -sx, -sy, among.naturalWidth / saved, among.naturalHeight / saved);
    all.push({ patch, x: hw * to, y: hh * to, cut });
    await new Promise((then) => setTimeout(then));
  }
  return all;
}

export const lid: SkillsWay = async (stage) => {
  const { stickers, names, scale, w, h } = stage;
  const tall = Math.min(h * TALL, (w * WIDE * plan.h) / plan.w);
  /** px on the page to one of the picture's */
  const k = tall / plan.h;
  const wide = plan.w * k;
  const [cx, cy] = [w / 2, h * 0.553];

  const [el, there] = await Promise.all([pictureOf(lidPicture.src), onTheLid(stage, k)]);
  el.alt = "";
  el.className = "skills-lid";
  const room = plan.room * k;
  el.style.cssText = `left:${cx - wide / 2 - room}px;top:${cy - tall / 2 - room}px;width:${wide + room * 2}px;height:${tall + room * 2}px`;

  const away = w - (cx - wide / 2) + room;
  const slid = (t: number) => ({
    x: away * easeInOut(share(t, FIRST + SLIDE, GONE)),
    y: (1 - arriving(share(t, 0, UP))) * (h - cy + tall / 2 + room),
  });
  const leftEdge = (t: number) => cx - wide / 2 + slid(t).x;

  const groups = leftToRight(stage);
  const spotOf = (i: number) => plan.spots[i % plan.spots.length];
  // a group at a time, from its left to its right; of the last, whichever the
  // laptop would take out of the window soonest
  const order = groups.flatMap((group, g) =>
    stickers
      .map((_, i) => i)
      .filter((i) => stickers[i].group === group)
      .sort((a, b) => (g < 2 ? stickers[a].x - stickers[b].x : spotOf(b).x - spotOf(a).x)),
  );
  const trips = stickers.map((home, i) => {
    const go = FIRST + order.indexOf(i) * EVERY + groups.indexOf(home.group) * BETWEEN;
    const off = go + PEEL;
    // it isn't put down till the laptop's out from under there
    const clear = pastBy(leftEdge, home.x + stage.cuts[i].right + 8, 0, GONE);
    const spot = spotOf(i);
    // it's peeled from a side that nothing's lying on
    return { go, off, land: Math.max(off + TOSS, clear), corner: spot.peel - spot.turn, high: underTitle(stage, home.y, cy + spot.y * tall) };
  });
  const lasts = Math.max(...trips.map((trip) => trip.land), GONE) + 40;

  return {
    opens: UP,
    lasts,
    named: names.map(({ x, w: long }, g) =>
      Math.max(Math.min(...trips.filter((_, i) => stickers[i].group === g).map((trip) => trip.land)) - 120, pastBy(leftEdge, x + long / 2 + 6, 0, GONE)),
    ),
    at: (t) =>
      stickers.map((home, i) => {
        const spot = spotOf(i);
        const from = (at: number): Spot => {
          const { x, y } = slid(at);
          return { x: cx + spot.x * wide + x, y: cy + spot.y * tall + y, turn: spot.turn, size: (spot.size * plan.life * k) / scale, over: 0, lift: 1 };
        };
        const { off, land } = trips[i];
        const now = along(trips[i], from, home, t);
        return now && { ...now, flat: 1 - share(t, off - OUT, off), before: 1 - share(share(t, off, land), ...CHANGES) };
      }),
    there,
    thing: { el, at: slid },
  };
};

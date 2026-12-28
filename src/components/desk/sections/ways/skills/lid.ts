import { mulberry32 } from "@/lib/svg";
import { easeInOut, share } from "../../passage/stage";
import { easelFor } from "./art";
import { outsideFirst, still, tossed, type SkillsWay, type Spot } from "./show";

/**
 * The laptop lid: they're crowded onto a shut laptop, over each other, the way
 * they end up on a real one. It's knocked three times, and each time one group
 * comes off all at once and flies out to where it goes.
 */

const SMALL = 0.96;
/** the lid, px in a big window */
const LID = { w: 660, h: 430 };
/** when each thing happens, ms */
const UP = 720;
const [KNOCK, EVERY, TOSS, NEXT] = [1250, 760, 640, 26];

export const lid: SkillsWay = async (stage) => {
  const { stickers, w, h, px } = stage;
  const scale = Math.min(stage.scale, (h * 0.68) / LID.h);
  const [wide, tall] = [LID.w * scale, LID.h * scale];
  const [cx, cy] = [w / 2, h / 2 - 14];
  const rnd = mulberry32(5);
  const size = SMALL * (scale / stage.scale);

  // thrown on, and pushed apart till there's only a bit of each under another
  const half = stickers.map((s) => ({ x: (s.w * size) / 2, y: (s.h * size) / 2 }));
  const spots = stickers.map((_, i) => ({ x: (((i * 7) % 19) / 18 - 0.5) * wide * 0.8, y: (rnd() - 0.5) * tall * 0.7, turn: (rnd() - 0.5) * 44 }));
  for (let n = 0; n < 240; n++) {
    spots.forEach((a, i) =>
      spots.forEach((b, j) => {
        if (j <= i) return;
        const [dx, dy] = [b.x - a.x || 0.1, b.y - a.y || 0.1];
        const [ox, oy] = [(half[i].x + half[j].x) * 0.8 - Math.abs(dx), (half[i].y + half[j].y) * 0.8 - Math.abs(dy)];
        if (ox <= 0 || oy <= 0) return;
        if (ox < oy) [a.x, b.x] = [a.x - Math.sign(dx) * ox * 0.12, b.x + Math.sign(dx) * ox * 0.12];
        else [a.y, b.y] = [a.y - Math.sign(dy) * oy * 0.12, b.y + Math.sign(dy) * oy * 0.12];
      }),
    );
    spots.forEach((s, i) => {
      const [mx, my] = [Math.max(0, wide / 2 - half[i].x - 12 * scale), Math.max(0, tall / 2 - half[i].y - 14 * scale)];
      s.x = Math.min(mx, Math.max(-mx, s.x));
      s.y = Math.min(my, Math.max(-my, s.y));
    });
  }

  const turn = outsideFirst(stage);
  const nth = new Map<number, number>();
  const goes = stickers.map(({ group }) => {
    const n = nth.get(group) ?? 0;
    nth.set(group, n + 1);
    return KNOCK + turn.indexOf(group) * EVERY + n * NEXT;
  });
  const last = KNOCK + 2 * EVERY;
  const lasts = last + NEXT * Math.max(...nth.values()) + TOSS + 120;
  /** where the lid is, from where it stops: it comes up from under the window,
   *  jumps when it's knocked, and drops away from under the last of them */
  const slid = (t: number) => {
    const far = h - cy + tall;
    let y = (1 - share(t, 0, UP)) ** 3 * far + share(t, last + 40, last + 520) ** 2 * far;
    for (const g of [0, 1, 2]) {
      const since = t - (KNOCK + g * EVERY) + 70;
      if (since > 0 && since < 420) y += Math.sin(since / 27) * 11 * scale * (1 - since / 420) ** 2;
    }
    return y;
  };
  const onLid = (i: number, t: number): Spot => ({ x: cx + spots[i].x, y: cy + spots[i].y + slid(t), turn: spots[i].turn, size });

  return {
    lasts,
    named: [0, 1, 2].map((g) => KNOCK + turn.indexOf(g) * EVERY + TOSS * 0.9),
    at: (t) => stickers.map((home, i) => (t >= goes[i] + TOSS ? still(home) : t >= goes[i] ? tossed(onLid(i, goes[i]), home, (t - goes[i]) / TOSS, 110 * scale) : onLid(i, t))),
    under(t, raster) {
      const easel = easelFor(raster);
      const [l, y, lw, lh] = [cx - wide / 2, cy - tall / 2 + slid(t), wide, tall].map((n) => Math.round(n / px));
      const cut = 7;
      easel.shape(l - 1, y, lw + 6, lh + 8, (i, j) => {
        const [dx, dy] = [Math.min(i - l, l + lw - 1 - i), Math.min(j - y, y + lh - 1 - j)];
        // (its corners are rounded)
        const round = (d: number) => cut - Math.sqrt(Math.max(0, cut * cut - (cut - Math.min(cut, d)) ** 2));
        const inside = dx >= 0 && dy >= 0 && dy >= round(dx);
        if (!inside) {
          // the edge of the half with the keys in, under it
          const under = j - (y + lh);
          if (under >= -cut && under < 5 && i >= l + 1 + Math.max(0, under - 2) * 2 && i < l + lw - 1 - Math.max(0, under - 2) * 2) return under < 0 ? "e" : under < 1 ? "k" : under < 4 ? "c" : "k";
          return;
        }
        if (dx === 0 || dy < round(dx) + 1) return j - y < lh / 2 ? "a" : "b";
        if (dx === 1 || dy < round(dx) + 2) return j - y < lh / 2 ? "m" : "c";
        return j - y > lh - 7 ? "c" : "b";
      });
      // the notch it's opened by
      const lift = easeInOut(share(t, 0, 200));
      if (lift) easel.rect(l + lw / 2 - 16, y + lh - 1, 32, 2, "k");
    },
  };
};

import { Easel } from "../../next/easel";
import { SOUNDS } from "../sounds";
import { linesOf, seen } from "../seen";
import { share } from "../turn";
import { FOURPLEX, ROLL, fourplex, roll } from "./fourplexArt";
import { Sheet } from "./kit";
import { hop, out, soft, type Spot, type Thing, type Trick } from "./thing";

/** Suplex. Its plan's unrolled over the window with the next page
 *  drawn on it, and that's built. */

/** where it stands, beside the fourplex */
const STOOD = { x: FOURPLEX.w + 5, y: FOURPLEX.h - ROLL.h };
const [LIFTED, OPENS, OPENED] = [100, 620, 1240];
/** the lines are drawn, and what they're of is there, and the paper's gone: those at
 *  the page's foot start that much after those at its top, and each takes so long */
const [DRAWN, BUILDS, BUILT, GONE] = [480, 520, 940, 1060];
const [LATER, STROKE] = [240, 240];

/** a roll of it on end, any size: it's lit from the left */
function rolled(easel: Easel, x: number, y: number, w: number, h: number) {
  const SHADES = ["y", "v", "w", "x", "x", "x", "y", "y", "z", "j"];
  for (let i = 0; i < w; i++) easel.rect(x + i, y, 1, h, SHADES[Math.floor((i / w) * SHADES.length)]);
  easel.rect(x, y, w, 1, "v").rect(x, y + h - 1, w, 1, "z");
}

function blueprint(on: Spot): Trick {
  type Traced = { x: number; y: number; w: number; h: number; kind: "window" | "big" | "line"; from: number };
  let traced: Traced[] = [];
  const from = { x: on.x + STOOD.x, y: on.y + STOOD.y };
  const trace = (easel: Easel, { x, y, w, h, kind, from: starts }: Traced, t: number) => {
    const much = out(share(t, starts, starts + STROKE));
    if (!much) return;
    if (kind === "line") return void easel.rect(x, y + h / 2, w * much, 1, "w");
    // round it from its top left, both ways at once
    const [along, down] = [Math.min(1, much * 1.6), share(much, 0.25, 1)];
    easel.rect(x, y, w * along, 1, "v").rect(x, y, 1, h * down, "v").rect(x + w - w * along, y + h - 1, w * along, 1, "v").rect(x + w - 1, y + h - h * down, 1, h * down, "v");
    if (kind !== "window") return;
    // (across its corners, and how wide and how tall it is)
    for (let k = 0; k < w * much; k += 1) if (k % 6 < 4) easel.set(Math.round(x + k), Math.round(y + (k / w) * h), "y").set(Math.round(x + w - 1 - k), Math.round(y + (k / w) * h), "y");
    easel.rect(x, y - 7, w * along, 1, "x").rect(x, y - 9, 1, 5, "x").rect(x + w + 6, y, 1, h * down, "x").rect(x + w + 4, y, 5, 1, "x");
    if (much >= 1) easel.rect(x + w - 1, y - 9, 1, 5, "x").rect(x + w + 4, y + h - 1, 5, 1, "x");
  };
  return {
    itself: (at) => (at < LIFTED ? withRoll(4, Math.round((3 * at) / LIFTED)) : fourplex(4)),
    arrived() {
      const page = seen();
      const to = (one: { x: number; y: number; w: number; h: number }) => ({ x: Math.round((one.x - on.px(0)) / (on.px(1) - on.px(0))), y: Math.round((one.y - on.py(0)) / (on.py(1) - on.py(0))), w: Math.round(one.w / (on.px(1) - on.px(0))), h: Math.round(one.h / (on.py(1) - on.py(0))) });
      const when = (y: number) => LATER * Math.min(1, Math.max(0, y / on.h));
      traced = [
        ...page.windows.filter((one) => !one.screen).map((one) => ({ ...to(one), kind: "window" as const })),
        ...linesOf(page).map((one) => ({ ...to(one), kind: one.big ? ("big" as const) : ("line" as const) })),
      ].map((one) => ({ ...one, from: when(one.y) }));
    },
    over(easel, at) {
      if (at < LIFTED) return;
      const grows = soft(share(at, LIFTED, OPENS));
      const mid = on.w / 2;
      if (at < OPENS) {
        const w = ROLL.w + 11 * grows;
        const h = ROLL.h + (on.h + 8 - ROLL.h) * grows;
        const x = from.x + (mid - w / 2 - from.x) * grows;
        return rolled(easel, Math.round(x), Math.round(from.y * (1 - grows) - 4 * grows), Math.round(w), Math.round(h));
      }
      // it opens both ways from the middle, and there's less left on each side as it does
      const wide = share(at, OPENS, OPENED);
      const half = (mid + 4) * (wide < 0.5 ? 2 * wide * wide : 1 - 2 * (1 - wide) ** 2);
      const t = at - OPENED;
      const thick = Math.round(24 - 10 * wide);
      easel.rect(mid - half, 0, half * 2, on.h, "q");
      if (half > 12) for (const y of [4, on.h - 5]) easel.rect(mid - half, y, half * 2, 1, "z");
      if (t < 0) {
        for (const x of [mid - half - thick / 2, mid + half - thick / 2]) rolled(easel, Math.round(x), -1, thick, on.h + 2);
        return;
      }
      easel.rect(4, 4, 1, on.h - 8, "z").rect(on.w - 5, 4, 1, on.h - 8, "z");
      for (const one of traced) trace(easel, one, t);
      if (t < DRAWN) return;
      // each of them's there, from left to right, and what's left of the paper goes
      for (const { x, y, w, h, kind, from: starts } of traced) {
        const much = soft(share(t, BUILDS + starts, BUILT - LATER + starts));
        const room = kind === "window" ? 3 : 1;
        if (much) easel.erase(x - room, y - room, (w + room * 2) * much, h + room * 2);
      }
      const left = 1 - share(t, BUILT - 60, GONE - 20);
      if (left < 1) for (let y = 0; y < on.h; y++) for (let x = 0; x < on.w; x++) if (!Easel.dots(x, y, left)) easel.put(x, y, 0);
    },
  };
}

const withRoll = (lit: number, up = 0) => new Sheet(STOOD.x + ROLL.w, FOURPLEX.h, 10).put(0, 0, fourplex(lit).rows()).put(STOOD.x, STOOD.y - 2 - up, roll().rows());

export const suplex: Thing = {
  w: STOOD.x + ROLL.w,
  h: FOURPLEX.h,
  middle: FOURPLEX.w / 2,
  top: 10,
  rest: () => withRoll(2),
  // somebody's in
  hover: { ms: 1000, draw: (t) => withRoll(t < 0.12 ? 2 : t < 0.26 ? 3 : 4, t > 0.35 && t < 0.75 ? hop((t - 0.35) / 0.4, 7) : 0) },
  before: OPENED,
  after: GONE,
  sounds: SOUNDS.suplex,
  trick: blueprint,
};

import { SOUNDS } from "../sounds";
import { share } from "../turn";
import { Sheet, kept } from "./kit";
import { DEVICE, HAND, device, hand } from "./sparcArt";
import { EDGE, inOut, put, sampled, soft, type Thing } from "./thing";

/** SPARC. A hand goes past it, as it does to skip a song, and takes
 *  the page along. */

/** a light that goes along them, `at` where from 0 to 7 */
const along = (at: number) => Array.from({ length: 8 }, (_, n) => (Math.abs(n - at) < 0.8 ? 2 : Math.abs(n - at) < 1.8 ? 1 : 0));
const REST = [1, 1, 1];
/** where the hand is beside it, on an arm that goes on down out of sight */
const BESIDE = { x: 108, y: 6 };
const arm = kept((long: number, lean: number) => hand(long, lean / 6));
/** its fingers are behind it, as fast as it's going: `at` is where it is, `t` as far on */
const leaning = (at: (t: number) => number, t: number, much: number) => Math.round(6 * Math.max(-1, Math.min(1, (at(t - 0.02) - at(t + 0.02)) * much)));
/** `over`: how far right of its place it is */
const shown = (lights: readonly number[], over = 0, lean = 0) => new Sheet(BESIDE.x + HAND.w, DEVICE.h, 0, 80).put(0, 0, device(lights).rows()).put(BESIDE.x + Math.round(over), BESIDE.y, arm(DEVICE.h - BESIDE.y, lean).rows());

/** it comes in, a bit too far, and back. And it waves */
const comes = (t: number) => {
  const u = share(t, 0.3, 1);
  return 80 * (1 - u) ** 2.4 * Math.cos(u * 5.2);
};
const waves = (t: number) => -7 * Math.sin(Math.min(1, Math.max(0, t)) * Math.PI * 4) * (1 - Math.min(1, Math.max(0, t)) * 0.5);
/** and it goes across from the right: back a little first, over the lights, and off */
const [WINDS, OVER, STAYS, GONE] = [130, 400, 420, 920];

export const sparc: Thing = {
  w: BESIDE.x + HAND.w,
  h: DEVICE.h,
  middle: DEVICE.w / 2,
  side: 80,
  rest: () => shown(REST),
  comes: { ms: 1200, draw: (t) => shown(REST, comes(t), leaning(comes, t, 0.16)) },
  hover: { ms: 1100, draw: (t) => shown(along(-2 + 11 * (1 - Math.abs(1 - 2 * t))), waves(t), leaning(waves, t, 0.32)) },
  before: 400,
  after: 720,
  sounds: SOUNDS.sparc,
  trick: (on) => ({
    itself: (at) => device(along(9 - 11 * share(at, 190, 400))),
    over(easel, at) {
      // (palm down, and it takes the page along with it)
      const from = on.x + BESIDE.x;
      const over = on.x + 20;
      const y = on.y + BESIDE.y;
      const across = (ms: number) => from + 9 * soft(share(ms, 0, WINDS)) + (over - from - 9) * inOut(share(ms, WINDS, OVER)) - (over + HAND.w + 20) * inOut(share(ms, STAYS, GONE));
      put(easel, arm(on.h - y + 2, leaning((t) => across(t * 1000), at / 1000, 0.022)), across(at), y);
    },
    pages: () => [
      { on: "old", frames: sampled(24, (t) => ({ transform: `translateX(${-(on.wide + 60) * inOut(Math.min(1, t * (720 / 520)))}px)`, boxShadow: EDGE })) },
      { on: "new", frames: sampled(24, (t) => ({ transform: `translateX(${(on.wide + 60) * (1 - inOut(Math.min(1, t * (720 / 520))))}px)`, boxShadow: t < 1 ? EDGE : "none" })) },
    ],
  }),
};

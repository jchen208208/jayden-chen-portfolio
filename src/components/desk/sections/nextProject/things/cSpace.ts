import { SOUNDS } from "../sounds";
import { share } from "../turn";
import { BOX, STATION, station } from "./stationArt";
import { OVER, out, sampled, soft, type Thing } from "./thing";

/** C-Space. The card's tapped on it, and the page comes in like the
 *  sets of an exercise are logged: one after another. */

const SETS = 4;
const logged = (t: number) => {
  const at = Math.min(SETS - 1e-6, t * SETS);
  return (Math.floor(at) + out(Math.min(1, (at % 1) / 0.72))) / SETS;
};

export const cSpace: Thing = {
  ...STATION,
  middle: BOX / 2,
  rest: () => station(),
  hover: { ms: 900, draw: (t) => station(0.55 * Math.sin(Math.PI * t)) },
  before: 470,
  after: 980,
  sounds: SOUNDS.cSpace,
  trick: (on) => ({
    itself: (at) => station(soft(share(at, 0, 260)), at > 300),
    over(easel, at) {
      const t = share(at, 470, 1450);
      if (t > 0 && t < 1) easel.rect(0, on.h * (1 - logged(t)) - 1, on.w, 2, "x");
    },
    pages: () => [{ on: "new", frames: sampled(48, (t) => ({ ...OVER, clipPath: `inset(${100 - 100 * logged(t)}% 0 0 0)` })) }],
  }),
};

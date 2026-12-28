import { SOUNDS } from "../sounds";
import { share } from "../turn";
import { DEX, dex } from "./dexArt";
import { Sheet } from "./kit";
import { soft, type Thing } from "./thing";

/** RotomShell. The Dex goes up to where it is on its page. */

/** `down`: how far down it's got */
const afloat = (down: number, on = 0, caret = true) => new Sheet(DEX.w, DEX.h + 4).put(0, down, dex(on, caret).rows());

export const rotomshell: Thing = {
  w: DEX.w,
  h: DEX.h + 4,
  up: 24,
  rest: () => afloat(0),
  hover: { ms: 1100, draw: (t) => afloat(Math.round(3 * Math.sin(Math.PI * t)), Math.min(5, Math.floor(t * 8)), t < 0.7 || t > 0.85) },
  before: 380,
  after: 860,
  sounds: SOUNDS.rotomshell,
  becomes: { el: "article .rotom-window", whole: { ...DEX.whole, y: DEX.whole.y + 4 } },
  trick: () => ({
    // it gets down, and it's off
    itself: (at) => afloat(at < 140 ? 0 : Math.round(4 * soft(share(at, 140, 380))), Math.floor(at / 60)),
    pages: () => [
      { on: "old", frames: [{ opacity: 1 }, { opacity: 0 }], ms: 420, easing: "ease-in" },
      { on: "new", frames: [{ opacity: 0 }, { opacity: 1 }], from: 480, easing: "ease-out" },
    ],
  }),
};

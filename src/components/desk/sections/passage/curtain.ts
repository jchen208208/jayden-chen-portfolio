import { cutCloth, drawCurtain, type Cloth } from "./curtainArt";
import { IN_FRONT, addArt, easeInOut, notches, share, type Box, type Raster, type Way } from "./stage";

/**
 * Up with the curtain. A theatre's (`curtainArt.ts`) hangs right under the
 * film, across the whole window, and follows it up the page till it fills
 * that. A light comes on in the middle of it, and there it parts: its halves
 * are drawn aside, and after them the valance up, from the awards.
 */

/** art px between the film's edge and the curtain's rail */
const GAP = 4;
/** how long it stays closed once it's up, and when it's done opening and its
 *  valance starts to go, as shares of the way */
const PAUSE = 0.04;
const OPEN = 0.95;
const LIFTS = 0.74;
/** how far back the awards are when they're first seen */
const BACK = 0.95;

export const curtain: Way = {
  screens: 2,
  film: "passing",
  begin({ layers }) {
    const art = addArt(layers, IN_FRONT);
    let ready: { box: Box; raster: Raster; cloth: Cloth } | null = null;

    return {
      *ready(box, inks) {
        const raster = art.fit(box);
        ready = { box, raster, cloth: cutCloth(raster, inks) };
      },
      play(p) {
        const on = p < 1 ? ready : null;
        art.canvas.style.visibility = on ? "visible" : "hidden";
        if (!on) return { film: p < 1, awards: p >= 1 };
        const { box, raster, cloth } = on;
        // how much of the way it takes to come up
        const up = (box.reel.bottom + GAP * box.px) / box.runway;
        const top = Math.max(0, Math.round((box.reel.bottom / box.px + GAP) * (1 - p / up)));
        const open = share(p, up + PAUSE, OPEN);
        drawCurtain(raster, cloth, {
          top,
          open,
          lift: Math.round(cloth.valance.h * easeInOut(share(p, LIFTS, 1)) * 1.02),
          spot: p < up - 0.05 ? 0 : p < up - 0.02 ? 1 : 2,
        });
        art.show();
        const near = BACK + (1 - BACK) * easeInOut(share(p, up + PAUSE, 1));
        // the awards are behind it all along, but the film mustn't be seen past them
        return { film: top > 0, awards: top <= 0, moved: `scale(${near.toFixed(4)})`, lit: notches(0.25 + 0.75 * share(open, 0.05, 0.6)) };
      },
      remove() {
        layers.replaceChildren();
      },
    };
  },
};

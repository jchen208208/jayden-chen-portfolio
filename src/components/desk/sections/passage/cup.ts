import { FLOOR, REACH, drawCup, metalOf, type Metal } from "./cupArt";
import { BETWEEN, addArt, drift, easeInOut, notches, share, type Box, type Raster, type Way } from "./stage";

/**
 * Down into a trophy. The top of a giant cup (`cupArt.ts`) stands under the
 * film, and comes up the page with it; the camera rises over its rim, tips
 * till it's looking straight down, and drops in, past ledge after ledge, to
 * the awards on its floor. They start out small and dark down there, and the
 * light comes up on them as they fill the window.
 */

/** how level the camera is to start with, and how far off, in the cup's units */
const LEVEL = (8 * Math.PI) / 180;
const FAR = 60;

/** the stretch of the way (0 to 1) each part takes */
const TIP = [0, 0.38] as const;
const DROP = [0.2, 1] as const;
const LIGHT = [0.32, 0.78] as const;

/** how it stands in this window: how big, where, and how near its floor the
 *  camera comes, which is as near as it takes for that to fill the window */
function standing({ w, h }: Raster, { px, reel }: Box) {
  const under = reel.bottom / px;
  const size = Math.min(h * 0.02, (w * 0.9) / (REACH.out * 2));
  const tall = (REACH.up + REACH.down) * size;
  // where there's room for all of it, it's in the middle of that
  const gap = Math.max(h * 0.02, (h - under - tall) / 2);
  const lens = size * FAR;
  const corner = (Math.hypot(w, h) / 2) * 1.03;
  return { rim: under + gap + REACH.up * size, lens, near: (lens * FLOOR.r) / corner };
}

export const cup: Way = {
  screens: 2,
  film: "passing",
  begin({ layers, hall }) {
    const art = addArt(layers, BETWEEN);
    // what's under the shelf would be cut off down there: it waits till they land
    const later = hall.querySelector<HTMLElement>("[data-later]");
    let ready: { box: Box; raster: Raster; metal: Metal; stands: ReturnType<typeof standing>; clip: string } | null = null;

    return {
      *ready(box, inks) {
        const raster = art.fit(box);
        // awards taller than the window are only seen as far as its bottom edge
        const over = hall.offsetHeight - box.h;
        ready = { box, raster, metal: metalOf(inks), stands: standing(raster, box), clip: over > 0 ? `inset(0 0 ${over}px)` : "" };
      },
      play(p) {
        const on = p < 1 ? ready : null;
        art.canvas.style.visibility = on ? "visible" : "hidden";
        hall.style.clipPath = on?.clip ?? "";
        if (!on) {
          if (later) later.style.opacity = "";
          return { film: p < 1, awards: p >= 1 };
        }
        const { box, raster, metal, stands } = on;
        const { w, h } = raster;
        const gone = p * box.runway;
        const tilt = LEVEL + (Math.PI / 2 - LEVEL) * easeInOut(share(p, ...TIP));
        // it nears the floor at a rate, not a speed, so that grows evenly
        const start = FAR + FLOOR.deep;
        const drop = share(p, ...DROP);
        const far = start * (stands.near / start) ** (0.2 * drop + 0.8 * easeInOut(drop)) - FLOOR.deep;
        const y = drift(gone / box.px, stands.rim, h / 2, h * 0.4);
        drawCup(raster, { tilt, far, x: w / 2, y, lens: stands.lens }, metal);
        art.show();

        // the awards are on its floor
        const off = far + FLOOR.deep * Math.sin(tilt);
        const middle = y + (stands.lens * FLOOR.deep * Math.cos(tilt)) / off;
        const near = stands.near / off;
        const landing = notches(share(near, 0.9, 1), 5);
        if (later) later.style.opacity = String(landing);
        return {
          film: gone < box.reel.bottom,
          awards: p > LIGHT[0],
          moved: `translateY(${((middle - h / 2) * box.px).toFixed(1)}px) scale(${near.toFixed(4)})`,
          lit: notches(share(p, ...LIGHT)),
          // their room only comes up out of the dark as they get there
          room: landing,
        };
      },
      remove() {
        if (later) later.style.opacity = "";
        layers.replaceChildren();
      },
    };
  },
};

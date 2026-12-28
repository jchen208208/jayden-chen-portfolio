import type { Join } from "../chain/links";
import { PX, easelOn } from "../easel";
import { SHUT, clouds, type Sky, type Source } from "./cloudArt";

/** The kitchen becomes the places: the steam off what's been baked thickens into
 *  clouds, and when they part there's the map. */

/** where the steam comes off, art px */
function steamOf(layer: HTMLElement, kitchen: HTMLElement): Source {
  const stage = layer.getBoundingClientRect();
  const all = [...kitchen.querySelectorAll("[data-steam]")].filter((el) => el.checkVisibility({ visibilityProperty: true })).map((el) => el.getBoundingClientRect());
  // (nowhere's said: from the lower middle)
  if (!all.length) return { x: (stage.width * 0.3) / PX, y: (stage.height * 0.7) / PX, w: (stage.width * 0.4) / PX };
  const [left, right] = [Math.min(...all.map((one) => one.left)), Math.max(...all.map((one) => one.right))];
  return { x: (left - stage.left) / PX, y: (Math.min(...all.map((one) => one.top)) - stage.top) / PX, w: (right - left) / PX };
}

export const becomes: Join = {
  screens: 1.2,
  begin({ layer, from, to }) {
    let sky: Sky | null = null;
    const easel = easelOn(
      layer,
      1,
      (at, q) => at.paste(sky!.draw(q, steamOf(layer, from))),
      (at) => (sky = clouds(at.w, at.h)),
    );
    return {
      size: easel.size,
      play(q) {
        easel.play(q, 0);
        // the map's there from when there's nothing but clouds to be seen
        to.style.opacity = q > 0 && q < (SHUT[0] + SHUT[1]) / 2 ? "0" : "";
      },
      remove() {
        easel.remove();
        to.style.opacity = "";
      },
    };
  },
};

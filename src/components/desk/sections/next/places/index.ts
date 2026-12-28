import { easeInOut, share } from "../../passage/stage";
import type { Join, SceneKind } from "../chain/links";
import { becomes } from "./becomes";
import { folding, type Placement } from "./fold";
import { HandMap } from "./HandMap";

export const PLACES_SCENE: SceneKind = { name: "Hand-drawn map", screens: 3, View: HandMap };

/** the map comes in folded up, over the kitchen, and is opened out */
const unfolds: Join = {
  screens: 1.2,
  begin({ layer, to }) {
    const dim = document.createElement("div");
    dim.className = "fold-dim";
    layer.append(dim);
    const fold = folding(layer, to);
    let [w, h] = [1, 1];
    /** where it's put down */
    const down = (): Placement => {
      const wide = Math.min(w * 0.19, h * 0.3);
      return { x: (w - wide) / 2, y: (h - wide * 1.25) / 2, w: wide, h: wide * 1.25 };
    };
    return {
      size(nw, nh) {
        [w, h] = [nw, nh];
        fold.size(w, h);
      },
      play(q) {
        const come = easeInOut(share(q, 0, 0.28));
        const at = down();
        // (it's nearer while it's being carried in)
        const near = 1 + 0.3 * (1 - come);
        const [aw, ah] = [at.w * near, at.h * near];
        const open = share(q, 0.32, 0.97);
        dim.style.opacity = open < 1 ? (come * 0.72).toFixed(3) : "0";
        fold.play(open, { x: w / 2 - aw / 2, y: at.y + at.h / 2 - ah / 2 + (h - at.y) * 1.1 * (1 - come), w: aw, h: ah });
      },
      remove: fold.remove,
    };
  },
};

/** the ways from the kitchen into them */
export const INTO_PLACES = { becomes, folding: unfolds } satisfies Record<string, Join>;

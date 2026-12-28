import { easeInOut, share } from "../../passage/stage";
import type { Join } from "../chain/links";
import { PX } from "../easel";
import { folding, type Placement } from "../places/fold";
import { crateIn } from "./crateArt";
import { heldAt as sleeveAt } from "./flipping";
import { FOLDS, players } from "./music";
import { tapeIn } from "./tapeArt";
import { heldAt as paperAt } from "./winding";

/**
 * The map's folded up again, off what's under it, and turned over. Its other side
 * is the paper in the cassette's case, or a record's sleeve (which the music draws
 * from there: `FOLDS`).
 */
export const folds: Join = {
  screens: 1.6,
  begin({ layer, from, to, music }) {
    // (something that's turned over with it on)
    const hand = document.createElement("div");
    hand.className = "folds-hand";
    layer.append(hand);
    const map = folding(hand, from);
    const player = () => players.get(to);
    player()?.arrive("folding");
    let at: Placement = { x: 0, y: 0, w: 1, h: 1 };
    return {
      size(w, h) {
        const [across, down] = [Math.ceil(w / PX), Math.ceil(h / PX)];
        at = music === "crate" ? sleeveAt(crateIn(across, down)) : paperAt(tapeIn(across, down), 1);
        hand.style.transformOrigin = `${at.x + at.w / 2}px 0`;
        map.size(w, h);
      },
      play(q) {
        player()?.arrive("folding");
        const over = q > 0 && q < 1;
        const turned = easeInOut(share(q, ...FOLDS.turn));
        hand.style.visibility = over && turned < 0.5 ? "" : "hidden";
        hand.style.transform = turned > 0 && turned < 0.5 ? `scaleX(${Math.cos(turned * Math.PI).toFixed(4)})` : "";
        const folded = over ? share(q, ...FOLDS.fold) : 0;
        map.play(1 - folded, at);
        // what's under it isn't seen till it's begun to be
        to.style.opacity = over && !folded ? "0" : "";
      },
      remove() {
        to.style.opacity = "";
        map.remove();
        hand.remove();
      },
    };
  },
};

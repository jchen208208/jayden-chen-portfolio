import { clamp } from "@/lib/svg";
import { AWAY, EYE, FRONT, MIDDLE, put } from "./camera";
import { along, easeInOut, lerp, type Move } from "./move";
import { DESK_POSE } from "./now";
import { overhead } from "./under";
import { solidReady, standing, walkIn } from "./standing";
import { inTo, PASSING } from "./view";
import { ROWS } from "./room";

/**
 * Up to the desk and away again, but not in a straight line: round one side of it on
 * the way in, square on as you get to the screens, and on round the other side as you
 * back off. The sign-off's nearer than the desk is, so it comes past close to and
 * settles under it.
 */

/** how far round it you go, either way */
const ROUND = (26 * Math.PI) / 180;
/** how far out from the wall what you go round is */
const PIVOT = FRONT;
/** how much of the way in or out things fill out to their real depth in, and go flat
 *  again in */
const FILLS = 0.32;
/** how far off the sign-off is, the desk being 1 */
const OFF = 0.8;
/** px the name goes to the side as you go round, at the most */
const ASIDE = 90;

const WALKED = { into: 1, out: 1.5 } as const;

/** there, `p` of the way through either half */
const swung = (p: number) => ROUND * Math.sin(Math.PI * p);
const filled = (p: number) => easeInOut(clamp(Math.min(p, 1 - p) / FILLS, 0, 1));

export const WALK: Move = {
  id: "walk",
  ...WALKED,
  ready: solidReady,
  begin(parts) {
    const { next } = parts;
    const title = overhead(parts);
    const room = standing(parts);
    const { is } = room;
    let top = 0;
    return {
      size() {
        title.size();
        room.size();
        top = next.offsetTop;
      },
      play({ into: p, out: q, left }) {
        const turn = q ? -swung(q) : swung(p);
        title.play(p, inTo(p).near, (size) => `translateX(${((turn / ROUND) * ASIDE * size).toFixed(2)}px)`);
        next.style.opacity = q > 0 ? "1" : "0";
        next.style.visibility = q > 0 ? "" : "hidden";
        next.style.pointerEvents = q > 0.8 ? "auto" : "none";
        next.style.setProperty("--to-go", `${Math.round(clamp(left, 0, 380))}px`);
        if (!p) return room.see(DESK_POSE.restY);
        if (q === 1) {
          next.style.transform = "none";
          return room.see(-DESK_POSE.restY);
        }
        const { w, h, px, snaps } = is;
        const from = walkIn(is, p);
        /** what you're level with once it's parked */
        const parked = h / 2 - DESK_POSE.restY + (EYE - ROWS / 2) * px + snaps.y;
        const off = lerp(from.z, FRONT + AWAY, easeInOut(q)) - PIVOT;
        const eye = {
          ...from,
          x: MIDDLE - Math.sin(turn) * off,
          z: PIVOT + Math.cos(turn) * off,
          yaw: turn,
          at: { x: from.at.x + snaps.x * q, y: from.at.y + along(q, parked - from.at.y, -PASSING * DESK_POSE.framed * WALKED.out, 0) },
        };
        const much = filled(q || p);
        room.see(eye, { thick: much, level: much });
        if (!q) return;
        // the sign-off, as big as it's laid out once you're back
        const k = OFF / px;
        const spot = [MIDDLE - (w / 2) * k, EYE + (top - parked) * k, FRONT + AWAY * (1 - OFF)] as const;
        next.style.transformOrigin = "0 0";
        next.style.transform = put(eye, spot, [k, 0, 0], [0, k, 0], { x: 0, y: top });
      },
      moving(moves) {
        room.moving(moves);
        next.style.willChange = moves ? "transform" : "auto";
      },
      remove() {
        room.remove();
        title.remove();
      },
    };
  },
};

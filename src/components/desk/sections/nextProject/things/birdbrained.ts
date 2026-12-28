import { SOUNDS } from "../sounds";
import { share } from "../turn";
import { FLYING, GLOBE, PERCHED, flying, globe, perched } from "./birdArt";
import { Sheet } from "./kit";
import { OVER, edge, hop, put, sampled, soft, type Thing } from "./thing";

/** BirdBrained. The bird's off its globe, and fetches the page. */

/** its wings, `at` ms into flying */
const flap = (at: number) => Math.cos((at / 165) * Math.PI * 2);
const FLIES = 90;
/** it's heavy to start with */
const lifted = (t: number) => (t < 0.55 ? 0.42 * (t / 0.55) ** 1.9 : 0.42 + 0.58 * (1 - (1 - (t - 0.55) / 0.45) ** 1.9));

/** how far down the globe is, and where the bird is on it */
const [DOWN, BIRD] = [26, 23];
/** `up`: how far off it the bird is, or it's gone */
const withBird = (turned: number, up: number | null, blink = false, down = 0) => {
  const g = new Sheet(GLOBE.w, GLOBE.h + DOWN, 10);
  globe(turned, new Sheet(GLOBE.w, GLOBE.h, 0)).rows().forEach((row, j) => g.put(0, DOWN + j, [row]));
  return up === null ? g : g.put(BIRD, -2 - up, perched(blink, down).rows());
};

export const birdbrained: Thing = {
  w: GLOBE.w,
  h: GLOBE.h + DOWN,
  top: 10,
  rest: () => withBird(0, 0),
  // (the globe goes round under it, and it has to skip)
  hover: { ms: 1300, draw: (t) => withBird(28 * soft(t), t > 0.12 && t < 0.42 ? hop((t - 0.12) / 0.3, 9) : t > 0.55 && t < 0.8 ? hop((t - 0.55) / 0.25, 7) : 0, t > 0.86 && t < 0.94) },
  before: 620,
  after: 900,
  sounds: SOUNDS.birdbrained,
  trick(on) {
    const from = { x: on.x + BIRD + PERCHED.feet.x - FLYING.feet.x, y: on.y - 2 + PERCHED.feet.y - FLYING.feet.y };
    const to = on.w / 2 - FLYING.feet.x;
    return {
      itself: (at) => withBird(0, at < FLIES ? 0 : null, false, at > 30 ? 2 : 0),
      over(easel, at) {
        if (at < FLIES) return;
        // over to the middle, and down to the edge of the window for the page
        const t = share(at, FLIES, 620);
        if (t < 1) {
          const down = (on.h - FLYING.feet.y - from.y) * soft(share(t, 0.3, 1));
          put(easel, flying(flap(at)), from.x + (to - from.x) * soft(t), from.y - 34 * Math.sin(Math.PI * Math.min(1, t * 1.5)) + down);
          return;
        }
        const y = on.h * (1 - lifted(share(at, 620, 1520)));
        if (at < 1500) edge(easel, y);
        put(easel, flying(flap(at)), to, y - FLYING.feet.y);
      },
      pages: () => [{ on: "new", frames: sampled(30, (t) => ({ ...OVER, transform: `translateY(${on.tall * (1 - lifted(t))}px)` })) }],
    };
  },
};

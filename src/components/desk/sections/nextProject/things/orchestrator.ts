import type { Easel } from "../../next/easel";
import { SOUNDS } from "../sounds";
import { share } from "../turn";
import { OCTOPUS, octopus } from "./octopusArt";
import { OVER, edge, inOut, out, put, sampled, soft, type Spot, type Thing } from "./thing";

/** The Orchestrator. Its arms go up out of the window, get hold of
 *  the page, and pull that down. */

const REACHES = 480;
/** how far the page has come down */
const pulled = (t: number) => inOut(Math.min(1, t / 0.94));
/** where its arms go up from, from its middle, and where they hold on, across the window */
const HOLDS = [
  [-19, 0.2],
  [-12, 0.42],
  [12, 0.66],
  [19, 0.88],
] as const;

/** its arms, on their way up, or holding on as far down as the page is */
function arms(easel: Easel, at: number, on: Spot, down: number, pulls: boolean) {
  const [cx, cy] = [on.x + OCTOPUS.x, on.y + OCTOPUS.y];
  HOLDS.forEach(([from, across], n) => {
    const reach = out(share(at, 80 + n * 35, REACHES - 60 + n * 15));
    const top = pulls ? down : cy - (cy + 14) * reach;
    const [x0, y0, x1, y1] = [cx + from, cy + 6, across * on.w, Math.min(cy - 4, top)];
    if (y0 - y1 < 6) return;
    // (it goes up first, and then out to where it holds on)
    const many = Math.ceil((y0 - y1) / 2) + 24;
    for (let k = 0; k <= many; k++) {
      const u = k / many;
      const x = x0 + (x1 - x0) * u ** 1.7 * (pulls ? 1 : reach) + Math.sin(u * 5 + at / 130 + n) * 6 * Math.sin(Math.PI * u);
      const [y, half] = [y0 + (y1 - y0) * u, 5.4 - 2.4 * u];
      easel.shape(x - half - 1, y - 1, half * 2 + 3, 3, (i) => (Math.abs(i + 0.5 - x) > half ? undefined : i + 0.5 - x < -half + 1.2 ? "w" : i + 0.5 - x > half - 1.4 ? "z" : n % 3 ? "x" : "y"));
      if (k % 5 === 2) easel.rect(x - 0.5, y, 2, 2, "v");
    }
  });
}

export const orchestrator: Thing = {
  w: OCTOPUS.w,
  h: OCTOPUS.h,
  top: 6,
  rest: () => octopus(),
  hover: { ms: 1500, draw: (t) => octopus({ sway: Math.sin(t * Math.PI * 4) * (1 - t), look: t < 0.1 ? 0 : t < 0.45 ? -1 : t < 0.8 ? 1 : 0, shut: t > 0.46 && t < 0.52 }) },
  before: REACHES,
  after: 960,
  sounds: SOUNDS.orchestrator,
  trick: (on) => ({
    itself: (at) => (at < 80 ? octopus({ shut: at > 30 }) : null),
    over(easel, at) {
      if (at < 80) return;
      const t = share(at, REACHES, REACHES + 960);
      const down = on.h * pulled(t);
      arms(easel, at, on, down, t > 0);
      put(easel, octopus({ sway: Math.sin(at / 90), up: Math.round(4 * soft(share(at, 80, 240))) }), on.x, on.y);
      if (!t) return;
      // what's behind the page isn't seen, but for the ends of its arms, over its edge
      easel.erase(0, 0, on.w, down);
      if (t < 0.99) edge(easel, down);
      if (t >= 0.97) return;
      for (const [, across] of HOLDS)
        for (let k = 0; k < 13; k++) {
          const half = 3.4 - k * 0.15;
          const [x, y] = [across * on.w + (k > 8 ? (k - 8) * 1.4 : 0), down - k];
          easel.shape(x - half, y, half * 2 + 1, 1, (i) => (Math.abs(i + 0.5 - x) > half ? undefined : i + 0.5 - x < -half + 1.2 ? "w" : "x"));
        }
    },
    pages: () => [{ on: "new", frames: sampled(32, (t) => ({ ...OVER, transform: `translateY(${-on.tall * (1 - pulled(t))}px)` })) }],
  }),
};

import { SOUNDS } from "../sounds";
import { blocks, pictureOf, seen } from "../seen";
import { share } from "../turn";
import { MONITOR, monitor } from "./chartArt";
import { put, type Thing } from "./thing";

/** Time-Series. The next page's a rough guess to start with, that
 *  gets closer a step at a time till it's right, as the line on the chart does. */

/** when each step's got to, ms, how big its blocks are, and how far out the line is:
 *  the page that's left gets rougher, and the next one closer */
const BEFORE = 480;
const ROUGHER = [
  [230, 4],
  [310, 10],
  [390, 32],
] as const;
const CLOSER = [
  [0, 32, 1],
  [170, 16, 0.6],
  [300, 8, 0.32],
  [420, 4, 0.14],
  [530, 2, 0.05],
  [630, 0, 0],
] as const;
const LEAVES = [760, 1040] as const;

export const forecast: Thing = {
  ...MONITOR,
  rest: () => monitor(),
  // (it has another go at it)
  hover: { ms: 1100, draw: (t) => monitor(t < 0.5 ? 0.7 : 0.7 - 0.48 * share(t, 0.5, 0.85), Math.min(1, t * 1.9)) },
  before: BEFORE,
  after: LEAVES[1],
  sounds: SOUNDS.forecast(ROUGHER.map(([at]) => at), CLOSER.map(([at]) => BEFORE + at)),
  trick(on) {
    const made = new Map<string, Uint32Array>();
    const old = pictureOf(seen(), on);
    let next: Uint32Array | null = null;
    /** in blocks that big, worked out the once */
    const rough = (from: Uint32Array, size: number) => {
      const key = `${from === old} ${size}`;
      if (!made.has(key)) made.set(key, blocks(from, on.w, on.h, size));
      return made.get(key)!;
    };
    return {
      itself: () => null,
      arrived: () => void (next = pictureOf(seen(), on)),
      over(easel, at) {
        const t = at - BEFORE;
        const step = t < 0 || !next ? ROUGHER.findLast(([when]) => at >= when) : CLOSER.findLast(([when]) => t >= when);
        if (step?.[1]) easel.paste(rough(t < 0 || !next ? old : next, step[1]));
        const off = t < 0 ? 1 : (step?.[2] ?? 1);
        // it's off once it's got it right
        const away = share(t, ...LEAVES) ** 2;
        put(easel, monitor(off, share(at, 0, 330)), on.x, on.y + away * (on.h - on.y + 4));
      },
    };
  },
};

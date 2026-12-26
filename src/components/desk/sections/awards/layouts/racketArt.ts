/**
 * The big racket, upright: its picture, and the middle of its head, where the
 * story's written. Its strings only show round the edge of that. In the
 * light's letters, and the desk's greys for its grip (`WALL_FILL`).
 */

import { Grid } from "../../../pixel/grid";
import { oval, without, type Inside } from "../../awardShapes";
import type { Span } from "../shape";

export const W = 156;
export const H = 336;
const [CX, CY] = [W / 2, 98];
/** the head's frame, outside and in, and what's kept clear for the words */
const [RX, RY] = [77, 97];
const FRAME = 8;
const STRINGS = 7;

const head = (by: number) => oval(CX, CY, RX - by, RY - by);

/** the light's letters for a body, its lit rim and its dim one */
const BODY = ["x", "v", "y"] as const;

export function racketRows(): readonly string[] {
  const g = new Grid(W, H);
  // the strings, every seventh pixel both ways, running out as they go in
  g.shape(
    (i, j) => {
      if (!head(FRAME - 1)(i, j) || head(FRAME + STRINGS)(i, j)) return false;
      return Math.abs(i + 0.5 - CX) % 7 < 1 || Math.abs(j + 0.5 - CY) % 7 < 1;
    },
    "j", "j", "j",
  );
  // the throat: an arm from either side of the head, closing on the shaft
  const [from, to] = [160, 232];
  const arm = (side: 1 | -1): Inside => (i, j) => {
    if (j < from || j >= to || head(FRAME / 2)(i, j)) return false;
    const t = (j - from) / (to - from);
    const mid = 49 * (1 - t) ** 1.12 + 4.5;
    return Math.abs((i + 0.5 - CX) * side - mid) < 5 - t * 0.5;
  };
  for (const side of [1, -1] as const) g.shape(arm(side), ...BODY);
  g.shape((i, j) => j >= to - 4 && j < 250 && Math.abs(i + 0.5 - CX) < 9, ...BODY);
  // the head
  const ring = without(head(0), head(FRAME));
  g.shape(ring, ...BODY).tint(ring, (i, j) => {
    const at = Math.atan2(j + 0.5 - CY, i + 0.5 - CX) / Math.PI;
    // its far side in shade, and a stripe of paint at each shoulder
    if (Math.abs(Math.abs(at) - 0.5) > 0.17 && Math.abs(Math.abs(at) - 0.5) < 0.2) return "n";
    return at > 0.02 && at < 0.46 ? "u" : undefined;
  });
  // the grip, wrapped, and its cap
  const grip: Inside = (i, j) => j >= 248 && j < 326 && Math.abs(i + 0.5 - CX) < 11;
  g.over(grip, "e").tint(grip, (i, j) => ((j + Math.floor((i - CX) / 2) + 400) % 11 < 2 ? "k" : i - CX < -6 ? "c" : undefined));
  g.over((i, j) => j >= 244 && j < 250 && Math.abs(i + 0.5 - CX) < 12, "y", "x", "j");
  g.over((i, j) => j >= 324 && j < H && Math.abs(i + 0.5 - CX) < 14 - (j > H - 3 ? 1 : 0), "c");
  return g.rows();
}

export function racketSpans(): Span[] {
  const by = FRAME + STRINGS + 2;
  return Array.from({ length: CY * 2 }, (_, j) => {
    const y = (j + 0.5 - CY) / (RY - by);
    const half = Math.sqrt(Math.max(0, 1 - y * y)) * (RX - by);
    return half > 26 ? [CX - half, CX + half] : null;
  });
}

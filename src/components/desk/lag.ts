import type { CSSProperties } from "react";
import "./lag.css";

/** how far (px) a piece trails the scroll at the most, the furthest one from
 *  you and the nearest. It's soon over, so the two have to be about this far
 *  apart to be noticed. */
const TRAIL = [6, 120] as const;
/** how long (s) each takes to catch up with the scroll, likewise, so they
 *  glide on into place after a flick stops */
const SETTLE = [0.55, 1.1] as const;

const between = ([far, near]: readonly [number, number], k: number) => far + (near - far) * k;

/**
 * Depth for a piece of the sign-off (`DeskStage`), 0 the furthest from you to
 * 1 the nearest: with the class `lag`, it trails the scroll by its own amount,
 * more the nearer it is, and they all come together as the scroll stops. It
 * follows `--drift`, how much of that it's behind by: 1 as the sign-off starts
 * to come up, 0 at rest, less than that going back up the page. Without it, as
 * under `prefers-reduced-motion`, it stays put. Things that touch each other
 * want the same depth.
 */
export const lag = (depth: number) =>
  ({
    "--trail": `${Math.round(between(TRAIL, depth))}px`,
    "--settle": `${between(SETTLE, depth).toFixed(2)}s`,
  }) as CSSProperties;

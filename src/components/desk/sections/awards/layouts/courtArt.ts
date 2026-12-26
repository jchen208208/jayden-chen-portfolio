/**
 * The court, from up behind one end of it: its picture, and its two far
 * service boxes, where the story's written. The awards stand along the near
 * half's own lines, so nothing's painted behind their names. It's a singles
 * court: the inside lines would've gone through them.
 * Letters of its own (`COURT_FILL`), so its surface is the theme's: clay, a
 * hard court, grass.
 */

import type { Span } from "../shape";

export const W = 480;
export const H = 332;
const CX = W / 2;

/** down the page: each end's baseline, each side's service line, and the net's
 *  foot. The near two are where the awards' rows stand (`awards.css`) */
export const FAR = 4;
const FAR_SERVICE = 36;
export const NET = 134;
const NEAR_SERVICE = 209;
const NEAR = 327;
/** how tall the net is */
const TALL = 19;

/** how far from the middle its sidelines are at `y` */
const wide = (y: number) => 124 + (y - FAR) * 0.315;

export const COURT_FILL: Record<string, string> = {
  // the surface
  1: "color-mix(in srgb, var(--screen-bg) 72%, #000)",
  l: "color-mix(in srgb, var(--glow-pale) 82%, #000)",
  t: "var(--neon-core)",
  h: "#7b7b81",
  p: "#9c9ca2",
  q: "#3a3a40",
  s: "color-mix(in srgb, var(--screen-bg) 30%, #000)",
};

export function courtRows(): readonly string[] {
  const cells = Array.from({ length: H }, (_, y) => {
    // lines are thicker the nearer they are
    const thick = y < 120 ? 1 : 2;
    return Array.from({ length: W }, (_, x): string => {
      const off = Math.abs(x + 0.5 - CX);
      if (y < FAR || y >= NEAR + 2 || off > wide(y)) return ".";
      if (off > wide(y) - thick - 0.5) return "l";
      const across = (at: number, by = thick) => y >= at && y < at + by;
      if (across(FAR) || across(NEAR, 2)) return "l";
      if (across(FAR_SERVICE) || across(NEAR_SERVICE)) return "l";
      if (off < thick / 2 + 0.3 && ((y > FAR_SERVICE && y < NEAR_SERVICE) || y < FAR + 5 || y > NEAR - 7)) return "l";
      return "1";
    });
  });
  const put = (x: number, y: number, l: string) => {
    if (cells[y]?.[x]) cells[y][x] = l;
  };
  // the net, and what it casts: it dips to the strap in its middle
  const reach = Math.round(wide(NET)) + 7;
  for (let x = CX - reach; x < CX + reach; x++) {
    const t = Math.abs(x + 0.5 - CX) / reach;
    const top = NET - TALL + Math.round(3 * (1 - t * t));
    for (let y = NET; y < NET + 4; y++) if (cells[y][x] !== ".") put(x, y, "s");
    for (let y = top; y < NET; y++) {
      if (y < top + 3) put(x, y, y === top + 2 ? "h" : "t");
      else if ((x + y) % 4 === 0 || (x - y + 400) % 4 === 0) put(x, y, "h");
    }
    if (Math.abs(x + 0.5 - CX) < 1.6) for (let y = top; y < NET; y++) put(x, y, "t");
  }
  for (const side of [-1, 1]) {
    for (let y = NET - TALL - 2; y < NET + 2; y++) for (let k = 0; k < 4; k++) put(CX + side * reach + k - 2, y, k === 0 ? "p" : k === 3 ? "q" : "h");
  }
  return cells.map((row) => row.join(""));
}

/** where the words go in one of the far service boxes: from the row under the
 *  service line down to the net's tape */
export const BOX = { top: FAR_SERVICE + 5, h: NET - TALL - FAR_SERVICE - 7, w: Math.ceil(wide(NET)) };

export function boxSpans(side: "left" | "right"): Span[] {
  return Array.from({ length: BOX.h }, (_, j) => {
    const out = wide(BOX.top + j) - 9;
    return side === "left" ? [BOX.w - out, BOX.w - 9] : [9, out];
  });
}

import { mulberry32 } from "@/lib/svg";
import { DESK_GREYS } from "../../../pixel/palette";
import { toPaths } from "../../pixelArt";

/**
 * Where a page is torn out along its rings: down a line that wanders, over and
 * over. No React in here, so Node can draw it out.
 */

/** how far from the spine it starts, clear of the rings, and how big the bit of it
 *  is that's repeated, art px */
export const RAG = { from: 17, w: 7, h: 56 };

/** how far across the tear is, a row at a time: back where it began by its end */
const tear = (() => {
  const rnd = mulberry32(5);
  const out: number[] = [];
  for (let at = 2, y = 0; y < RAG.h; y++) {
    if (rnd() < 0.3) at = Math.min(4, Math.max(0, at + (rnd() < 0.5 ? 1 : -1)));
    out.push(y > RAG.h - 3 ? Math.round((at + 2) / 2) : at);
  }
  return out;
})();

/** what's `ink` of it: `near(y)` is what's from the tear in that row, 0 on it */
const rows = (ink: (across: number) => string) => tear.map((at) => Array.from({ length: RAG.w }, (_, x) => ink(x - at)).join(""));

const picture = (drawn: readonly string[], fill: Record<string, string>) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${RAG.w * 3}" height="${RAG.h * 3}" viewBox="0 0 ${RAG.w} ${RAG.h}" shape-rendering="crispEdges">${toPaths(drawn, fill)
      .map(({ letter, d }) => `<path d="${d}" fill="${fill[letter]}"/>`)
      .join("")}</svg>`,
  )}")`;

/** what's left in the book, and what's come out of it: each one's edge, and what
 *  there is of the paper that has come out */
export const TORN = {
  "--rag-from": RAG.from,
  "--rag-w": RAG.w,
  "--rag-h": RAG.h,
  "--rag-stub": picture(rows((x) => (x === 0 ? "a" : x === 1 ? "0" : x === 2 ? "k" : ".")), { ...DESK_GREYS, "0": "#060607" }),
  "--rag-edge": picture(rows((x) => (x === 2 ? "a" : x === 3 ? "b" : ".")), DESK_GREYS),
  "--rag-paper": picture(rows((x) => (x >= 2 ? "k" : ".")), DESK_GREYS),
};

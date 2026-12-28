import { easeInOut, share } from "../../passage/stage";
import { easelFor } from "./art";
import { outsideFirst, peeled, still, type SkillsWay, type Spot } from "./show";

/**
 * The sticker sheet: they're all on one printed sheet, the sort that hangs in a
 * shop. One after another's peeled off and slapped down where it goes, and
 * leaves its shape behind.
 */

/** round the stickers on it, between them, and its top with the hole it hangs
 *  by, px in a big window */
const [EDGE, GAP, HEAD] = [30, 15, 62];
const WIDTH = 470;
/** when each thing happens, ms */
const UP = 700;
const [FIRST, EVERY] = [950, 128];
const PACE = { peel: 240, toss: 520 };

type Place = { x: number; y: number };

/** in rows, as many to each as there's room for, and those spread across it:
 *  each group's own, one group under another */
function laidOut(sizes: readonly { w: number; h: number }[], groups: readonly number[][], width: number, gap: number) {
  const wide = (row: number[]) => row.reduce((sum, i) => sum + sizes[i].w + gap, -gap);
  const places: Place[] = [];
  let y = 0;
  for (const group of groups) {
    const rows: number[][] = [];
    for (const i of [...group].sort((a, b) => sizes[b].h - sizes[a].h)) {
      const row = rows.find((one) => wide(one) + gap + sizes[i].w <= width);
      if (row) row.push(i);
      else rows.push([i]);
    }
    rows.forEach((row) => {
      const tall = Math.max(...row.map((i) => sizes[i].h));
      const spare = row.length > 1 ? Math.min(gap * 3, (width - wide(row)) / (row.length - 1)) : 0;
      let x = (width - wide(row) - spare * (row.length - 1)) / 2;
      for (const i of row) {
        places[i] = { x: x + sizes[i].w / 2, y: y + tall / 2 };
        x += sizes[i].w + gap + spare;
      }
      y += tall + gap;
    });
  }
  return { places, tall: y - gap };
}

export const sheet: SkillsWay = async (stage) => {
  const { stickers, scale, w, h, px } = stage;
  // the first to go is at the bottom
  const groups = outsideFirst(stage)
    .reverse()
    .map((g) => stickers.map((_, i) => i).filter((i) => stickers[i].group === g));
  // as big as there's room for
  let size = 1;
  const fit = () => laidOut(stickers.map((s) => ({ w: (s.w + 8) * size, h: (s.h + 8) * size })), groups, WIDTH * scale, GAP * scale);
  let laid = fit();
  while (laid.tall + (HEAD + EDGE) * scale > h * 0.74 && size > 0.3) {
    size -= 0.02;
    laid = fit();
  }
  const [wide, tall] = [(WIDTH + EDGE * 2) * scale, laid.tall + (HEAD + EDGE) * scale];
  const [left, top] = [(w - wide) / 2, h * 0.555 - tall / 2];

  // from the bottom up
  const { places } = laid;
  const order = places.map((_, i) => i).sort((a, b) => places[b].y - places[a].y || places[a].x - places[b].x);
  const goes: number[] = [];
  order.forEach((i, n) => (goes[i] = FIRST + n * EVERY));
  const off = FIRST + (stickers.length - 1) * EVERY;
  const lasts = off + PACE.peel + PACE.toss + 200;
  /** how far down the window the sheet is, px from where it stops: it sinks as
   *  it's emptied, so what's left on it is never far from the window's foot, and
   *  the middle's clear by the time the last of them land there */
  const slid = (t: number) => (1 - share(t, 0, UP)) ** 3 * (h - top + 20) + easeInOut(share(t, FIRST + EVERY * 4, off)) * (h * 0.94 - top - (HEAD + 60) * scale) + share(t, off + PACE.peel * 0.6, lasts - 160) ** 2 * h * 0.3;
  const onSheet = (i: number, t: number): Spot => ({ x: left + EDGE * scale + places[i].x, y: top + HEAD * scale + places[i].y + slid(t), turn: 0, size });

  return {
    lasts,
    named: [0, 1, 2].map((g) => Math.min(...stickers.map((s, i) => (s.group === g ? goes[i] : Infinity))) + PACE.peel + PACE.toss * 0.9),
    at: (t) => stickers.map((home, i) => (t >= goes[i] + PACE.peel + PACE.toss ? still(home) : t >= goes[i] ? peeled(onSheet(i, goes[i]), home, t - goes[i], PACE, 80 * scale) : onSheet(i, t))),
    // (under each from the start, as they're cut before they're peeled)
    shapes: (t) => stickers.map((_, i) => onSheet(i, t)),
    under(t, raster) {
      const easel = easelFor(raster);
      const [l, y, sw, sh] = [left, top + slid(t), wide, tall].map((n) => Math.round(n / px));
      const cut = 4;
      const hole = { x: l + sw / 2, y: y + Math.round((HEAD * scale * 0.42) / px), half: Math.round((46 * scale) / px) };
      easel.shape(l, y, sw + 3, sh + 3, (i, j) => {
        const [dx, dy] = [Math.min(i - l, l + sw - 1 - i), Math.min(j - y, y + sh - 1 - j)];
        const inside = dx >= 0 && dy >= 0 && dx + dy >= cut;
        // its shadow
        if (!inside) return i > l + cut && j > y + cut && Math.min(l + sw + 2 - i, 99) + Math.min(y + sh + 2 - j, 99) >= cut && "k";
        // the hole it hangs by
        const [hx, hy] = [Math.abs(i + 0.5 - hole.x), Math.abs(j - hole.y)];
        if ((hx < hole.half && hy <= 1) || (hx < 4 && hy <= 3)) return "k";
        if ((hx < hole.half + 1 && hy <= 2) || (hx < 5 && hy <= 4)) return "c";
        if (dx === 0 || dy === 0 || dx + dy === cut) return j - y < sh / 2 || i === l ? "a" : "b";
        // the line under its top, and the backing it's all stuck to
        const head = Math.round((HEAD * scale * 0.82) / px);
        if (j - y === head && dx > 5) return "b";
        return (i + j) % 8 === 0 && (i - j) % 16 === 0 ? "a" : "m";
      });
    },
  };
};

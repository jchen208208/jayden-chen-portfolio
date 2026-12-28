import { easeInOut, share } from "../../passage/stage";
import { drawSheet, type Printed } from "./sheetArt";
import { along, arriving, leftToRight, pastBy, underTitle, type SkillsWay, type Spot } from "./show";

/**
 * The sticker sheet: they're all on one printed sheet, which is moved to the
 * right, out of the way of where most of them go. One after another a corner's
 * picked up and they're peeled off, row by row, and each leaves its shape behind.
 * The last few are held up while the sheet's slid out from under where they go.
 */

/** round the stickers on it, between them, and its top, px in a big window */
const [EDGE, GAP, HEAD, FOOT] = [30, 13, 82, 30];
const ACROSS = 4;
/** at most this much of the window's height, and where in it its middle is, once
 *  it's been moved over */
const [TALL, MIDDLE, DOWN] = [0.755, 0.79, 0.555];
/** when each thing happens, ms */
const UP = 700;
const [ASIDE, ASIDES] = [1000, 620];
/** the first's peeled slowly, and the rest one after another */
const [FIRST, SLOWLY, EVERY, BETWEEN] = [1500, 540, 108, 70];
const [PEEL, TOSS] = [430, 600];
/** how long it takes to slide out of the way */
const SLIDES = 1050;

type Size = { w: number; h: number };

/** four to a row, and then the bigger ones as many to a row as fit */
function laidOut(sizes: readonly Size[], order: readonly number[], last: (i: number) => boolean) {
  const usual = [...sizes].map((s) => s.w).sort((a, b) => a - b)[Math.floor(sizes.length / 2)];
  const small = order.filter((i) => sizes[i].w < usual * 1.4);
  const big = order.filter((i) => !small.includes(i)).sort((a, b) => sizes[b].h - sizes[a].h);
  const cell = Math.max(...small.map((i) => sizes[i].w));
  const width = cell * ACROSS + GAP * (ACROSS - 1);
  const rows: number[][] = [];
  for (let n = 0; n < small.length; n += ACROSS) {
    const row = small.slice(n, n + ACROSS);
    // (those of the last group are on the left, which is the last of it to go)
    rows.push([...row.filter(last), ...row.filter((i) => !last(i))]);
  }
  const long = (row: number[]) => row.reduce((sum, i) => sum + sizes[i].w + GAP, -GAP);
  const bigRows: number[][] = [];
  for (const i of big) {
    const row = bigRows.find((one) => long(one) + GAP + sizes[i].w <= width);
    if (row) row.push(i);
    else bigRows.push([i]);
  }
  const places: { x: number; y: number }[] = [];
  let y = 0;
  for (const row of [...rows, ...bigRows]) {
    const tall = Math.max(...row.map((i) => sizes[i].h));
    const spare = (width - long(row)) / (row.length + 1);
    let x = spare;
    row.forEach((i, n) => {
      const inCell = !bigRows.includes(row);
      places[i] = { x: inCell ? n * (cell + GAP) + cell / 2 : x + sizes[i].w / 2, y: y + tall / 2 };
      x += sizes[i].w + GAP + spare;
    });
    y += tall + GAP;
  }
  return { places, w: width, h: y - GAP };
}

export const sheet: SkillsWay = async (stage) => {
  const { stickers, cuts, names, scale, w, h } = stage;
  const groups = leftToRight(stage);
  // as many px as each takes up in a big window, white edge and all
  const sizes = cuts.map((cut) => ({ w: (cut.left + cut.right) / scale, h: (cut.top + cut.bottom) / scale }));
  const all = stickers.map((_, i) => i);
  const laid = laidOut(sizes, groups.flatMap((g) => all.filter((i) => stickers[i].group === g)), (i) => stickers[i].group === groups[2]);
  const [wide, tall] = [laid.w + EDGE * 2, laid.h + HEAD + FOOT];
  /** px on the page to one of those */
  const k = Math.min(scale * 1.15, (h * TALL) / tall, (w * 0.4) / wide);
  const [left, top] = [Math.round(w * MIDDLE - (wide * k) / 2), Math.round(h * DOWN - (tall * k) / 2)];

  // row by row, a group at a time
  const order = groups.flatMap((g) => all.filter((i) => stickers[i].group === g).sort((a, b) => Math.round((laid.places[a].y - laid.places[b].y) / 40) || laid.places[a].x - laid.places[b].x));
  const goes = all.map((i) => {
    const n = order.indexOf(i);
    return FIRST + (n && SLOWLY - EVERY + n * EVERY + groups.indexOf(stickers[i].group) * BETWEEN);
  });
  // it's off as soon as the last of them's been picked up
  const slides = Math.max(...goes) + PEEL * 0.55;
  const away = w - left + 40;
  const middle = w / 2 - left - (wide * k) / 2;
  const slid = (t: number) => ({ x: middle * (1 - easeInOut(share(t, ASIDE, ASIDE + ASIDES))) + away * easeInOut(share(t, slides, slides + SLIDES)), y: (1 - arriving(share(t, 0, UP))) * (h - top + 30) });
  const leftEdge = (t: number) => left + slid(t).x;
  const trips = stickers.map((home, i) => {
    const off = goes[i] + (i === order[0] ? PEEL * 1.7 : PEEL);
    const clear = pastBy(leftEdge, home.x + cuts[i].right + 8, 0, slides + SLIDES);
    return { go: goes[i], off, land: Math.max(off + TOSS, clear), corner: 42, high: underTitle(stage, home.y, top + (HEAD + laid.places[i].y) * k) };
  });
  const lasts = Math.max(...trips.map((trip) => trip.land), slides + SLIDES) + 40;

  // (each is where the middle of its shape's in the middle of its place)
  const printed: Printed[] = cuts.map((cut, i) => ({
    cut,
    x: (EDGE + laid.places[i].x) * k - ((cut.right - cut.left) / 2) * (k / scale),
    y: (HEAD + laid.places[i].y) * k - ((cut.bottom - cut.top) / 2) * (k / scale),
    size: k / scale,
  }));
  const el = await drawSheet(printed, wide * k, tall * k, k, `${stickers.length} stickers`);
  el.style.translate = `${left}px ${top}px`;

  return {
    opens: UP,
    lasts,
    named: names.map(({ x, w: long }, g) =>
      Math.max(Math.min(...trips.filter((_, i) => stickers[i].group === g).map((trip) => trip.land)) - 120, pastBy(leftEdge, x + long / 2 + 6, 0, slides + SLIDES)),
    ),
    at: (t) =>
      stickers.map((home, i) => {
        const from = (at: number): Spot => {
          const { x, y } = slid(at);
          return { x: left + printed[i].x + x, y: top + printed[i].y + y, turn: 0, size: printed[i].size, over: 0, lift: 0 };
        };
        return along(trips[i], from, home, t);
      }),
    thing: { el, at: slid },
  };
};

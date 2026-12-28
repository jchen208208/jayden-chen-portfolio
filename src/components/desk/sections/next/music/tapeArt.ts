import { Easel } from "../easel";
import { turnOf } from "./disc";

/**
 * A cassette and the case it's come out of, side by side (one over the other in a
 * window that's tall). Only what they look like and where they go: what moves them
 * is in `winding.ts`.
 */

export type Box = { x: number; y: number; w: number; h: number };
/** where everything is, in art px */
export type Tape = {
  /** how big an art px of the drawing is */
  k: number;
  case: Box;
  /** the paper in the case, and how much of its left side's folded into the spine */
  card: Box;
  spine: number;
  /** the songs' rows on it: the first one's top, and how tall each is */
  rows: { y: number; h: number };
  shell: Box;
  /** what's stuck on the shell */
  label: Box;
  /** what the reels are seen through */
  glass: Box;
  /** the reels: their middles, and how big they are empty and full */
  hubs: readonly [number, number];
  hubY: number;
  least: number;
  most: number;
};

/** each at its own size, and how far apart they are */
const CASE = { w: 164, h: 256 };
const SHELL = { w: 236, h: 150 };
const GAP = 20;
/** how many songs there's room for on the card */
const ROWS = 6;

/** laid out on `across` by `down` art px */
export function tapeIn(across: number, down: number): Tape {
  const tall = across < down * 0.75;
  const [wide, high] = tall ? [SHELL.w, SHELL.h + GAP + CASE.h] : [CASE.w + GAP + SHELL.w, CASE.h];
  const k = Math.min((across * 0.88) / wide, (down * 0.85) / high);
  const of = (n: number) => Math.round(n * k);
  const [left, top] = [(across - wide * k) / 2, (down - high * k) / 2 - (tall ? 0 : 3 * k)];
  const at = (x: number, y: number, { w, h }: { w: number; h: number }): Box => ({ x: Math.round(left + x * k), y: Math.round(top + y * k), w: of(w), h: of(h) });
  const box = tall ? at((SHELL.w - CASE.w) / 2, SHELL.h + GAP, CASE) : at(0, 0, CASE);
  const shell = tall ? at(0, 0, SHELL) : at(CASE.w + GAP, (CASE.h - SHELL.h) / 2, SHELL);
  const card = { x: box.x + 3, y: box.y + of(6), w: box.w - 3 - of(7), h: box.h - of(12) };
  const row = Math.floor((card.h - of(14)) / ROWS);
  const mid = shell.x + shell.w / 2;
  const glass = { x: Math.round(mid - 74 * k), y: shell.y + of(57), w: of(148), h: of(42) };
  return {
    k,
    case: box,
    card,
    spine: of(14),
    rows: { y: card.y + Math.round((card.h - row * ROWS) / 2), h: row },
    shell,
    label: { x: shell.x + of(13), y: shell.y + of(9), w: shell.w - of(13) * 2, h: of(105) },
    glass,
    hubs: [Math.round(mid - 48 * k), Math.round(mid + 48 * k)],
    hubY: glass.y + Math.round(glass.h / 2),
    least: 17 * k,
    most: 43 * k,
  };
}

/** how big a reel is that's `full` of the tape, 0 to 1 */
export const reelOf = ({ least, most }: Tape, full: number) => Math.sqrt(least ** 2 + full * (most ** 2 - least ** 2));

/** how big the middle of a reel is, that the tape's wound round */
const HUB = 13;

/** some tape, wound up: `r` across from its middle. `within`: only what's in some
 *  box of it. `round`: how far round its first turn it's got, in turns */
export function wound(easel: Easel, cx: number, cy: number, r: number, k: number, { within, round = 1 }: { within?: Box; round?: number } = {}) {
  const hub = HUB * k + 2;
  const [l, t] = [Math.max(within?.x ?? -Infinity, Math.floor(cx - r - 1)), Math.max(within?.y ?? -Infinity, Math.floor(cy - r - 1))];
  const [right, foot] = [Math.min(within ? within.x + within.w : Infinity, Math.ceil(cx + r + 1)), Math.min(within ? within.y + within.h : Infinity, Math.ceil(cy + r + 1))];
  easel.shape(l, t, right - l, foot - t, (i, j) => {
    const [dx, dy] = [i + 0.5 - cx, j + 0.5 - cy];
    const d = Math.hypot(dx, dy);
    if (d > r || d <= hub) return;
    if (round < 1 && turnOf(dx, dy) > round) return;
    // the last of it's bright. Under that it's tight: a turn shows here and
    // there, and there's a sheen on it
    if (d > r - 1.4) return "x";
    const sheen = Math.abs(Math.cos(Math.atan2(dy, dx) + 2.3));
    if (Math.floor(d) % 4 === 0) return "s";
    return sheen > 0.93 || (sheen > 0.86 && Easel.dots(i, j, 0.5)) ? "y" : "z";
  });
}

/** the middle of a reel, turned `angle` */
export function hub(easel: Easel, cx: number, cy: number, angle: number, k: number) {
  const r = HUB * k;
  easel.shape(cx - r - 3, cy - r - 3, r * 2 + 7, r * 2 + 7, (i, j) => {
    const [dx, dy] = [i + 0.5 - cx, j + 0.5 - cy];
    const d = Math.hypot(dx, dy);
    if (d > r + 2) return;
    if (d > r) return "k";
    if (d > r - 1.2) return dx + dy < 0 ? "a" : "m";
    // six teeth, for what turns it
    const turn = ((((Math.atan2(dy, dx) - angle) / (Math.PI / 3)) % 1) + 1) % 1;
    return d > r * 0.6 && (d > r * 0.8 || turn < 0.18 || turn > 0.82) ? (dx + dy < 0 ? "a" : "m") : "0";
  });
}

/** the case, with nothing in it */
export function casing(easel: Easel, { case: { x, y, w, h } }: Tape) {
  easel.shape(x, y, w, h, (i, j) => {
    const [dx, dy] = [Math.min(i - x, x + w - 1 - i), Math.min(j - y, y + h - 1 - j)];
    if (dx + dy < 2) return;
    const lit = i - x === 0 || j - y === 0 || (dx + dy === 2 && i < x + w / 2 && j < y + h / 2);
    if (dx === 0 || dy === 0 || dx + dy === 2) return lit ? "a" : "b";
    return "k";
  });
}

/** the paper that goes in it, by its top left: a spine, and a line to each song */
export function paper(easel: Easel, { k, card: { y: top, w, h }, spine, rows }: Tape, x: number, y: number) {
  const stripe = Math.max(2, Math.round(3 * k));
  const edge = x + Math.round(3 * k);
  easel.box(x, y, w, h, "4", "c", "3");
  easel.rect(edge, y, stripe, h, "y").rect(edge + stripe + 1, y, 1, h, "z");
  easel.rect(x + spine - 2, y, 1, h, "k").rect(x + spine - 1, y, 1, h, "c");
  for (let n = 1; n < ROWS; n++) easel.rect(x + spine + Math.round(7 * k), y + rows.y - top + rows.h * n, w - spine - Math.round(14 * k), 1, "c");
}

/** the light on its lid, and what that's hung on: over the card */
export function lid(easel: Easel, { k, case: box, card }: Tape) {
  const of = (n: number) => Math.round(n * k);
  for (let j = box.y + 2; j < box.y + box.h - 2; j++)
    for (let i = card.x; i < box.x + box.w - 2; i++) {
      const at = i - card.x + (j - box.y) * 0.5;
      if ((at > of(178) && at < of(200)) || (at > of(207) && at < of(212))) easel.wash(i, j, "a", 0.07);
    }
  for (const y of [box.y + of(20), box.y + box.h - of(20) - of(16)]) easel.box(box.x + box.w - 3, y, 3, of(16), "b", "a", "k");
}

const A = ["..XXXX..", ".XXXXXX.", "XXX..XXX", "XX....XX", "XX....XX", "XXXXXXXX", "XXXXXXXX", "XX....XX", "XX....XX", "XX....XX", "XX....XX"];

const SIXTY = [".XXXXX...XXXXX.", "XXXXXXX.XXXXXXX", "XX...XX.XX...XX", "XX......XX...XX", "XXXXXX..XX...XX", "XXXXXXX.XX...XX", "XX...XX.XX...XX", "XX...XX.XX...XX", "XX...XX.XX...XX", "XXXXXXX.XXXXXXX", ".XXXXX...XXXXX."];

/** the shell, with its label and its holes. Its window's left empty, for the
 *  reels to be seen through */
export function shell(easel: Easel, at: Tape) {
  const { k, shell: body, label, glass } = at;
  const of = (n: number) => Math.round(n * k);
  const { x, y, w, h } = body;
  const cut = of(4);
  easel.shape(x, y, w, h, (i, j) => {
    const [dx, dy] = [Math.min(i - x, x + w - 1 - i), Math.min(j - y, y + h - 1 - j)];
    if (dx + dy < cut) return;
    const lit = i - x < w / 2 ? j - y < h / 2 || dx < dy : j - y < h / 2 && dy <= dx;
    if (dx === 0 || dy === 0 || dx + dy === cut) return lit ? "a" : "b";
    // (a step in from its edge)
    if (dx === 3 || dy === 3 || dx + dy === cut + 3) return dx < 3 || dy < 3 ? "c" : lit ? "e" : "b";
    return "c";
  });
  // the two bits that're snapped off to keep what's on it
  for (const tx of [x + of(16), x + w - of(16) - of(12)]) easel.rect(tx, y, of(12), 3, "k").rect(tx, y + 3, of(12), 1, "b");

  // what's stuck on it, and the lines to write on
  easel.shape(label.x, label.y, label.w, label.h, (i, j) => {
    const [dx, dy] = [Math.min(i - label.x, label.x + label.w - 1 - i), Math.min(j - label.y, label.y + label.h - 1 - j)];
    if (dx + dy < 3) return;
    return dy === 0 && j > label.y ? "c" : "k";
  });
  for (const n of [21, 40]) easel.rect(label.x + of(8), label.y + of(n), label.w - of(16), 1, "c");
  // two stripes of the light across its foot
  const foot = label.y + label.h;
  easel.rect(label.x, foot - of(8), label.w, 3, "y").rect(label.x, foot - of(8) + 4, label.w, 1, "z");

  // which side it is
  const mark = { x: Math.round((label.x + glass.x - 3) / 2) - 8, y: Math.round(at.hubY) - 9 };
  easel.rect(mark.x, mark.y, 16, 18, "x").art(A, mark.x + 4, mark.y + 4, { X: "s" });

  easel.art(SIXTY, Math.round((glass.x + glass.w + 3 + label.x + label.w) / 2) - 8, mark.y + 4, { X: "b" });

  // the window, with a lip round it
  easel.box(glass.x - 4, glass.y - 4, glass.w + 8, glass.h + 8, "c", "a", "b").box(glass.x - 1, glass.y - 1, glass.w + 2, glass.h + 2, "0", "k", "c");

  // the thick part along its foot
  const down = y + h;
  const deep = of(30);
  easel.shape(x + w * 0.13, down - deep, w * 0.74, deep, (i, j) => {
    const t = (j - down + deep) / deep;
    const d = w * (0.33 + t * 0.03) - Math.abs(i + 0.5 - x - w / 2);
    if (d <= 0) return;
    if (j === down - deep || (d < 1.2 && i < x + w / 2)) return "a";
    return d < 1.2 || j === down - 1 ? "b" : j === down - deep + 1 ? "b" : "c";
  });
  const hole = (cx: number, cy: number, size: number) =>
    easel.shape(cx - size - 1, cy - size - 1, size * 2 + 3, size * 2 + 3, (i, j) => {
      const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cy);
      return d < size && (d > size - 1.2 ? (i - cx + j - cy < 0 ? "k" : "a") : "0");
    });
  for (const side of [-1, 1]) {
    const mid = x + w / 2;
    hole(mid + side * 57 * k, down - of(17), 4.6 * k);
    easel.box(mid + side * 34 * k - of(3), down - of(20), of(6), of(6), "0", "k", "a");
  }
  // where the tape's got at, all along the foot, and the pad behind it
  const openings: [number, number][] = [[-57, 15], [0, 34], [57, 15]];
  for (const [mx, wide] of openings) {
    const [l, t] = [Math.round(x + w / 2 + (mx - wide / 2) * k), down - of(8)];
    easel.rect(l - 1, t - 1, of(wide) + 2, of(8) + 1, "b").rect(l, t, of(wide), of(8), "0");
    if (!mx) easel.rect(l + of(9), t + of(1), of(16), 1, "b").rect(l + of(11), t + of(1) + 1, of(12), down - 3 - t - of(1) - 1, "a");
    easel.rect(l, down - 3, of(wide), 2, "z").rect(l, down - 3, of(wide), 1, "y");
  }
  // ridges to hold it by
  for (const side of [0, 1])
    for (let n = 0; n < 3; n++) {
      const [l, t] = [side ? x + w - of(9) - of(14) : x + of(9), down - of(24) + n * of(5)];
      easel.rect(l, t, of(14), 1, "k").rect(l, t + 1, of(14), 1, "b");
    }

  // a screw at each corner
  const screws: [number, number][] = [[7, 8], [w / k - 8, 8], [7, SHELL.h - 9], [w / k - 8, SHELL.h - 9], [w / k / 2, SHELL.h - 21]];
  for (const [sx, sy] of screws) {
    const [cx, cy] = [Math.round(x + sx * k), Math.round(y + sy * k)];
    easel.shape(cx - 4, cy - 4, 9, 9, (i, j) => {
      const [dx, dy] = [i - cx, j - cy];
      const d = Math.hypot(dx, dy);
      if (d > 3.7) return;
      if (d > 2.9) return dx + dy < 0 ? "k" : "b";
      return dx === 0 || dy === 0 ? "k" : dx + dy < 0 ? "a" : "m";
    });
  }
}

/** the light on its window */
export function shine(easel: Easel, { k, glass: { x, y, w, h } }: Tape) {
  for (let j = y; j < y + h; j++)
    for (let i = x; i < x + w; i++) {
      const at = i - x + (j - y) * 0.8 - 82 * k;
      if ((at > 0 && at < 13 * k) || (at > 17 * k && at < 20 * k)) easel.wash(i, j, "a", 0.13);
    }
}

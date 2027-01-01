/** the other corner of the desk's room, a letter a pixel (`shapes.ts`): a loft bed, the
 *  arched nook under it, the stairs flowing down from it, and a window over those. The
 *  things in it are drawn in `things.ts` */
import { firelit, Grid, type Rows } from "../shapes";
import * as T from "./things";

/** the sheet: its left edge is the sign-off's */
export const SHEET = { w: 412, h: 159, floor: 155 } as const;
const F = SHEET.floor;
/** the bed: the row the top of its rail's on */
const BED = { w: 240, rail: 52 } as const;
/** what's open under it: an arch, its two corners `rx` by `ry` */
const NOOK = { x: 7, y: BED.rail + 12, w: BED.w - 14, rx: 40, ry: 28 } as const;
/** the stairs: how wide each is, the row its top's on, and how round its corner is */
const STEPS = { w: 43, tops: [76, 96, 115, 135], round: 10, fillet: 5 } as const;

export type Spot = { x: number; y: number; w: number; h: number };
/** the TV's glass */
export const GLASS: Spot = { x: 108, y: F - 86, w: 96, h: 56 };
/** the beanbag, and where the ghost's head's top left is when it's sat on that */
export const BAG: Spot = { x: 36, y: F - 36, w: 62, h: 36 };
export const SAT = { x: 61, y: F - 47 } as const;
/** and whoever's in bed: the point their feet are on, under the blanket */
export const ASLEEP = { x: 36, y: BED.rail - 6 } as const;
/** the window over the stairs: what's seen through it */
export const PANE: Spot = { x: 285, y: 8, w: 108, h: 58 };

/* ── the window ────────────────────────────────────────────────────────────── */

/** its frame, its sill, and a curtain tied back at each side */
function frame(g: Grid) {
  const { x, y, w, h } = PANE;
  g.box(x - 6, y - 6, w + 12, h + 12, "e", { lit: "a", dim: "b" });
  g.box(x - 2, y - 2, w + 4, h + 4, "c", { lit: "c", dim: "b" });
  g.clear((i, j) => i >= x && i < x + w && j >= y && j < y + h);
  g.box(x - 7, y + h + 4, w + 14, 5, "c", { lit: "a", dim: "b" }).rect(x - 5, y + h + 9, w + 10, 1, "k");
  // the rod, a knob on each end of it
  g.rect(x - 19, 1, w + 36, 1, "a").rect(x - 19, 2, w + 36, 1, "b");
  for (const end of [x - 21, x + w + 15]) g.put(end, 0, [".aa.", "ammb", "ammb", ".bb."]);
  curtain(g, x - 17, 1);
  curtain(g, x + w + 3, -1);
}
/** a curtain `T.CURTAIN` wide, from `x`, drawn in at its waist toward `way` */
function curtain(g: Grid, x: number, way: 1 | -1) {
  const { w, h, waist } = T.CURTAIN;
  for (let j = 3; j < h; j++) {
    // how much of it's left at this row: all of it at the top, least at the tie
    const pinch = Math.max(0, 1 - Math.abs(j - waist) / (j < waist ? 40 : 18)) ** 1.6;
    const wide = Math.round(w - pinch * (w - 6));
    for (let i = 0; i < wide; i++) {
      const col = way > 0 ? x + i : x + w - 1 - i;
      // its folds run with it, closer together where it's drawn in
      const fold = (i / wide) * 3 + 0.15;
      const part = fold - Math.floor(fold);
      g.set(col, j, i === wide - 1 || j === h - 1 ? "b" : i === 0 ? "c" : part < 0.22 ? "b" : part < 0.62 ? "c" : "e");
    }
    if (Math.abs(j - waist) < 2) for (let i = 0; i < wide + 1; i++) g.set(way > 0 ? x + i : x + w - 1 - i, j, j === waist - 1 ? "x" : "y");
  }
}
/** how far open its two halves go, a drawing each */
export const OPENS = 6;
/** the two halves of it, `open` of `OPENS` of the way in to the room: narrower the further
 *  round they are, and taller at the side that's come toward us */
export function sashes(open: number): Rows {
  const g = new Grid(SHEET.w, SHEET.h);
  const { x, y, w, h } = PANE;
  const turned = (open / OPENS) * 1.32;
  const wide = Math.max(7, Math.round((w / 2) * Math.cos(turned)));
  const near = Math.round(9 * Math.sin(turned));
  for (const way of [1, -1] as const)
    for (let i = 0; i < wide; i++) {
      const grow = Math.round((near * i) / wide);
      const [top, foot] = [y - grow, y + h - 1 + grow];
      const col = way > 0 ? x + i : x + w - 1 - i;
      const rail = Math.max(1, Math.round((4 * wide) / (w / 2)));
      const side = i < rail || i >= wide - rail;
      for (let j = top; j <= foot; j++) {
        const bar = j < top + 4 || j > foot - 4 || Math.abs(j - (top + foot) / 2) < 1.5;
        if (!side && !bar) continue;
        g.set(col, j, j === top || i === (way > 0 ? 0 : wide - 1) ? "a" : j === foot || i === (way > 0 ? wide - 1 : 0) ? "b" : "c");
      }
      // the handle
      if (i === wide - rail - 1 || i === wide - rail) for (let j = -3; j < 3; j++) g.set(col, Math.round((top + foot) / 2) + j + 6, "x");
    }
  return g.rows();
}

/* ── the bed ───────────────────────────────────────────────────────────────── */

/** the top of the duvet, from the head of the bed to where it ends: places by hand, eased
 *  between, so it lies in one soft line */
const DRAPE: readonly (readonly [number, number])[] = [[9, 44], [17, 39], [28, 36], [46, 36], [60, 38], [76, 41], [94, 39], [110, 37], [126, 40], [144, 43], [162, 42], [180, 39], [196, 40], [208, 45]];
const [FROM, TO] = [DRAPE[0][0], DRAPE.at(-1)![0]];
const TUCK = (x: number) => {
  const i = Math.max(0, DRAPE.findIndex(([at]) => at > x) - 1);
  const [[x0, y0], [x1, y1]] = [DRAPE[i], DRAPE[i + 1] ?? DRAPE[i]];
  const t = x1 > x0 ? (x - x0) / (x1 - x0) : 0;
  return Math.round(y0 + (y1 - y0) * (t * t * (3 - 2 * t)));
};
/** whether there's bed at (`x`, `y`): what goes through it can't be seen in there */
export const solid = (x: number, y: number) => x >= 0 && x < BED.w && y >= (x >= FROM && x < TO ? TUCK(Math.floor(x)) : BED.rail - 8) && y < NOOK.y;

/** how far down the top of the nook is in column `i` */
const archTop = (i: number) => {
  const { x, y, w, rx, ry } = NOOK;
  const d = Math.max(x + rx - i - 0.5, i + 0.5 - (x + w - rx), 0);
  return y + ry * (1 - Math.sqrt(Math.max(0, 1 - (d / rx) ** 2)));
};
const inNook = (i: number, j: number) => i >= NOOK.x && i < NOOK.x + NOOK.w && j < F && j + 0.5 >= archTop(i);
/** places along one of the arch's corners, from where it leaves the side to the top */
const CORNER = Array.from({ length: 90 }, (_, n) => {
  const a = (n / 89) * (Math.PI / 2);
  return [NOOK.rx * (1 - Math.cos(a)), NOOK.ry * (1 - Math.sin(a))] as const;
});
/** how far (`i`, `j`) of the nook is from its edge, over or to the side of it */
function fromArch(i: number, j: number) {
  const { x, y, w, rx, ry } = NOOK;
  const u = Math.min(i + 0.5 - x, x + w - i - 0.5);
  const v = j + 0.5 - y;
  if (u >= rx) return v;
  if (v >= ry) return u;
  let near = Infinity;
  for (const [a, b] of CORNER) near = Math.min(near, (u - a) ** 2 + (v - b) ** 2);
  return Math.sqrt(near);
}

/** a post, its rings and the knob on it */
function post(g: Grid, x: number, top: number) {
  g.box(x, top, 7, F - top, "e", { lit: "b", dim: "c" });
  for (const y of [top + 2, top + 5, F - 10]) g.box(x - 1, y, 9, 2, "c", { lit: "a", dim: "b" });
  g.put(x - 1, top - 8, ["...aaa...", "..ammmb..", ".ammmmmb.", ".ammmmmb.", ".ammmmmb.", "..ammmb..", "...bbb...", "..aaaaa.."]);
}

function bed(g: Grid) {
  const { w, rail } = BED;
  post(g, 0, rail - 24);
  post(g, w - 7, rail - 12);
  // the mattress, piped along the top
  g.box(7, rail - 8, w - 14, 9, "c", { lit: "m", dim: "b", cut: 1 }).rect(9, rail - 5, w - 18, 1, "b");
  // the board along the front, and the arch cut out of it
  g.shape((i, j) => i >= 6 && i < w - 6 && j >= rail && j < NOOK.y + NOOK.ry && !inNook(i, j), "e", "a", "c");
  g.rect(8, rail + 2, w - 16, 1, "c");
  // a moulding that runs round with the arch
  for (let j = rail + 4; j < NOOK.y + NOOK.ry; j++)
    for (let i = NOOK.x; i < NOOK.x + NOOK.w; i++) {
      if (inNook(i, j)) continue;
      if (inNook(i, j + 4) || inNook(i - 3, j + 2) || inNook(i + 3, j + 2)) {
        if (!(inNook(i, j + 3) || inNook(i - 2, j + 1) || inNook(i + 2, j + 1))) g.set(i, j, "b");
      }
    }
  for (const bolt of [10, w - 14]) g.put(bolt, rail + 5, [".aa.", "abbk", "abbk", ".kk."]);
}

/** the back wall of the nook: slats of wood */
function slats(g: Grid) {
  for (let i = NOOK.x; i < NOOK.x + NOOK.w; i++) {
    const across = (i - NOOK.x) % 8;
    for (let j = Math.floor(archTop(i)); j < F; j++) if (inNook(i, j)) g.set(i, j, across === 0 ? "c" : across < 5 ? "e" : "k");
  }
}

/** the strip of light round the inside of the arch: even bands, each darker than the one
 *  before, dying away down the sides */
const GLOW = [[1, "v"], [2, "x"], [3, "y"], [4, "q"], [5.5, "o"]] as const;
function arch(g: Grid) {
  const low = NOOK.y + NOOK.ry;
  for (let j = NOOK.y; j < low + 26; j++)
    for (let i = NOOK.x; i < NOOK.x + NOOK.w; i++) {
      if (!inNook(i, j)) continue;
      const d = fromArch(i, j);
      const at = GLOW.findIndex(([to]) => d < to);
      if (at < 0) continue;
      const l = GLOW[at + Math.floor(Math.max(0, j - low + 4) / 6)]?.[1];
      if (l) g.set(i, j, l);
    }
}

/** the duvet, its top turned down at the head, with the folds it lies in */
function duvet(g: Grid) {
  const hem = (i: number) => BED.rail + 4 + Math.round(1.6 * Math.sin(i / 11) + 0.7 * Math.sin(i / 5));
  const foot = (i: number) => hem(i) - Math.max(0, 3 - Math.min(i - FROM, TO - 1 - i));
  const within = (i: number, j: number) => i >= FROM && i < TO && j >= TUCK(i) && j <= foot(i);
  for (let i = FROM; i < TO; i++) {
    const [top, low] = [TUCK(i), foot(i)];
    for (let j = top; j <= low; j++) {
      const down = j - top;
      // turned down at the head of it
      const cuff = i < 70 ? 7 - Math.max(0, i - 63) : 0;
      let l = down === 0 ? "a" : down < 4 ? "m" : low - j < 1 ? "c" : low - j < 4 ? "d" : "b";
      if (cuff > 1 && down > 0 && down <= cuff) l = down === cuff ? "c" : down === 1 ? "a" : "m";
      g.set(i, j, i === FROM ? "a" : i === TO - 1 ? "c" : l);
    }
    g.set(i, low + 1, "k");
  }
  // folds: deepest in the middle of each, with the light caught just over it
  for (const [x0, y0, x1, y1, sag] of T.FOLDS) {
    const steps = Math.abs(x1 - x0) * 2;
    for (let n = 0; n <= steps; n++) {
      const t = n / steps;
      const [i, j] = [Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t + sag * Math.sin(Math.PI * t))];
      const deep = Math.round(2 * Math.sin(Math.PI * t));
      for (let d = 0; d <= deep; d++) if (within(i, j + d + 1)) g.set(i, j + d, d === deep && deep > 1 ? "c" : "d");
      if (deep && within(i, j - 2)) g.set(i, j - 1, "m");
    }
  }
}

/** a knitted throw on the end of it, hanging over the side: its folds run down it, with two
 *  bands across and a fringe */
function throwOver(g: Grid) {
  const [x, w] = [116, 34];
  for (let i = 0; i < w; i++) {
    const end = Math.min(i, w - 1 - i);
    const top = TUCK(x + i) - 1 + Math.max(0, 2 - end);
    const low = BED.rail + 9 + Math.round(1.4 * Math.sin(i / 3.4));
    for (let j = top; j <= low; j++) {
      const fold = (i + Math.floor((j - top) / 5)) % 11;
      const band = low - j === 3 || low - j === 6;
      let l = fold < 3 ? "y" : fold < 8 ? "z" : "q";
      if (band) l = fold < 3 ? "w" : fold < 8 ? "x" : "y";
      g.set(x + i, j, j === top ? "y" : end === 0 || j === low ? "q" : l);
    }
    if (i % 3 !== 2) g.rect(x + i, low + 1, 1, 2, "z").set(x + i, low + 3, i % 3 ? "q" : ".");
  }
}

/* ── the stairs ────────────────────────────────────────────────────────────── */

/** whether the stairs are at (`i`, `j`): their corners are round, and so is where each
 *  comes down to the next */
function stair(i: number, j: number) {
  const { w, tops, round, fillet } = STEPS;
  if (i < BED.w || i >= SHEET.w || j >= F) return false;
  const n = Math.floor((i - BED.w) / w);
  const [left, right, top, X, Y] = [BED.w + n * w, BED.w + (n + 1) * w, tops[n], i + 0.5, j + 0.5];
  if (Y >= top) return X <= right - round || Y >= top + round || Math.hypot(X - (right - round), Y - (top + round)) <= round;
  return n > 0 && X < left + fillet && Y > top - fillet && Math.hypot(X - (left + fillet), Y - (top - fillet)) >= fillet;
}
/** how far in from their top, or the side that's away from the bed, each pixel is */
const IN = Array.from({ length: 7 }, (_, dx) => Array.from({ length: 7 }, (_, dy) => [dx, -dy, Math.hypot(dx, dy)] as const)).flat().sort((a, b) => a[2] - b[2]);

/** one long board flowing down over all of them with a light under it, and an arched
 *  cupboard in each, with what's kept there */
function stairs(g: Grid) {
  const { w, tops } = STEPS;
  for (let j = tops[0]; j < F; j++)
    for (let i = BED.w; i < SHEET.w; i++) {
      if (!stair(i, j)) continue;
      const deep = IN.find(([dx, dy]) => !stair(i + dx, j + dy))?.[2] ?? 9;
      if (deep <= 5.4) g.set(i, j, deep <= 1 ? "a" : deep <= 2.3 ? "m" : deep <= 4.2 ? "b" : "c");
      else g.set(i, j, (i - BED.w) % w === 0 && i > BED.w ? "k" : i === BED.w ? "b" : "e");
    }
  // the light under the board, on each step's top
  for (let i = BED.w; i < SHEET.w; i++)
    for (let j = tops[0]; j < F; j++) {
      if (!stair(i, j)) continue;
      let up = 1;
      while (up < 14 && stair(i, j - up)) up++;
      const l = up === 7 ? "v" : up === 8 ? "x" : up === 9 ? "y" : up === 10 ? "q" : up === 11 ? "o" : undefined;
      if (l && (IN.find(([dx, dy]) => !stair(i + dx, j + dy))?.[2] ?? 9) > 5.4) g.set(i, j, l);
    }

  // the wardrobe: a rail, what's hung on it, and shoes on a shelf under
  const a = BED.w + 4;
  niche(g, a, 91, 35, F - 95, 16);
  g.rect(a + 2, 106, 31, 1, "a").rect(a + 2, 107, 31, 1, "b");
  g.put(a + 2, 104, T.JACKET).put(a + 11, 104, T.TEE).put(a + 21, 104, T.HOODIE);
  g.box(a + 1, 136, 33, 3, "c", { lit: "a", dim: "b" });
  g.put(a + 18, 131, T.CAP);
  g.put(a + 3, 141, T.SNEAKER).put(a + 19, 141, T.SNEAKER);

  // tennis: a racket, a can of balls, and one that's out
  const b = BED.w + w + 4;
  niche(g, b, 110, 35, F - 114, 12);
  T.racket(g, b + 12, 110);
  g.put(b + 22, 133, T.CAN).put(b + 2, 144, T.BALL);

  // books, and a globe
  const c = BED.w + w * 2 + 4;
  niche(g, c, 129, 35, F - 133, 7);
  g.put(c + 2, 134, T.BOOKS).put(c + 22, 136, T.GLOBE);

  // the last one's too low for more than a drawer, so a plant's stood on it
  const d = BED.w + w * 3 + 5;
  g.box(d, 147, 32, 6, "c", { lit: "a", dim: "b" }).rect(d + 12, 149, 8, 2, "k").rect(d + 12, 149, 8, 1, "a");
  g.put(d + 17, tops[3] - 16, T.CACTUS);
}
/** an arched opening in a step, framed, with a little light at the top of it */
function niche(g: Grid, x: number, y: number, w: number, h: number, r: number) {
  const opening = (grow: number) => (i: number, j: number) => {
    const [X, Y, l, t, rr] = [i + 0.5, j + 0.5, x - grow, y - grow, r + grow];
    const [wide, tall] = [w + grow * 2, h + grow * 2];
    if (X < l || X > l + wide || Y < t || Y > t + tall) return false;
    const cx = Math.min(Math.max(X, l + rr), l + wide - rr);
    return Y >= t + rr || Math.hypot(X - cx, Y - (t + rr)) <= rr;
  };
  g.shape(opening(2), "c", "a", "b").shape(opening(0), "k", "k", "c");
  g.tint(opening(0), (i, j) => (j - y < 3 && Math.abs(i + 0.5 - x - w / 2) < w / 4 - (j - y) ? (j === y + 1 ? "q" : "o") : undefined));
}

/* ── what's in the nook ────────────────────────────────────────────────────── */

/** the wall behind the beanbag: a lamp, a picture, and a shelf with a plant on it */
function wall(g: Grid) {
  // the lamp, and what it stands on
  g.put(15, 85, T.SHADE);
  g.rect(21, 96, 1, F - 99, "a").rect(22, 96, 1, F - 99, "b").box(16, F - 3, 12, 3, "c", { lit: "a", dim: "b" });

  g.put(32, 76, T.POSTER);

  // the shelf, on two brackets
  g.box(62, 93, 40, 3, "c", { lit: "a", dim: "b" });
  for (const x of [68, 95]) g.put(x, 96, ["bbb", "bb.", "b.."]);
  g.put(63, 80, T.VINE).put(79, 81, T.PHOTO).put(91, 82, T.CUP);
}

/** the beanbag, `down` px of it gone under whoever's landed on it */
export function beanbag(down = 0): Rows {
  const { w, h } = BAG;
  const g = new Grid(w, h, 0, 4);
  const [tall, wide] = [h - down, w + down];
  const shape = (i: number, j: number) => {
    const [u, v] = [(i + 0.5 + down / 2) / wide, (h - j - 0.5) / tall];
    if (u < 0 || u > 1 || v < 0) return false;
    // fat at the bottom, up to a shoulder at the back, and a seat in front of that
    const back = 1 - Math.abs((u - 0.27) / 0.36) ** 2.6;
    const seat = 0.62 * (1 - Math.abs((u - 0.55) / 0.46) ** 4);
    const side = v < 0.3 ? 0.06 * (1 - v / 0.3) ** 2 : 0;
    return v <= Math.max(back, seat) && u > side && u < 1 - side;
  };
  g.shape(shape, "c", "a", "b");
  // its seams, running down from the top
  for (const [top, lean] of [[0.24, -0.1], [0.34, 0.16], [0.44, 0.42]] as const)
    for (let t = 0.12; t < 1; t += 0.01) {
      const [i, j] = [Math.round(wide * (top + lean * t ** 1.5) - down / 2), Math.round(h - tall * (1 - t))];
      if (shape(i, j) && shape(i + 2, j) && shape(i - 2, j) && shape(i, j - 2)) g.set(i, j, "e");
    }
  // a fold where it's sat on
  for (let i = 0; i < w * 0.34; i++) g.set(Math.round(w * 0.46 + i), Math.round(h - tall * 0.44 + Math.sin(i / 5) * 1.4), "e");
  return g.rows();
}

/** the TV, and the long low stand under it with everything that's on and in that */
function television(g: Grid) {
  const { x, y, w, h } = GLASS;
  const [left, wide, top] = [102, 128, F - 17];
  // the stand, its two open shelves and its legs
  g.box(left, top, wide, 13, "e", { lit: "a", dim: "b", cut: 1 }).rect(left + 1, top + 2, wide - 2, 1, "c");
  for (const leg of [left + 5, left + wide - 9]) g.put(leg, F - 4, ["abbb", ".bbc", ".bbc", ".bc."]);
  g.box(left + 4, top + 4, 58, 7, "k", { lit: "k", dim: "c" });
  g.box(left + 66, top + 4, 58, 7, "k", { lit: "k", dim: "c" });
  g.put(left + 7, top + 4, T.GAMES).put(left + 46, top + 6, T.PAD);
  g.put(left + 74, top + 4, T.HEADPHONES).put(left + 101, top + 5, T.BASKET);
  // on it: a controller, a speaker bar, the console, and a plant at the end
  g.put(left + 6, top - 7, T.CONTROLLER);
  g.box(x + 16, top - 5, w - 38, 5, "c", { lit: "a", dim: "b", cut: 1 });
  for (let i = x + 20; i < x + w - 26; i += 2) g.set(i, top - 3, "k");
  g.put(x + w - 16, top - 7, T.CONSOLE);
  g.put(left + wide - 20, top - 30, T.PLANT);
  // the set, hung on the slats
  g.box(x - 3, y - 3, w + 6, h + 6, "e", { cut: 1 });
  g.box(x - 1, y - 1, w + 2, h + 2, "k", { lit: "k", dim: "c" });
  g.rect(x, y, w, h, "s");
}

/** the ghost's popcorn: in its hand, from `SAT` */
export const CORN_AT = { x: SAT.x + 19, y: SAT.y + 8 } as const;
export const popcorn = (): Rows => ["..nn.nv..", ".nvnnnvn.", "nnvnvnnvn", "axxaaxxaa", "axxaaxxab", "axxaaxxab", ".xxaaxxb.", ".xxaaxxb.", ".xxaaxxb."];

type Room = {
  /** what's behind whoever's in bed and the ghost, and in front of them */
  back: Rows;
  front: Rows;
};

export function corner(): Room {
  const back = new Grid(SHEET.w, SHEET.h);
  frame(back);
  slats(back);
  arch(back);
  wall(back);
  bed(back);
  back.put(8, BED.rail - 30, T.PILLOW);
  stairs(back);
  television(back);
  // what's on the bed, over whoever's in it
  const front = new Grid(SHEET.w, SHEET.h);
  duvet(front);
  throwOver(front);
  front.put(204, BED.rail - 30, T.CUSHION).put(188, BED.rail - 24, T.BOLSTER).put(163, BED.rail - 35, T.TEDDY);
  return { back: back.rows(), front: front.rows() };
}

/** lit by the TV, for what faces it in the nook: `rows`, their top left at (`x`, `y`) */
export const byTheTV = (rows: Rows, x: number, y: number) =>
  firelit(rows, GLASS.x + GLASS.w / 2 - x, GLASS.y + GLASS.h / 2 - y, [["x", 64], ["y", 92], ["z", 120]], "ab");

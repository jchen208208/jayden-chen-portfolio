import type { Easel } from "../easel";

/**
 * A crate of records, seen straight on. Only what it looks like and where it goes:
 * what moves it is in `flipping.ts`.
 */

/** where everything is, in art px */
export type Crate = {
  /** how big an art px of the drawing is */
  k: number;
  /** in a window that's tall what's said of a record is over it, not beside it */
  tall: boolean;
  /** the crate, and the top of its front */
  x: number;
  w: number;
  lip: number;
  foot: number;
  /** a sleeve: where the one in front is, and how big they are */
  sleeve: { x: number; y: number; size: number };
  /** one's top edge to the next's, in the pile behind it and in the one that's been
   *  gone through */
  behind: number;
  done: number;
  /** the record that's out of it: its middle, how big, and how far it's come */
  record: { x: number; y: number; r: number; out: number };
};

const SLEEVE = 176;
/** how much of one's down behind the crate's front, and how tall that is */
const DEEP = 12;
const FRONT = 74;
const POST = 13;
const CRATE = SLEEVE + (POST + 5) * 2;
const [BEHIND, DONE] = [4, 3];
const MANY = 6;
const RECORD = 80;
const OUT = 118;
/** what's said of it, beside it */
const WORDS = 118;

/** laid out on `across` by `down` art px */
export function crateIn(across: number, down: number): Crate {
  const tall = across < down * 0.75;
  const high = BEHIND * (MANY - 1) + SLEEVE - DEEP + FRONT;
  const [left, right] = [CRATE / 2 + (tall ? 0 : WORDS), OUT + RECORD];
  const k = Math.min((across * 0.92) / (left + right), (down * 0.86) / high);
  const of = (n: number) => Math.round(n * k);
  const mid = Math.round((across + (left - right) * k) / 2);
  const top = Math.round((down - high * k) / 2 + (tall ? 30 * k : -2 * k));
  const size = of(SLEEVE);
  const y = top + of(BEHIND * (MANY - 1));
  const lip = y + size - of(DEEP);
  const w = of(CRATE);
  return {
    k,
    tall,
    x: mid - Math.round(w / 2),
    w,
    lip,
    foot: lip + of(FRONT),
    sleeve: { x: mid - Math.round(size / 2), y, size },
    behind: of(BEHIND),
    done: of(DONE),
    record: { x: mid + of(OUT), y: lip - of(RECORD + 3), r: RECORD * k, out: of(OUT) },
  };
}

/** the inside of it, behind the records */
export function inside(easel: Easel, { k, x, w, lip }: Crate, y = 0) {
  const of = (n: number) => Math.round(n * k);
  easel.box(x + of(3), lip - of(7) + y, w - of(6), of(12), "1", "b", "k").rect(x + of(3), lip - of(6) + y, w - of(6), 1, "e");
}

/** a knot, and the grain going round it */
function knot(easel: Easel, cx: number, cy: number) {
  easel.rect(cx - 3, cy - 1, 6, 1, "k").rect(cx - 4, cy, 1, 2, "k").rect(cx + 3, cy, 1, 2, "k").rect(cx - 3, cy + 2, 6, 1, "k").rect(cx - 1, cy, 2, 2, "k");
}

/** its front: slats, nailed to a post at each end */
export function front(easel: Easel, { k, x, w, lip, foot }: Crate, y = 0) {
  const of = (n: number) => Math.round(n * k);
  const gap = Math.max(2, of(3));
  const each = (foot - lip - gap * 2) / 3;
  const slats = [0, 1, 2].map((n) => ({ y: Math.round(lip + n * (each + gap)) + y, h: Math.round(each) }));
  easel.rect(x + of(4), lip + y, w - of(8), foot - lip - 1, "0");
  slats.forEach((slat, n) => {
    easel.box(x, slat.y, w, slat.h, "e", "a", "k").rect(x + 1, slat.y + 1, w - 2, 1, "c");
    // the grain: a few long lines of it that stop and start
    for (let line = 0; line < 3; line++) {
      const at = slat.y + Math.round((slat.h * (line + 1)) / 4) + 1;
      for (let i = x + of(POST) + 3; i < x + w - of(POST) - 3; i++) if ((i - x + n * 83 + line * 47) % 97 < 58 - line * 9) easel.set(i, at + (Math.sin((i - x) / 23 + n * 2 + line) > 0.62 ? 1 : 0), "c");
    }
  });
  knot(easel, x + w - of(POST) - of(26), slats[0].y + Math.round(slats[0].h * 0.6));
  knot(easel, x + of(POST) + of(20), slats[2].y + Math.round(slats[2].h * 0.45));
  // the hole it's lifted by
  const hole = { x: Math.round(x + w / 2) - of(22), y: slats[0].y + Math.round(slats[0].h / 2) - of(4), w: of(44), h: of(9) };
  easel.rect(hole.x + 1, hole.y - 1, hole.w - 2, hole.h + 2, "b").rect(hole.x - 1, hole.y + 1, hole.w + 2, hole.h - 2, "b");
  easel.rect(hole.x + 1, hole.y, hole.w - 2, hole.h, "0").rect(hole.x, hole.y + 1, hole.w, hole.h - 2, "0").rect(hole.x + 2, hole.y, hole.w - 4, 1, "k");
  for (const side of [x, x + w - of(POST)]) {
    easel.box(side, lip + y, of(POST), foot - lip, "c", "a", "k").rect(side + 1, lip + 1 + y, of(POST) - 2, 1, "b");
    for (const slat of slats)
      for (const [i, j] of [[4, 0.28], [of(POST) / k - 5, 0.7]]) {
        const [nx, ny] = [side + of(i) - 1, slat.y + Math.round(slat.h * j) - 1];
        easel.rect(nx, ny, 3, 3, "k").rect(nx, ny, 2, 2, "a");
      }
  }
}

/** a sleeve, by where its top left would be if it were stood up: `tall` of it's
 *  seen from its foot up, and `wide` of it from its middle out. `face`: its cover, a
 *  `size` each way, with `dark` of the light off it */
export function sleeve(easel: Easel, x: number, y: number, size: number, face: Uint32Array | undefined, { dark = 0, tall = 1, wide = 1, upTo = Infinity }: { dark?: number; tall?: number; wide?: number; upTo?: number } = {}) {
  const [w, h] = [Math.round(size * wide), Math.round(size * tall)];
  if (w < 1 || h < 1) return;
  const [l, t] = [Math.round(x + (size - w) / 2), Math.round(y + size - h)];
  const lit = 1 - dark;
  const foot = Math.min(h, upTo - t);
  for (let j = 1; j < foot; j++) {
    const row = Math.min(size - 1, Math.floor((j / h) * size)) * size;
    for (let i = 1; i < w - 1; i++) {
      const c = face ? face[row + Math.floor((i / w) * size)] : 0xff2b2626;
      easel.put(l + i, t + j, lit >= 1 ? c : ((255 << 24) | (Math.round(((c >> 16) & 255) * lit) << 16) | (Math.round(((c >> 8) & 255) * lit) << 8) | Math.round((c & 255) * lit)) >>> 0);
    }
  }
  const rim = dark < 0.3 ? "a" : dark < 0.6 ? "m" : "b";
  easel.rect(l, t, w, 1, rim).rect(l, t, 1, foot, rim).rect(l + w - 1, t + 1, 1, foot - 1, dark < 0.3 ? "b" : "c");
}

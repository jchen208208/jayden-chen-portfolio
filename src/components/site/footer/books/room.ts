/**
 * What's at the two ends of the shelf, drawn like the books on it (`art.ts`):
 * the hexagons on the wall at its right, what there could be at its left, and
 * the books that run on out of the window past them.
 */

import { Grid } from "@/components/desk/pixel/grid";
import { lying } from "./art";

type Rows = readonly string[];

/** room enough for any of the cast stood on its base, in art pixels */
const TALL = 46;

/* ── the hexagons ──────────────────────────────────────────────────────────── */

/** one box of them: `flat` is how long its top and bottom are, `half` how far
 *  those are from its middle. Its sides go two pixels up for each one across,
 *  so they step evenly, and any two of them lie flush */
export type Hex = { x: number; y: number; flat: number; half: number };
/** how thick its wood is, and how far back it goes: what shows of its inside */
export const WOOD = 4;
const DEEP = 4;

function hexagon({ flat, half }: Hex): Rows {
  const [w, h] = [flat + half, half * 2];
  /** how far in from its outline, along its sides and its flats alike */
  const inside = (by: number) => (x: number, y: number) => {
    const out = Math.min(y, h - 1 - y);
    const from = Math.floor((half - 1 - out) / 2) + by;
    return out >= by && x >= from && x <= w - 1 - from;
  };
  const [front, back] = [inside(WOOD), inside(WOOD + DEEP)];
  const g = new Grid(w, h).shape(inside(0), "e");
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!front(x, y)) continue;
      const [low, right, floor, roof] = [y >= half, x >= w / 2, y >= h - WOOD - DEEP, y < WOOD + DEEP];
      // its insides: the light's from the upper left, so it's on what faces that
      g.set(x, y, back(x, y) ? "k" : floor ? "b" : roof ? "k" : low ? (right ? "d" : "c") : right ? "c" : "e");
    }
  // the wood's inner edge, lit where it faces up
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (front(x, y) || !inside(0)(x, y)) continue;
      if (front(x, y - 1) || (y >= half && (front(x + 1, y) || front(x - 1, y)))) g.set(x, y, "a");
      else if (front(x, y + 1) || front(x + 1, y) || front(x - 1, y)) g.set(x, y, "b");
    }
  return g.rows();
}

/** big, middling and small, each against the big one's side: from the left and
 *  the top of the lot of them */
export const HEXES = (() => {
  const big: Hex = { x: 0, y: 0, flat: 34, half: (TALL + WOOD * 2 + 8) / 2 };
  const mid: Hex = { x: 0, y: 0, flat: 26, half: 23 };
  const small: Hex = { x: 0, y: 0, flat: 19, half: 17 };
  /** put against its right side, their middles `down` apart */
  const against = (h: Hex, down: number) => {
    h.y = big.half + down - h.half;
    h.x = big.flat + big.half - Math.abs(down) / 2;
  };
  against(mid, 26);
  against(small, -24);
  const top = Math.min(big.y, mid.y, small.y);
  for (const h of [big, mid, small]) h.y -= top;
  return { big, mid, small };
})();
export const HEX_ART = { big: hexagon(HEXES.big), mid: hexagon(HEXES.mid), small: hexagon(HEXES.small) };
const all = Object.values(HEXES);
export const HEX_SIZE = { w: Math.max(...all.map((h) => h.x + h.flat + h.half)), h: Math.max(...all.map((h) => h.y + h.half * 2)) };

/* ── books, stood up ───────────────────────────────────────────────────────── */

const seeded = (n: number) => () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;

type Spine = {
  w: number;
  h: number;
  body: string;
  look: "bands" | "cords" | "label" | "plain" | "lit";
  /** its top corners, cut off by this */
  cut?: number;
};

/** a book on end, like the ones over the desk: a pale rim up its left and over
 *  its top. It leans to the right by a pixel every `lean` up */
function spine(g: Grid, x0: number, foot: number, { w, h, body, look, cut = 0 }: Spine, lean = 0) {
  const at = (y: number) => x0 + (lean ? Math.floor((h - 1 - y) / lean) : 0);
  for (let y = 0; y < h; y++) {
    // cords stand out from the back of an old one
    const cord = look === "cords" && [0.2, 0.5, 0.8].some((c) => Math.abs(y - Math.round(h * c)) <= 1);
    const in_ = Math.max(0, cut - y) + (look === "cords" && !cord ? 1 : 0);
    const [from, to] = [at(y) + in_, at(y) + w - 1 - in_];
    const j = foot - h + y;
    g.rect(from, j, to - from + 1, 1, y < 1 ? "a" : cord ? (y === Math.round(h * 0.2) - 1 || y === Math.round(h * 0.5) - 1 || y === Math.round(h * 0.8) - 1 ? "m" : "b") : body);
    if (y > 0) g.set(from, j, "a").set(to, j, w > 5 ? "k" : "b");
    if (y > 0 && !cord && w > 7) g.set(from + 2, j, body === "k" ? "e" : body === "e" ? "c" : "d");
    const inner = (l: string, by = 1) => g.rect(from + by, j, to - from + 1 - by * 2, 1, l);
    if (look === "bands" && (y === 5 || y === 6 || y === h - 7 || y === h - 6)) inner(y === 5 || y === h - 7 ? "m" : "b");
    if (look === "label" && y >= 7 && y < h * 0.45) inner(y === 7 ? "a" : "b", 2);
    if (look === "lit" && y >= Math.round(h * 0.62) && y < Math.round(h * 0.62) + 6) g.rect(from, j, to - from + 1, 1, y === Math.round(h * 0.62) ? "v" : "x");
  }
  return g;
}

/** a run of them from one end, `w` along at least: here and there one's come
 *  to rest against the others */
function run(seed: number, w: number): Rows {
  const next = seeded(seed);
  const h = 66;
  const g = new Grid(w, h);
  const looks = ["bands", "cords", "label", "plain", "bands"] as const;
  const any = (): Spine => ({ w: 7 + Math.floor(next() * 7), h: 40 + Math.floor(next() * 22), body: "ekecd"[Math.floor(next() * 5)], look: looks[Math.floor(next() * 5)], cut: Math.floor(next() * 3) });
  /** one leaning, and where the next stands so it's against it */
  const leaner = (x: number, s: Spine, lean: number) => {
    spine(g, x, h, s, lean);
    return x + Math.floor((s.h - 1) / lean) + s.w;
  };
  let x = leaner(0, { w: 8, h: 44, body: "e", look: "label" }, 3);
  for (let n = 1; x < w; n++) {
    const one = any();
    if (n % 9 === 0) {
      x = leaner(x + 1, { ...one, h: 46, cut: 0 }, 4);
      continue;
    }
    if (n === 4) one.look = "lit";
    // in sets, now and then: a few alike beside each other
    for (let i = next() < 0.25 ? 3 : 1; i > 0 && x < w; i--, x += one.w) spine(g, x, h, one);
  }
  return g.rows();
}
/** to the right, from its left end; and to the left, the other way round */
export const RUN = { right: run(11, 300), left: run(29, 300) };

/** three of them lying down, under the hexagons */
export const PILE = (() => {
  const g = new Grid(54, 30);
  const sag = (x: number) => Math.round(2 * Math.abs((2 * x) / 41 - 1) ** 2);
  lying(g, { x: 1, y: 19, w: 52, h: 11, cut: 2 });
  lying(g, { x: 6, y: 10, w: 44, h: 9, cut: 1, tones: "eek" });
  lying(g, { x: 3, y: 0, w: 42, h: 11, cut: 1, top: sag, foot: (x) => 2 - sag(x), tones: "ddc" });
  g.rect(7, 20, 2, 9, "m").rect(11, 20, 2, 9, "m").rect(43, 20, 2, 9, "b").rect(11, 11, 2, 7, "b").rect(43, 11, 2, 7, "b");
  return g.rows();
})();

/** some small ones on end, for inside a hexagon, one of them leaning back */
export const FEW = (() => {
  const g = new Grid(31, 27);
  spine(g, 0, 27, { w: 7, h: 22, body: "c", look: "bands", cut: 1 });
  spine(g, 7, 27, { w: 6, h: 27, body: "e", look: "lit", cut: 1 });
  spine(g, 13, 27, { w: 6, h: 19, body: "d", look: "plain" });
  const lean = spine(new Grid(12, 18), 0, 18, { w: 6, h: 18, body: "c", look: "plain" }, 3);
  return g.put(19, 9, lean.rows().map((r) => [...r].reverse().join(""))).rows();
})();

/** the desk's cactus (`desk/pixel/deskArt`), in flower, for the small one */
export const CACTUS: Rows = [
  "......vxx.......",
  "......xxy.......",
  "......babc...aa.",
  ".....aeeeea.aeb.",
  ".aa.beecceb.aeeb",
  ".aea.aecceebeeb.",
  "beeb.aecceb.aeb.",
  ".aeb.aecceb.aeb.",
  ".aeebeeccebbeeb.",
  ".aeeeaeccebcbb..",
  ".aeeeaecceb.....",
  "..abbaecceeb....",
  ".....aecceb.....",
  ".....aecceb.....",
  "...aaaaaaaaaa...",
  "...aeeeeeeeeb...",
  "...aeeeeeeeeb...",
  "...aeeeeeeeeb...",
  "....aaaaaaaa....",
  "....aeeeeeeb....",
  ".....aeeeeb.....",
  ".....abbbbb.....",
];

/* ── the left end, two ways ────────────────────────────────────────────────── */

/** two boards hung one under the other off a nail. `at` is each one's top */
export const HUNG = { w: 52, h: 100, at: [62, 95], rows: [] as Rows };
HUNG.rows = (() => {
  const { w, h, at } = HUNG;
  const g = new Grid(w, h);
  const mid = w / 2;
  // the rope, twisted: two pixels of it, light and dark by turns
  const rope = (x: number, y: number) => g.set(x, y, y % 3 ? "a" : "b").set(x + 1, y, y % 3 === 1 ? "b" : "m");
  for (let y = 4; y < at[0]; y++) {
    const out = Math.round(((y - 4) / (at[0] - 5)) * (mid - 5));
    rope(mid - 1 - out, y);
    rope(mid - 1 + out, y);
  }
  for (let y = at[0]; y < at[1]; y++) for (const x of [4, w - 6]) rope(x, y);
  for (const y of at) {
    g.box(0, y, w, 5, "e", { cut: 1 });
    // knotted under it
    if (y === at[0]) for (const x of [3, w - 7]) g.box(x, y + 5, 4, 3, "m", { cut: 1 });
  }
  g.box(mid - 3, 0, 6, 5, "m", { cut: 1 }).rect(mid - 1, 1, 2, 2, "k");
  return g.rows();
})();

/** a glass dome over somebody, on a round of wood */
export const DOME = { w: 52, h: 74, foot: 9, rows: [] as Rows, glass: [] as Rows };
[DOME.rows, DOME.glass] = (() => {
  const { w, h, foot } = DOME;
  const [r, top, floor] = [22, 7, h - foot];
  const mid = w / 2 - 0.5;
  const within = (by: number) => (x: number, y: number) => {
    const out = Math.abs(x - mid);
    return y < floor && y >= top + by && (y >= top + r ? out <= r - by : out * out + (y - top - r) ** 2 <= (r - by) ** 2);
  };
  const back = new Grid(w, h).shape(within(0), "k", "k", "k");
  back.box(mid - 3.5, 0, 8, 8, "e", { cut: 2 }).rect(mid - 1.5, 2, 2, 2, "c");
  // turned on a lathe: a step, a groove and a wider foot
  back.box(3, floor, w - 6, 4, "e", { cut: 1 }).box(0, floor + 3, w, 6, "e", { cut: 2 }).rect(10, floor + 4, 14, 4, "c").rect(w - 12, floor + 4, 9, 4, "k");
  // what's in front of them: the glass's own edge, and the window in it
  const glass = new Grid(w, h).shape((x, y) => within(0)(x, y) && !within(1)(x, y), "a", "a", "b");
  const shine = (y: number, by: number) => Math.round(mid - r + by + Math.max(0, r - Math.sqrt(Math.max(0, r * r - (top + r - y) ** 2))) * (y < top + r ? 1 : 0));
  for (let y = top + 8; y < top + 32; y++) if (y !== top + 26) glass.set(shine(y, 4), y, "m").set(shine(y, 5), y, y < top + 26 ? "b" : ".");
  for (let y = top + 34; y < top + 46; y++) glass.set(Math.round(mid + r - 4), y, "b");
  return [back.rows(), glass.rows()];
})();

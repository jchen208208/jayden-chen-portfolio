/**
 * What's on the wall at the two ends of the shelf, drawn like the books on it
 * (`art.ts`): the hexagons at its right, and the little shelf hung at its left.
 */

import { Grid } from "@/components/desk/pixel/grid";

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

type Spine = {
  w: number;
  h: number;
  body: string;
  look: "bands" | "plain" | "lit";
  /** its top corners, cut off by this */
  cut?: number;
};

/** a book on end, like the ones over the desk: a pale rim up its left and over
 *  its top. It leans to the right by a pixel every `lean` up */
function spine(g: Grid, x0: number, foot: number, { w, h, body, look, cut = 0 }: Spine, lean = 0) {
  const at = (y: number) => x0 + (lean ? Math.floor((h - 1 - y) / lean) : 0);
  for (let y = 0; y < h; y++) {
    const in_ = Math.max(0, cut - y);
    const [from, to] = [at(y) + in_, at(y) + w - 1 - in_];
    const j = foot - h + y;
    g.rect(from, j, to - from + 1, 1, y < 1 ? "a" : body);
    if (y > 0) g.set(from, j, "a").set(to, j, w > 5 ? "k" : "b");
    if (look === "bands" && (y === 5 || y === 6 || y === h - 7 || y === h - 6)) g.rect(from + 1, j, to - from - 1, 1, y === 5 || y === h - 7 ? "m" : "b");
    if (look === "lit" && y >= Math.round(h * 0.62) && y < Math.round(h * 0.62) + 6) g.rect(from, j, to - from + 1, 1, y === Math.round(h * 0.62) ? "v" : "x");
  }
  return g;
}

/** some small ones on end, for inside a hexagon, one of them leaning back: no
 *  wider than its floor is. They've a shadow under them, so they're stood on it */
export const FEW = (() => {
  const g = new Grid(25, 27);
  spine(g, 0, 26, { w: 6, h: 20, body: "c", look: "bands", cut: 1 });
  spine(g, 6, 26, { w: 6, h: 25, body: "e", look: "lit", cut: 1 });
  spine(g, 12, 26, { w: 5, h: 18, body: "d", look: "plain" });
  const lean = spine(new Grid(8, 15), 0, 15, { w: 5, h: 15, body: "c", look: "plain" }, 4);
  g.put(17, 11, lean.rows().map((r) => [...r].reverse().join("")));
  return g.rect(0, 26, 25, 1, "k").rows();
})();

/** the desk's cactus (`desk/pixel/deskArt`), in flower, in a pot with a flat
 *  foot and its shadow under that: it's stood on the floor of the small one */
export const CACTUS: Rows = [
  "......vxx.......",
  "......xxy.......",
  "......badb...aa.",
  ".....accccb.acb.",
  ".aa.bcddccb.accb",
  ".aca.acddcbbccb.",
  "bccb.acddcb.acb.",
  ".acb.acddcb.acb.",
  ".accbcddccbbccb.",
  ".acccacddcbcbb..",
  "..abbacddcb.....",
  ".....acddcb.....",
  "..aaaaaaaaaaaa..",
  "..aeccceeeeekb..",
  "..kbbbbbbbbbbk..",
  "...aecceeeekb...",
  "...aecceeeekb...",
  "...aecceeeekb...",
  "...abbbbbbbbb...",
  "..kkkkkkkkkkkkk.",
];

/* ── the little shelf ──────────────────────────────────────────────────────── */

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

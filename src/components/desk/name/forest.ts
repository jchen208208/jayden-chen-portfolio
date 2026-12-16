/**
 * The Forest name: the shaded letters (`letters.ts`) overgrown — vines
 * climbing a few stems from the ground and winding round them, moss on the
 * tops, mushrooms sprouting off a few letters, a shelf fungus on a side, and
 * grass along the ground they stand on.
 *
 * The living parts take the theme's light in its darker shades (`z` bronze,
 * `y` deep, `x` the light, `v` pale), so they're green on the green theme,
 * gold on amber; stems and the ground are greys. Each vine comes in pieces,
 * bottom to top, so it can grow up its letter a piece at a time, and each
 * mushroom is its own sprite so it can pop up on its own.
 *
 * Imports nothing at runtime, so a plain script can load it to draw the art
 * out for a look.
 */

import { CAP, letter, spell, type Placed } from "./letters";
import { Grid, noise } from "./raster";

/** something drawn on or round one letter, placed from that letter's
 *  top-left (art px; negative is above or left of it) */
export type Extra = {
  kind: "vine" | "shroom" | "moss" | "fungus";
  rows: string[];
  x: number;
  y: number;
  /** its place in the order things appear — a vine's pieces bottom to top */
  order: number;
};

export type ForestLetter = Placed & { extras: Extra[] };

/** how much room the overgrowth needs round a letter, art px */
const ROOM = { x: 6, top: 12 };

/** a working grid round a letter: the letter at (ROOM.x, ROOM.top) */
function around(w: number) {
  return new Grid(w + ROOM.x * 2, CAP + ROOM.top);
}

/** the filled part of a working grid, cropped to its bounding box and placed
 *  back in the letter's own coordinates */
function crop(g: Grid, kind: Extra["kind"], order: number): Extra | null {
  let x0 = g.w;
  let y0 = g.h;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      if (!g.filled(x, y)) continue;
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
  }
  if (x1 < 0) return null;
  const rows = g.rows().slice(y0, y1 + 1).map((r) => r.slice(x0, x1 + 1));
  return { kind, rows, x: x0 - ROOM.x, y: y0 - ROOM.top, order };
}

/* ── vines ─────────────────────────────────────────────────────────────────── */

/** a leaf, its stalk at (0, 0) on the vine, pointing out to the right or the
 *  left: pale at the tip, deep underneath */
const LEAF_R = [
  [1, 0, "y"],
  [2, 0, "x"],
  [3, 0, "x"],
  [2, -1, "x"],
  [3, -1, "v"],
  [4, -1, "x"],
  [4, -2, "v"],
] as const;

/**
 * A vine climbing a stem of `face` from the ground: a helix round the stem's
 * middle `cx`, `reach` px either side, one turn every `pitch` rows, from the
 * foot (row CAP - 1) up to row `top`. The half of each turn in front of the
 * letter is drawn over it; the half behind shows only where it passes the
 * letter's edge — that's what makes it read as wrapped round. A leaf sprouts
 * every few rows, on the side the vine is heading. Comes back as `pieces`
 * bottom to top, to grow in.
 */
function vine(
  face: Grid,
  w: number,
  { cx, reach, pitch, top, seed, pieces = 7, curl = 0 }: {
    cx: number;
    reach: number;
    pitch: number;
    top: number;
    seed: number;
    pieces?: number;
    /** a last flourish at the top: rows the tip bends over, toward +1 / -1 */
    curl?: number;
  },
): Extra[] {
  const phase = noise(seed) * Math.PI * 2;
  const pts: { x: number; y: number; front: boolean; heading: number }[] = [];
  const seen = new Set<string>();
  const foot = CAP - 1;
  for (let t = 0; t <= foot - top; t += 0.05) {
    const a = phase + (t / pitch) * Math.PI * 2;
    const x = Math.round(cx + reach * Math.sin(a) - 0.5);
    const y = Math.round(foot - t);
    const key = `${x},${y}`;
    if (seen.has(key)) continue;
    seen.add(key);
    pts.push({ x, y, front: Math.cos(a) > 0, heading: Math.cos(a) >= 0 ? 1 : -1 });
  }
  // the tip curls over
  if (curl) {
    const last = pts[pts.length - 1];
    const tip = [
      [curl, -1],
      [curl * 2, -1],
      [curl * 3, 0],
    ];
    for (const [dx, dy] of tip) pts.push({ x: last.x + dx, y: last.y + dy, front: true, heading: curl });
  }

  const out: Extra[] = [];
  const span = foot - top + 1;
  for (let p = 0; p < pieces; p++) {
    const g = around(w);
    const lo = foot - Math.floor((span * (p + 1)) / pieces) + 1;
    const hi = foot - Math.floor((span * p) / pieces);
    pts.forEach((pt, i) => {
      const inPiece = p === pieces - 1 ? pt.y <= hi : pt.y >= lo && pt.y <= hi;
      if (!inPiece) return;
      const behind = !pt.front && face.filled(pt.x, pt.y);
      if (!behind) g.put(pt.x + ROOM.x, pt.y + ROOM.top, pt.front ? "z" : "y");
      // a leaf every few steps, out on the side it's heading, never behind
      if (i % 9 === 4 && !behind && noise(seed, i) < 0.85) {
        const side = pt.heading;
        for (const [dx, dy, l] of LEAF_R) {
          const lx = pt.x + dx * side;
          const ly = pt.y + dy;
          if (pt.front || !face.filled(lx, ly)) g.put(lx + ROOM.x, ly + ROOM.top, l);
        }
      }
    });
    const piece = crop(g, "vine", p);
    if (piece) out.push(piece);
  }
  return out;
}

/* ── mushrooms ─────────────────────────────────────────────────────────────── */

/** caps in the light — pale spots, the light, its deep shade down the right
 *  and the rim, gills bronze — on stems in the desk's greys */
const SHROOMS = {
  s: [".vxx.", "vxvxy", "xxxyy", ".zzz.", "..a..", "..m.."],
  m: ["..vxx..", ".vxxxxy", "vxvvxxy", "xxxxxyy", "yxxxyyy", ".zzzzz.", "..amb..", "..amb..", "..amb..", ".aammb."],
  l: [
    "....vvx....",
    "..vvxxxxx..",
    ".vxxxvvxxy.",
    "vxxxxvvxxxy",
    "xxvxxxxxxyy",
    "yxxxxxxxyyy",
    ".zzzzzzzzz.",
    "....amb....",
    "....amb....",
    "....amb....",
    "....amb....",
    "...aammb...",
  ],
} as const;

/** a mushroom standing on the letter's top at column `x` (its stem's
 *  middle), its foot sunk a pixel into the moss */
function shroom(size: keyof typeof SHROOMS, x: number, topRow: number, order: number): Extra {
  const rows = [...SHROOMS[size]];
  const w = rows[0].length;
  return { kind: "shroom", rows, x: x - Math.floor(w / 2), y: topRow - rows.length + 1, order };
}

/* ── moss and a shelf fungus ───────────────────────────────────────────────── */

/** a mat of moss along the top edges of `face` between columns `from` and
 *  `to`: a pixel or two standing on each top edge, ragged, a few tips lit */
function moss(face: Grid, w: number, from: number, to: number, seed: number): Extra | null {
  const g = around(w);
  for (let x = from; x < to; x++) {
    for (let y = 0; y < CAP; y++) {
      if (!face.filled(x, y) || face.filled(x, y - 1)) continue;
      const r = noise(seed, x, y);
      if (r < 0.12) continue;
      g.put(x + ROOM.x, y - 1 + ROOM.top, r < 0.55 ? "z" : "y");
      if (r > 0.7) g.put(x + ROOM.x, y - 2 + ROOM.top, noise(seed, x, 7) < 0.35 ? "x" : "z");
      // moss hangs a pixel down the front of the edge here and there
      if (noise(seed, x, y, 3) < 0.3) g.put(x + ROOM.x, y + ROOM.top, "z");
      break;
    }
  }
  return crop(g, "moss", 0);
}

/** shelves of bracket fungus stacked up the side of a stem, at column `x`
 *  (the stem's outer edge) facing `side` */
function fungus(w: number, x: number, rows: readonly number[], side: 1 | -1): Extra | null {
  const g = around(w);
  // a shelf sticking out to the right of the stem's edge; mirrored for the left
  const SHELVES = [
    ["xxv.", "xxxv", "yyz."],
    ["xxxv.", "xxxxv", "yyyzz"],
  ];
  rows.forEach((row, i) => {
    const shelf = SHELVES[i % 2];
    shelf.forEach((line, dy) => {
      [...line].forEach((l, dx) => {
        if (l === ".") return;
        const px = side > 0 ? x + 1 + dx : x - 1 - dx;
        g.put(px + ROOM.x, row + dy + ROOM.top, l);
      });
    });
  });
  return crop(g, "fungus", 0);
}

/** a mushroom on the ground in the gap after a letter, `dx` past its right
 *  edge */
function groundShroom(size: keyof typeof SHROOMS, w: number, dx: number, order: number): Extra {
  return shroom(size, w + dx, CAP - 1, order);
}

/* ── the name ──────────────────────────────────────────────────────────────── */

/** what grows on which letter, by its place in "JAYDEN CHEN" */
function overgrow(char: string, index: number, face: Grid, w: number): Extra[] {
  const out: (Extra | null)[] = [];
  switch (index) {
    case 0: // J: a vine up its stem, curling over the top bar
      out.push(...vine(face, w, { cx: 11.5, reach: 4, pitch: 9, top: 2, seed: 3, curl: -1 }));
      out.push(moss(face, w, 3, 9, 11));
      break;
    case 1: // A: a mushroom on the arch
      out.push(moss(face, w, 2, 14, 12));
      out.push(shroom("m", 8, -1, 0));
      break;
    case 2: // Y: a vine up its stem, a little mushroom in the grass after it
      out.push(...vine(face, w, { cx: 7.5, reach: 4, pitch: 8, top: 9, seed: 5, pieces: 5 }));
      out.push(groundShroom("s", w, 1, 2));
      break;
    case 3: // D: a big mushroom and a small one on top
      out.push(moss(face, w, 0, 12, 14));
      out.push(shroom("l", 5, -1, 0), shroom("s", 12, -1, 1));
      break;
    case 5: // N: shelf fungus up the left stem
      out.push(fungus(w, 0, [7, 11, 15], -1));
      out.push(moss(face, w, 11, 16, 15));
      out.push(groundShroom("s", w, 3, 2), groundShroom("s", w, 6, 3));
      break;
    case 6: // C: moss along the top
      out.push(moss(face, w, 0, 14, 16));
      break;
    case 7: // H: a vine up the left stem
      out.push(...vine(face, w, { cx: 2.5, reach: 4, pitch: 10, top: 1, seed: 8, curl: 1 }));
      break;
    case 8: // E: mushrooms on the top bar
      out.push(moss(face, w, 0, 13, 18));
      out.push(shroom("m", 9, -1, 0), shroom("s", 3, -1, 1));
      break;
    case 9: // N: a vine up the right stem
      out.push(...vine(face, w, { cx: 13.5, reach: 4, pitch: 9, top: 3, seed: 9, curl: -1 }));
      break;
    default: // E (4): a little moss
      out.push(moss(face, w, 5, 13, 19));
  }
  return out.filter((e): e is Extra => !!e);
}

export function forestName(text: string): { letters: ForestLetter[]; width: number } {
  const { letters, width } = spell(text);
  return {
    width,
    letters: letters.map((l, i) => {
      const rows = letter(l.char);
      const face = Grid.from(rows);
      return { ...l, extras: overgrow(l.char, i, face, l.w) };
    }),
  };
}

/* ── the ground ────────────────────────────────────────────────────────────── */

/** the ground the Forest name stands on, `w` wide: a grey line, grass tufts
 *  in the light's dark shades standing on it, a fern toward each end. Row 0
 *  is the row just under the letters' feet; the grass stands above it, so
 *  it's drawn from `-GRASS` rows. */
export const GRASS = 4;

export function forestGround(w: number, seed = 21): string[] {
  const g = new Grid(w, GRASS + 2);
  const line = GRASS;
  for (let x = 0; x < w; x++) {
    g.put(x, line, noise(seed, x) < 0.12 ? "m" : "b");
    if (noise(seed, x, 1) < 0.3) g.put(x, line + 1, "c");
  }
  const blade = (x: number, h: number, lean: number) => {
    for (let j = 0; j < h; j++) {
      const bx = x + (j >= Math.ceil(h / 2) ? lean : 0);
      g.put(bx, line - 1 - j, j === h - 1 ? "y" : "z");
    }
  };
  for (let x = 1; x < w - 1; x++) {
    if (noise(seed, x, 2) > 0.28) continue;
    const h = 2 + Math.floor(noise(seed, x, 3) * (GRASS - 1));
    blade(x, h, 0);
    if (noise(seed, x, 4) < 0.7) blade(x - 1, h - 1, -1);
    if (noise(seed, x, 5) < 0.7) blade(x + 1, h - 1, 1);
    x += 2 + Math.floor(noise(seed, x, 6) * 4);
  }
  return g.rows();
}

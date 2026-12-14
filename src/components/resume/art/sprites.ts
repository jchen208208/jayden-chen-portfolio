/**
 * Sprites more than one résumé theme uses — mushrooms, pines, ferns, grass —
 * and the desk's plants, which the footer's fireflies use too.
 * Letter grids in the desk's palette (see `canvas.ts`); a mushroom's cap is
 * `u` (its lit side) `q` (the cap) `r` (the rim and gills), which a button
 * brightens when it's hovered, and its stem the desk's greys.
 */

import { Canvas, noise, recolor } from "./canvas";

/* ── mushrooms ─────────────────────────────────────────────────────────── */

export type CapSize = "s" | "m" | "l";

const CAPS: Record<CapSize, { cap: string[]; stem: string; at: number }> = {
  s: { cap: [".uq.", "uqqq", ".rr."], stem: "ab", at: 1 },
  m: { cap: [".uuq.", "uuqqq", "qqqqq", ".rrr."], stem: "amb", at: 1 },
  l: { cap: ["..uuq..", ".uuuqq.", "uuuqqqq", "qqqqqqq", ".rrrrr."], stem: "amb", at: 2 },
};

/** one mushroom: its cap over a stem `stem` pixels tall */
export function mushroom(size: CapSize, stem: number): string[] {
  const { cap, stem: s, at } = CAPS[size];
  const w = cap[0].length;
  const stemRow = ".".repeat(at) + s + ".".repeat(w - at - s.length);
  return [...cap, ...Array<string>(stem).fill(stemRow)];
}

export type Sprout = { size: CapSize; x: number; stem: number };

/** a clump of mushrooms on one baseline, each placed by its left edge */
export function clump(sprouts: readonly Sprout[]): string[] {
  const parts = sprouts.map((s) => ({ ...s, rows: mushroom(s.size, s.stem) }));
  const w = Math.max(...parts.map((p) => p.x + p.rows[0].length));
  const h = Math.max(...parts.map((p) => p.rows.length));
  const c = new Canvas(w, h, { t: 0, r: 0, b: 0, l: 0 });
  // tallest first, so the shorter ones stand in front
  [...parts].sort((a, b) => b.rows.length - a.rows.length).forEach((p) => c.stand(p.rows, p.x, h - 1));
  return c.toRows();
}

/** the button letters swapped for the light's own: mushrooms that glow all
 *  the time, not only when a button is hovered */
export const LIT = { u: "v", q: "x", r: "y" } as const;
export const DIM = { u: "x", q: "y", r: "z" } as const;
export const lit = (rows: readonly string[]) => recolor(rows, LIT);
export const dim = (rows: readonly string[]) => recolor(rows, DIM);

/* ── a pine, in silhouette ─────────────────────────────────────────────── */

/**
 * A pine `h` pixels tall: tiers of boughs, each wider than the one above and
 * overlapping it, with a ragged hem, on a short trunk. `body` fills it; `rim`
 * lights the left edge of each bough, the side the desk's light comes from.
 */
export function pine(h: number, seed: number, body = "e", rim = "c"): string[] {
  const w = Math.max(9, Math.round(h * 0.5)) | 1;
  const mid = (w - 1) / 2;
  const trunk = Math.max(2, Math.round(h * 0.07));
  const crown = h - trunk;
  const tiers = 3 + Math.round(crown / 22);
  const tierH = Math.round((crown / tiers) * 1.7);
  const c = new Canvas(w, h, { t: 0, r: 0, b: 0, l: 0 });

  for (let i = 0; i < tiers; i++) {
    const top = Math.round((i * (crown - tierH)) / Math.max(1, tiers - 1));
    const half = mid * (0.32 + (0.68 * (i + 1)) / tiers);
    for (let r = 0; r < tierH; r++) {
      const y = top + r;
      const reach = Math.round((half * (r + 1)) / tierH);
      for (let x = -reach; x <= reach; x++) {
        // the hem ragged: its bottom row gappy, never at the bough's tips
        if (r === tierH - 1 && Math.abs(x) < reach && noise(seed, i, x) < 0.35) continue;
        c.put(mid + x, y, x === -reach ? rim : body);
      }
    }
  }
  c.put(mid, 0, rim);
  c.rect(mid - 1, crown, 2, trunk, body === "e" ? "k" : body);
  return c.toRows();
}

/* ── ferns and grass ───────────────────────────────────────────────────── */

/** a fern: fronds arching out of one clump, `h` tall */
export function fern(h: number, seed: number, stem = "c", leaf = "c"): string[] {
  const w = h * 2 + 1;
  const c = new Canvas(w, h, { t: 0, r: 0, b: 0, l: 0 });
  const mid = h;
  const fronds = [-0.9, -0.45, 0, 0.45, 0.9];
  fronds.forEach((lean, f) => {
    const len = Math.round(h * (1 - Math.abs(lean) * 0.25));
    let x = mid;
    for (let t = 0; t < len; t++) {
      const y = h - 1 - t;
      // it leans further out the higher it goes, and droops at the tip
      x = Math.round(mid + lean * t * (0.6 + t / len));
      const yy = t > len * 0.75 ? y + Math.round((t - len * 0.75) * 0.5) : y;
      c.put(x, yy, stem);
      if (t > 2 && t % 2 === f % 2) {
        const side = lean < 0 ? -1 : 1;
        c.put(x - side, yy, leaf);
        c.put(x + side, yy - 1, leaf);
        if (noise(seed, f, t) < 0.5) c.put(x - side * 2, yy + 1, leaf);
      }
    }
  });
  return c.toRows();
}

/** a strip of grass `w` wide standing on its bottom row: tufts, each a
 *  blade up the middle and two shorter ones leaning out from its foot, up
 *  to `tall` pixels. `density` is the chance a tuft starts at each step. */
export function grass(w: number, tall: number, seed: number, density = 0.45): string[] {
  const c = new Canvas(w, tall, { t: 0, r: 0, b: 0, l: 0 });
  const blade = (x: number, h: number, lean: number) => {
    for (let j = 0; j < h; j++) {
      const bx = x + (j >= Math.ceil(h / 2) ? lean : 0);
      c.put(bx, tall - 1 - j, j === h - 1 ? "m" : "b");
    }
  };
  for (let x = 1; x < w - 1; x++) {
    if (noise(seed, x) > density * 0.5) continue;
    const h = 2 + Math.floor(noise(seed, x, 1) * (tall - 1));
    blade(x, h, 0);
    if (noise(seed, x, 2) < 0.8) blade(x - 1, h - 1, -1);
    if (noise(seed, x, 3) < 0.8) blade(x + 1, h - 1, 1);
    x += 2 + Math.floor(noise(seed, x, 4) * 3);
  }
  return c.toRows();
}

/* ── the desk's plants ─────────────────────────────────────────────────── */

/** the snake plant: stiff upright leaves with pale margins, banded across —
 *  with `rise` more rows of each leaf below its foot, kept in a pot until it
 *  grows up out of it */
export function snakePlant(rise = 0): string[] {
  const leaves = [
    { x: 1, h: 17, lean: -1 },
    { x: 5, h: 22, lean: 0 },
    { x: 10, h: 19, lean: 1 },
    { x: 14, h: 14, lean: 1 },
  ];
  const H = 22 + rise;
  const c = new Canvas(19, H, { t: 0, r: 0, b: 0, l: 0 });
  for (const { x, h, lean } of leaves) {
    for (let j = 0; j < h + rise; j++) {
      const y = H - 1 - j;
      const left = x + Math.round((lean * j) / 14);
      const fromTip = h + rise - 1 - j;
      const w = fromTip < 1 ? 1 : fromTip < 3 ? 2 : 3;
      for (let i = 0; i < w; i++) {
        const l = i === 0 ? "z" : i === w - 1 && w > 1 ? "b" : (y + x) % 4 === 0 ? "c" : "e";
        c.put(left + i, y, l);
      }
    }
  }
  return c.toRows();
}

/** the desk's cactus (`scripts/desk-pixels.mjs --dump cactus`, above its
 *  pot), with a flower in the button letters `u q r` */
export function cactus(): string[] {
  return [
    ".......uq.........",
    "......uqqr........",
    ".......aaaa.......",
    ".......accb.......",
    ".......babc...aa..",
    "......aeeeea.aeb..",
    "..aa.beecceb.aeeb.",
    "..aea.aecceebeeb..",
    ".beeb.aecceb.aeb..",
    "..aeb.aecceb.aeb..",
    "..aeebeeccebbeeb..",
    "..aeeeaeccebcbb...",
    "..aeeeaecceb......",
    "...abbaecceeb.....",
    "......aecceb......",
    "......aecceb......",
    "......aecceb......",
    "......aecceb......",
    "......aecceb......",
  ];
}

/* ── moss ──────────────────────────────────────────────────────────────── */

/** a clump of moss round (cx, cy): pale on top, darker under, a few tips
 *  catching the light — kept off all but the glass's outermost pixels */
export function moss(c: Canvas, cx: number, cy: number, r: number, seed: number) {
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r - 1; dx <= r + 1; dx++) {
      const d = (dx * dx) / 1.4 + dy * dy;
      if (d > r * r + noise(seed, dx, dy) * r * 1.5) continue;
      const x = cx + dx;
      const y = cy + dy;
      if (x >= 2 && x < c.cols - 2 && y >= 2 && y < c.rows - 2) continue;
      const top = dy < -r / 3;
      c.put(x, y, top ? (noise(seed, x, y, 1) < 0.4 ? "z" : noise(seed, x, y, 3) < 0.15 ? "y" : "m") : noise(seed, x, y, 2) < 0.5 ? "b" : "d");
    }
  }
}

/** moss along an edge, thick at its start and thinning out by `length` */
export function mossAlong(
  c: Canvas,
  length: number,
  place: (t: number, jitter: number) => [number, number],
  seed: number,
) {
  for (let t = 0; t < length; t += 3) {
    const thin = t / length;
    if (noise(seed, t) > 0.95 * (1 - thin) ** 1.4) continue;
    const [x, y] = place(t, Math.round(noise(seed, t, 1) * 2) - 1);
    const r = 1 + Math.round((1 - thin) * 2.5 * noise(seed, t, 2) + (1 - thin));
    moss(c, x, y, r, seed + t);
  }
}

/* ── the ground ────────────────────────────────────────────────────────── */

/** rows of air over the ground line, where the links sit */
export const GROUND_AIR = 8;
export const GROUND_SOIL = 22;

/** the ground across the whole page: grass and ferns standing on its line,
 *  earth under it */
export function paintGround({ cols, rows }: { cols: number; rows: number }) {
  const c = new Canvas(cols, rows, { t: 0, r: 0, b: 0, l: 0 });
  const line = GROUND_AIR;
  c.rect(0, line, cols, 1, "d");
  c.rect(0, line + 1, cols, 1, "e");
  for (let x = 0; x < cols; x++) {
    for (let y = line + 2; y < rows; y++) {
      if (noise(31, x, y) < 0.025 * (1 - (y - line) / (rows - line))) c.put(x, y, "e");
    }
  }
  c.stand(grass(cols, 4, 53, 0.35), 0, line - 1);
  // ferns toward each end
  const f = fern(12, 3);
  for (const x of [0.04, 0.12, 0.85, 0.94]) c.stand(f, Math.round(cols * x), line - 1);
  return c.toRows();
}

/* ── the woods either side ─────────────────────────────────────────────── */

/** a stand of pines for one margin, the far ones darker; the screen's edge
 *  is on the left (mirror it for the right) */
export function pineEdge(w: number, h: number, seed: number): string[] {
  const c = new Canvas(w, h, { t: 0, r: 0, b: 0, l: 0 });
  const far = [
    { x: 0.55, h: 0.55 },
    { x: 0.2, h: 0.68 },
    { x: 0.85, h: 0.42 },
  ];
  const near = [
    { x: -0.05, h: 0.98 },
    { x: 0.35, h: 0.8 },
  ];
  for (const t of far) {
    const tree = pine(Math.round(h * t.h), seed + t.x * 100, "k", "e");
    c.stand(tree, Math.round(t.x * w - tree[0].length / 2), h - 1);
  }
  for (const t of near) {
    const tree = pine(Math.round(h * t.h), seed + t.x * 100 + 7, "e", "c");
    c.stand(tree, Math.round(t.x * w - tree[0].length / 2), h - 1);
  }
  return c.toRows();
}

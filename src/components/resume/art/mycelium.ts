/**
 * "Mycelium wiring" — the room's wiring idea, grown underground. Roots wrap
 * the résumé like a stump's, crossing at its corners, and two of them run
 * down its sides to the ground. The links are three mushrooms standing on
 * the ground under it, and in the soil below, thin threads with 45° bends —
 * like cables routed neatly to one outlet — join each mushroom's foot to a
 * root. A hovered mushroom sends a pulse of light along its thread and up the
 * root to the résumé.
 */

import { Canvas, noise, wander, type Pad } from "./canvas";
import { fern, grass } from "./sprites";

/** rows between the résumé and the ground, where the mushrooms stand */
export const ZONE = 34;
/** rows of soil drawn under the ground line */
export const SOIL = 28;

export const MYCELIUM_PAD: Pad = { t: 9, r: 11, b: ZONE + SOIL, l: 11 };

/* ── the mushrooms ─────────────────────────────────────────────────────── */

export const SHROOM = { capW: 32, capH: 9, stemW: 8, stemH: 15 };
export const SHROOM_W = SHROOM.capW;
export const SHROOM_H = SHROOM.capH + SHROOM.stemH;

/**
 * A big mushroom, a link: a domed cap in `U Q R` (lit side, cap, gills —
 * dim at rest, bright when hovered, see `.rt-btn`), its stem in the desk's
 * greys with a ring under the cap and a swollen foot.
 */
export function bigShroom(): string[] {
  const { capW, capH, stemW, stemH } = SHROOM;
  const c = new Canvas(capW, capH + stemH, { t: 0, r: 0, b: 0, l: 0 });
  const mid = capW / 2;
  for (let y = 0; y < capH - 1; y++) {
    const t = (capH - 1.5 - y) / (capH - 1);
    const half = Math.round(mid * Math.pow(1 - Math.max(0, t) ** 2.2, 1 / 2.2));
    for (let x = Math.round(mid - half); x < Math.round(mid + half); x++) {
      // the light from the upper left: a crescent along the cap's top-left
      const lit = y < capH * 0.5 && x < mid - half * 0.3 && (y === 0 || x < mid - half * 0.55 || y < 2);
      c.put(x, y, lit ? "U" : "Q");
    }
  }
  // spots on the cap
  for (const [x, y] of [[8, 2], [14, 1], [21, 3], [25, 5], [6, 5]] as const) c.put(x, y, "U");
  // the gills under it
  c.rect(2, capH - 1, capW - 4, 1, "R");
  // the stem
  const sx = Math.round(mid - stemW / 2);
  for (let y = 0; y < stemH; y++) {
    const ring = y === 2;
    const foot = y >= stemH - 2;
    const wide = ring || foot ? 1 : 0;
    for (let x = -wide; x < stemW + wide; x++) {
      const l = x <= -wide ? "a" : x >= stemW + wide - 1 ? "b" : y === 0 ? "k" : ring ? "a" : "m";
      c.put(sx + x, capH + y, l);
    }
  }
  return c.toRows();
}

/* ── the layout: roots, ground, threads ────────────────────────────────── */

type Cell = readonly [x: number, y: number];

export type MyceliumLayout = {
  rows: string[];
  /** each mushroom's top-left, in the mat's pixels */
  shrooms: { x: number; y: number }[];
  /** each mushroom's way to the résumé, foot first: the pulse's path */
  paths: Cell[][];
};

/** the side roots' column at row y: they sway as they run down */
const leftRoot = (y: number) => -4 + Math.round(wander(y, 3) * 1.4);
const rightRoot = (C: number, y: number) => C + 2 + Math.round(wander(y, 8) * 1.4);

/** a root two pixels thick — lit on its top or left, shadowed under or
 *  right — with rootlets shooting off it at 45°, only ever away from the
 *  résumé (`out`: up or left −1, down or right +1) */
function strand(c: Canvas, cells: readonly Cell[], across: boolean, out: -1 | 1, seed: number) {
  cells.forEach(([x, y], i) => {
    const hi = noise(seed, i) < 0.12 ? "a" : "m";
    c.put(x, y, hi);
    if (across) c.put(x, y + 1, "b");
    else c.put(x + 1, y, "b");
  });
  for (let i = 6; i < cells.length - 6; i += 5) {
    if (noise(seed, i, 1) > 0.32) continue;
    const [x, y] = cells[i];
    const len = 2 + Math.floor(noise(seed, i, 2) * 4);
    const side = noise(seed, i, 3) < 0.5 ? -1 : 1;
    // start from the root's outer edge
    const [ox, oy] = across ? [0, out > 0 ? 1 : 0] : [out > 0 ? 1 : 0, 0];
    for (let k = 1; k <= len; k++) {
      const [dx, dy] = across ? [k * side, k * out] : [k * out, k * side];
      c.put(x + ox + dx, y + oy + dy, k === len ? "c" : "d");
    }
  }
}

/** a thread from (x0, y0) going down, across at `depth` rows under the
 *  ground, and back up to (x1, y1) — every turn 45° */
function route(x0: number, y0: number, x1: number, y1: number, depth: number): Cell[] {
  const cells: Cell[] = [];
  let x = x0;
  let y = y0;
  const push = () => cells.push([x, y]);
  push();
  const dir = Math.sign(x1 - x0) || 1;
  // straight down a little, then 45° down to the level
  while (y < y0 + 2) {
    y++;
    push();
  }
  while (y < depth && x !== x1) {
    y++;
    x += dir;
    push();
  }
  // along, leaving room to climb back up at 45°
  while (Math.abs(x1 - x) > y - y1) {
    x += dir;
    push();
  }
  while (y > y1 && x !== x1) {
    y--;
    x += dir;
    push();
  }
  while (y > y1) {
    y--;
    push();
  }
  return cells;
}

const cache = new Map<string, MyceliumLayout>();

export function myceliumLayout(C: number, R: number): MyceliumLayout {
  const key = `${C}x${R}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const c = new Canvas(C, R, MYCELIUM_PAD);
  const ground = R + ZONE;

  // roots along the top and the bottom, past the corners
  for (const [base, seed] of [[-4, 2], [-7, 5]] as const) {
    const cells: Cell[] = [];
    for (let x = -10; x <= C + 9; x++) cells.push([x, base + Math.round(wander(x, seed) * 1.3)]);
    strand(c, cells, true, -1, seed);
  }
  for (const [base, seed] of [[R + 2, 6]] as const) {
    const cells: Cell[] = [];
    for (let x = -9; x <= C + 8; x++) cells.push([x, base + Math.round(wander(x, seed) * 1.3)]);
    strand(c, cells, true, 1, seed);
  }
  // down the sides: an outer root that runs on into the ground, an inner
  // one that stops at the résumé's foot
  const leftCells: Cell[] = [];
  const rightCells: Cell[] = [];
  for (let y = -10; y <= ground + 6; y++) {
    leftCells.push([leftRoot(y), y]);
    rightCells.push([rightRoot(C, y), y]);
  }
  strand(c, leftCells, false, -1, 12);
  strand(c, rightCells, false, 1, 14);
  const innerL: Cell[] = [];
  const innerR: Cell[] = [];
  for (let y = -9; y <= R + 6; y++) {
    innerL.push([-8 + Math.round(wander(y, 21) * 1.2), y]);
    innerR.push([C + 6 + Math.round(wander(y, 23) * 1.2), y]);
  }
  strand(c, innerL, false, -1, 21);
  strand(c, innerR, false, 1, 23);

  // the ground line: grass on it, earth under it
  for (let x = -11; x <= C + 10; x++) {
    c.put(x, ground, "d");
    c.put(x, ground + 1, "e");
  }
  c.stand(grass(C + 22, 3, 61, 0.3), -11, ground - 1);
  // the side roots go in under it
  for (const [x, y] of leftCells) if (y > ground) c.put(x, y, "b");
  for (const [x, y] of rightCells) if (y > ground) c.put(x + 1, y, "b");

  // the mushrooms, on the ground
  const shrooms = [0.2, 0.5, 0.8].map((f) => ({
    x: Math.round(C * f - SHROOM_W / 2),
    y: ground - SHROOM_H + 1,
  }));

  // the threads: each mushroom's foot to a side root
  const depths = [ground + 8, ground + 16, ground + 8];
  const paths = shrooms.map((s, i) => {
    const foot = s.x + Math.round(SHROOM_W / 2);
    const toRight = i === 2;
    const rx = toRight ? rightRoot(C, ground + 4) : leftRoot(ground + 4);
    const thread = route(foot, ground + 2, rx, ground + 4, depths[i]);
    // then up the root to the résumé's side
    const climb: Cell[] = [];
    for (let y = ground + 3; y >= Math.round(R * 0.7); y--) climb.push([toRight ? rightRoot(C, y) : leftRoot(y), y]);
    return [...thread, ...climb];
  });
  for (const path of paths) {
    for (const [x, y] of path) if (y > ground + 1) c.put(x, y, "c");
  }
  // a few dead-end threads branching off, going nowhere in particular
  paths.forEach((path, i) => {
    for (let k = 8; k < path.length; k += 13) {
      const [x, y] = path[k];
      if (y <= ground + 3 || noise(71, i, k) > 0.6) continue;
      const dir = noise(72, i, k) < 0.5 ? -1 : 1;
      for (let j = 1; j <= 4; j++) c.put(x + (j > 2 ? 2 * dir : j * dir), y + Math.min(j, 2), "e");
    }
  });

  const layout = { rows: c.toRows(), shrooms, paths };
  cache.set(key, layout);
  return layout;
}

export const paintMycelium = ({ cols, rows }: { cols: number; rows: number }) => myceliumLayout(cols, rows).rows;

/* ── the soil, the page across ─────────────────────────────────────────── */

/** the ground and the soil under it across the whole page, behind the
 *  résumé's own patch of it: ferns at the ends, threads wandering off */
export function paintSoil({ cols, rows }: { cols: number; rows: number }) {
  const c = new Canvas(cols, rows, { t: 0, r: 0, b: 0, l: 0 });
  const line = 12;
  c.rect(0, line, cols, 1, "d");
  c.rect(0, line + 1, cols, 1, "e");
  c.rect(0, line + 2, cols, rows - line - 2, "k");
  c.stand(grass(cols, 3, 67, 0.3), 0, line - 1);
  const f = fern(12, 5);
  for (const x of [0.03, 0.1, 0.86, 0.93]) c.stand(f, Math.round(cols * x), line - 1);
  // threads off into the margins, one each side
  for (const [from, dir, seed] of [[Math.round(cols * 0.22), -1, 3], [Math.round(cols * 0.78), 1, 4]] as const) {
    let x = from;
    let y = line + 6;
    for (let i = 0; i < cols * 0.2; i++) {
      c.put(x, y, "e");
      x += dir;
      if (noise(seed, i) < 0.12 && y < rows - 4) y++;
      else if (noise(seed, i, 1) < 0.08 && y > line + 4) y--;
    }
  }
  return c.toRows();
}

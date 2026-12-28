import { Sheet, box, either, inside, limb, oval, without, type Inside } from "./kit";
import { LAND } from "./land";

/** BirdBrained's globe, and the bird that's on it. */

/** the world as it's seen from out over the Atlantic's west: `turned` that many
 *  degrees further round, and from this far north */
const [WEST, NORTH] = [-92, (30 * Math.PI) / 180];

/** a globe's face: round (`cx`, `cy`), `r` across */
function ball(g: Sheet, cx: number, cy: number, r: number, turned: number) {
  const face = oval(cx, cy, r);
  const [sin, cos] = [Math.sin(NORTH), Math.cos(NORTH)];
  return g.over(face, "e", "a", "b").tint(face, (i, j) => {
    const [x, y] = [(i + 0.5 - cx) / r, (cy - j - 0.5) / r];
    const z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
    const lat = Math.asin(Math.max(-1, Math.min(1, y * cos + z * sin)));
    const long = Math.atan2(x, z * cos - y * sin);
    const col = Math.floor((((long * 180) / Math.PI + WEST + turned + 180 + 720) % 360) / 4);
    const shade = x * 0.55 - y * 0.6 - z * 0.55;
    if (LAND[Math.min(44, Math.floor((90 - (lat * 180) / Math.PI) / 4))][col] === "#") return shade > 0.12 ? "b" : shade < -0.72 ? "a" : "m";
    return shade > 0.3 ? "k" : undefined;
  });
}

export const GLOBE = { w: 74, h: 88, cx: 36, cy: 40, r: 29 };
/** on its stand */
export function globe(turned = 0, g = new Sheet(GLOBE.w, GLOBE.h, 46, 12)) {
  const { cx, cy, r } = GLOBE;
  g.over(box(cx - 18, 83, 36, 5), "c").over(box(cx - 13, 79, 26, 5), "e").over(box(cx - 4, 70, 8, 10), "c");
  // what holds it goes round its right side
  const ring: Inside = inside(without(oval(cx, cy, r + 5), oval(cx, cy, r + 2.4)), (i, j) => i - cx > -9 - (j - cy) * 0.25);
  g.over(ring, "m", "a", "b");
  ball(g, cx, cy, r, turned);
  return g.over(box(cx - 11, cy - r - 4, 5, 4), "m", "a", "b");
}

/* ── the bird ── */

/** sitting, looking left: `blink`, and `down`, how far its head's down */
export const PERCHED = { w: 42, h: 32, feet: { x: 17, y: 31 } };
export function perched(blink = false, down = 0, g = new Sheet(PERCHED.w, PERCHED.h, 2)) {
  // its feet, tail, body and head
  for (const x of [15, 21]) g.rect(x, 26, 1, 5, "z").rect(x - 2, 30, 4, 1, "z");
  g.over(limb([[28, 21, 3], [39, 28, 2]]), "y", "x", "z");
  const body = either(limb([[15, 14, 7.6], [20, 18, 8.4], [27, 21, 4.6]]));
  g.over(body, "x", "w", "y").tint(body, (i, j) => (j - 19) * 1.1 + (17 - i) * 0.62 > 1.5 && "v");
  const head: Inside = oval(12.5, 9 + down, 7.6, 7.2);
  g.put(1, 8 + down, ["...zz", ".zzzz", "zzzzz", "..zzz"]).shape(head, "x", "w", "x").tint(head, (i, j) => (j > 11 + down && i < 13 ? "v" : undefined));
  g.rect(8, 7 + down, 3, blink ? 1 : 3, "k");
  if (!blink) g.set(8, 7 + down, "n");
  // its wing's folded
  g.over(limb([[19, 15, 4.6], [26, 19, 4], [34, 25, 1.4]]), "y", "w", "z");
  return g.rect(22, 18, 6, 1, "z").rect(25, 21, 6, 1, "z").rect(20, 15, 5, 1, "z");
}

export const FLYING = { w: 74, h: 70, feet: { x: 37, y: 55 } };
/** and flying, up and to the left. `flap`: its wings, 1 right up to -1 right down */
export function flying(flap: number, g = new Sheet(FLYING.w, FLYING.h)) {
  const [cx, cy] = [35, 37];
  const wing = (far: boolean): Inside => {
    const up = -1.45 + (1 - flap) * 1.25 + (far ? 0.35 : 0);
    const [x, y, long] = [cx + 3 + (far ? 3 : 0), cy - 3, far ? 26 : 31];
    const [c, s] = [Math.cos(up), Math.sin(up)];
    return inside(oval(x, y, long + 3), (i, j) => {
      const [dx, dy] = [i + 0.5 - x, j + 0.5 - y];
      const [u, v] = [dx * c + dy * s, dy * c - dx * s];
      // (round at its shoulder, its feathers' tips trailing)
      const half = 8.4 * Math.sqrt(Math.max(0, 1 - (u / long) ** 2)) * Math.min(1, Math.sqrt(Math.max(0, (u + 5) / 9))) + 0.5;
      const tips = u > 7 ? Math.abs(((u - 7) % 6) - 3) * 0.7 : 0;
      return u > -5 && u < long && v - 2.4 > -half && v - 2.4 < half - (far ? 0.4 : 0) - 2 + tips;
    });
  };
  for (const x of [2, 7]) g.rect(cx + x, cy + 9, 1, 9, "z").rect(cx + x - 2, cy + 17, 4, 1, "z");
  g.over(wing(true), "z", "y", "z");
  g.over(limb([[cx + 8, cy + 6, 3.2], [cx + 25, cy + 16, 4.6]]), "y", "x", "z");
  const body = limb([[cx - 5, cy - 1, 8.2], [cx + 9, cy + 6, 6]]);
  g.over(body, "x", "w", "y").tint(body, (i, j) => (j - cy - 4) * 1.1 + (cx - i) * 0.4 > 0 && "v");
  const head: Inside = oval(cx - 12, cy - 6.5, 7.4);
  g.put(cx - 24, cy - 8, ["...zz", ".zzzz", "zzzzz", "..zzz"]).shape(head, "x", "w", "x").tint(head, (i, j) => (j > cy - 4 && i < cx - 11 ? "v" : undefined));
  g.rect(cx - 16, cy - 9, 3, 3, "k").set(cx - 16, cy - 9, "n");
  return g.over(wing(false), "y", "w", "z");
}

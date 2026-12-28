import { clamp, easeInOut, share } from "../../passage/stage";
import { Easel } from "../easel";

/**
 * What's being made, on a tray: each drawn as far as it's got through its three
 * steps, one after another (0 to 1 for each). No React in here, so Node can draw
 * it out.
 */

/** how far it's got through each step */
export type Steps = readonly [number, number, number];

/** a shade of a ramp, dark to light, by how much light there is on it. It's only
 *  mixed where two meet, so it's smooth and not a rock */
function shade(ramp: string, light: number, i: number, j: number) {
  const at = clamp(light, 0, 0.999) * ramp.length;
  const [step, part] = [Math.floor(at), at % 1];
  const up = part > 0.62 && Easel.dots(i, j, (part - 0.62) / 0.38) ? 1 : 0;
  return ramp[Math.min(ramp.length - 1, step + up)];
}

/** how far a number is from a whole one */
const off = (n: number) => Math.abs(n - Math.round(n));

const [RAW, SWEET, GOLDEN, CRUMB] = ["bmmaan", "zyxxv", "zyyxxv", "szzyyx"];

/** how tall a bun is once it's baked, for one that's 1 across from its middle */
const TALLEST = 1.26;

/**
 * A pineapple bun, sat on `foot`, `r` across from its middle at `cx`: a ball of
 * dough that rises, has its crust laid on and scored, and bakes, which puffs it up
 * again and opens the crust along the lines
 */
export function bun(easel: Easel, cx: number, foot: number, r: number, [rise, crust, bake]: Steps) {
  const risen = 0.62 * easeInOut(rise) + 0.38 * easeInOut(share(bake, 0, 0.75));
  const wide = r * (0.74 + 0.26 * risen);
  const tall = r * (0.36 + (TALLEST - 0.36) * risen);
  // the crust's let down from over it, and then scored from its left
  const laid = easeInOut(share(crust, 0, 0.5));
  const up = Math.round((1 - laid) * r * 0.8);
  const scored = share(crust, 0.5, 1);
  const dome = (i: number, j: number) => {
    const [u, v] = [(i + 0.5 - cx) / wide, (foot - j - 0.5) / tall];
    // (a bit fuller than round, and tucked in at its foot)
    const edge = v < 0.16 ? 0.9 + v * 0.62 : Math.sqrt(Math.max(0, 1 - ((v - 0.16) / 0.84) ** 2.3));
    return v >= 0 && Math.abs(u) <= edge && edge * wide > 2 ? { u, v, edge, light: 0.3 + 0.5 * v - 0.3 * u + 0.18 * (1 - u * u * 1.6) } : null;
  };
  easel.shape(cx - wide - 1, foot - tall - 1, wide * 2 + 3, tall + 2, (i, j) => {
    const at = dome(i, j);
    if (!at) return;
    return Easel.dots(i, j, share(bake, 0.3, 0.95) * 1.1) ? shade(CRUMB, at.light + 0.2, i, j) : shade(RAW, at.light + 0.08, i, j);
  });
  if (crust <= 0) return;
  const hem = (u: number) => 0.24 + 0.045 * Math.sin(u * 9 + cx);
  easel.shape(cx - wide - 1, foot - tall - 1 - up, wide * 2 + 3, tall + 2, (i, j) => {
    const at = dome(i, j + up);
    if (!at || at.v < hem(at.u)) return;
    const { u, v, edge } = at;
    let { light } = at;
    // what it hangs over is in its shade
    if (v < hem(u) + 1.4 / tall) return "z";
    const round = Math.asin(clamp(u / Math.max(edge, 0.05), -1, 1)) * 1.62;
    const over = v * 2.7;
    const crack = Math.min(off(round + over), off(round - over));
    const open = 0.05 + 0.05 * bake;
    if (u * 0.5 + 0.5 < scored * 1.05 && crack < open) return bake > 0.5 ? "z" : "y";
    // (it catches the light along the cracks as they open)
    if (bake > 0.35 && crack < open + 0.05 && u * 0.5 + 0.5 < scored * 1.05) light += 0.16;
    return Easel.dots(i, j, share(bake, 0.05, 0.8) * (1.3 - 0.4 * v)) ? shade(GOLDEN, light + 0.02, i, j) : shade(SWEET, light + 0.3, i, j);
  });
}

/** a tray, its top at `y` */
export function tray(easel: Easel, x: number, y: number, w: number) {
  easel.rect(x - 2, y, w + 4, 2, "a").rect(x - 2, y + 1, w + 4, 1, "m");
  return easel.box(x + 1, y + 2, w - 2, 4, "b", "m", "c");
}
/** and how deep it is */
export const TRAY = 6;

/** buns along a tray that's `w` wide with its top at `foot`, `many` of them. They
 *  don't all rise as one */
export function buns(easel: Easel, x: number, foot: number, w: number, many: number, steps: Steps) {
  const each = w / many;
  const r = each / 2 - 1.5;
  for (let n = 0; n < many; n++) {
    const late = [0.08, 0, 0.14, 0.05, 0.1][n % 5];
    bun(easel, x + each * (n + 0.5), foot, r, steps.map((s) => share(s, late, 0.86 + late)) as unknown as Steps);
  }
  tray(easel, x, foot, w);
}

/** cookies, from right over them: `many` along a tray, `r` each once it's baked */
export function cookies(easel: Easel, x: number, y: number, w: number, h: number, many: number, [mix, press, bake]: Steps) {
  easel.box(x, y, w, h, "c", "a", "b").box(x + 3, y + 3, w - 6, h - 6, "k", "e", "c");
  const each = (w - 10) / many;
  for (let n = 0; n < many; n++) {
    // each is spooned on, one after another
    const on = share(mix * many, n, n + 1);
    if (on <= 0) continue;
    const late = [0.1, 0, 0.16, 0.05, 0.12][n % 5];
    const [flat, done] = [easeInOut(share(press, late, 0.8 + late)), share(bake, late, 0.84 + late)];
    const most = Math.min(each / 2 - 1.5, h / 2 - 5);
    const r = most * (0.5 + 0.3 * flat + 0.2 * easeInOut(done)) * (0.4 + 0.6 * easeInOut(on));
    const [cx, cy] = [x + 5 + each * (n + 0.5), y + h / 2 + (n % 2 ? 1 : -1)];
    easel.shape(cx - r - 3, cy - r - 3, r * 2 + 7, r * 2 + 7, (i, j) => {
      const [dx, dy] = [i + 0.5 - cx, j + 0.5 - cy];
      const turn = Math.atan2(dy, dx);
      // rough at first, rolled round, and ragged again once it's spread
      const rough = 0.09 * (1 - share(press, 0, 0.4)) + 0.045 * done;
      const edge = r * (1 + rough * (Math.sin(turn * 3 + n * 2) + 0.7 * Math.sin(turn * 7 + n)));
      const d = Math.hypot(dx, dy) / edge;
      if (d > 1) return d < 1 + 1.6 / edge && dx + dy > 0 && "0";
      // a ball's lit as one, and what's flat only along its edge
      const light = 0.62 - ((dx + dy) / edge) * (0.34 - 0.2 * flat) - (d > 1 - 1.6 / edge ? 0.24 : 0);
      // pressed with a fork, both ways
      const [a, b] = [Math.abs(dx) < edge * 0.62, Math.abs(dy) < edge * 0.62];
      const fork = flat > 0.5 && a && b && (Math.abs(((dx + 40) % 4) - 2) < 0.6 || Math.abs(((dy + 40) % 4) - 2) < 0.6);
      const crumbs = Math.abs(Math.sin(i * 12.9 + j * 78.2) * 43758.5) % 1 > 0.93;
      if (Easel.dots(i, j, share(done, 0.1, 0.95) * (0.62 + d * 0.75) + share(done, 0.7, 1) * 0.5)) return crumbs ? "z" : shade("zyyxxv", light - (fork ? 0.26 : 0) - d * d * 0.18 * done, i, j);
      return crumbs ? "m" : shade("bmmaan", light - (fork ? 0.24 : 0), i, j);
    });
  }
}

/** cookies again, from the front this time: `many` along a tray with its top at
 *  `foot`, that starts at `x` and is `w` wide */
export function cookiesOn(easel: Easel, x: number, foot: number, w: number, many: number, [mix, press, bake]: Steps) {
  const each = w / many;
  for (let n = 0; n < many; n++) {
    const on = easeInOut(share(mix * many, n, n + 1));
    if (on <= 0) continue;
    const late = [0.1, 0, 0.16, 0.05][n % 4];
    const [flat, done] = [easeInOut(share(press, late, 0.8 + late)), share(bake, late, 0.84 + late)];
    const wide = (each / 2 - 2) * (0.56 + 0.3 * flat + 0.14 * easeInOut(done)) * (0.5 + 0.5 * on);
    const tall = (each / 2 - 2) * (1.12 - 0.56 * flat + 0.06 * done) * on;
    const cx = x + each * (n + 0.5);
    easel.shape(cx - wide - 1, foot - tall - 2, wide * 2 + 3, tall + 3, (i, j) => {
      const [u, v] = [(i + 0.5 - cx) / wide, (foot - j - 0.5) / tall];
      const lump = 1 + 0.05 * Math.sin(i * 0.9 + n * 2);
      if (v < 0 || Math.abs(u) ** (2 + flat) + (Math.abs(v - 0.42) / (0.58 * lump)) ** (2 + flat) > 1) return;
      // the fork's marks along its top
      const fork = flat > 0.5 && v > 0.66 && Math.abs(u) < 0.6 && (Math.round(i - cx) + 60) % 5 === 0;
      const light = 0.3 + 0.55 * v - 0.26 * u - (fork ? 0.4 : 0);
      if (Easel.dots(i, j, share(done, 0.1, 0.95) * (0.7 + Math.abs(u) * 0.6))) return shade("szyyxv", light + 0.08, i, j);
      return shade("bmmaan", light + 0.08, i, j);
    });
  }
  tray(easel, x, foot, w);
}

/** a flatbread with peppers and eggs piled on it, that's folded over them */
export function wrap(easel: Easel, cx: number, foot: number, r: number, [fry, scramble, fold]: Steps) {
  const shut = easeInOut(fold);
  const bread = (tall: number, front: boolean) =>
    easel.shape(cx - r - 1, foot - tall - 1, r * 2 + 3, tall + 2, (i, j) => {
      const [u, v] = [(i + 0.5 - cx) / r, (foot - j - 0.5) / tall];
      const edge = Math.sqrt(Math.max(0, 1 - Math.max(0, v - 0.12) ** 2 / 0.78)) * (v < 0.12 ? 0.86 + v * 1.17 : 1);
      if (v < 0 || Math.abs(u) > edge) return;
      const rim = Math.abs(u) > edge - 2.4 / r || v > 1 - 3 / tall;
      const scorched = Math.sin(i * 0.31 + (front ? 2 : 0)) * Math.sin(j * 0.52 + i * 0.12) > 0.72;
      if (scorched) return front ? "z" : "c";
      return shade(front ? "bmaan" : "cbbmm", (rim ? 0.75 : 0.42) + v * 0.2 - u * 0.24, i, j);
    });
  bread(r * 0.62, false);
  // what's in it, a lump at a time
  const lump = (n: number, on: number, ramp: string, size: number, row: number) => {
    if (on <= 0) return;
    const across = (((n * 0.618) % 1) * 2 - 1) * r * (0.72 - row * 0.2);
    const [x, y] = [cx + across, foot - r * (0.34 + row * 0.13) - (1 - on) ** 2 * 26];
    easel.shape(x - size - 1, y - size - 1, size * 2 + 3, size * 2 + 3, (i, j) => {
      const [dx, dy] = [i + 0.5 - x, j + 0.5 - y];
      if (Math.hypot(dx, dy * 1.25) > size * (1 + 0.16 * Math.sin(Math.atan2(dy, dx) * 3 + n))) return;
      return shade(ramp, 0.56 - (dx + dy * 1.4) / (size * 3.2), i, j);
    });
  };
  const peppers = 11;
  const egged = 9;
  for (let n = 0; n < peppers; n++) lump(n, easeInOut(share(fry * 1.3, (n / peppers) * 1, (n / peppers) * 1 + 0.3)), "zyyx", 6, (n % 3) * 0.6);
  for (let n = 0; n < egged; n++) lump(n + 3, easeInOut(share(scramble * 1.3, n / egged, n / egged + 0.3)), n % 3 ? "xvvnn" : "yxx", n % 3 ? 6.6 : 4.6, 1.1 + (n % 3) * 0.7);
  bread(r * (0.13 + 0.33 * shut), true);
}

/** goes round what's been painted as scissors would: its own edge first, or a pale
 *  one's lost on the paper, and then the paper */
export function snip(easel: Easel) {
  const { w, h } = easel;
  const on = easel.copy();
  const has = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && on[y * w + x] !== 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (has(x, y)) continue;
      let near = 9;
      for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (has(x + i, y + j)) near = Math.min(near, Math.max(Math.abs(i), Math.abs(j), (Math.abs(i) + Math.abs(j)) * 0.72));
      if (near > 3) continue;
      easel.set(x, y, near <= 1 ? "k" : has(x - 3, y) || has(x, y - 3) || has(x - 2, y - 2) ? "m" : "a");
    }
}

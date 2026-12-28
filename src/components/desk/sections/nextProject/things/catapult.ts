import type { Easel } from "../../next/easel";
import { SOUNDS } from "../sounds";
import { share } from "../turn";
import { CATAPULT, MELON, TIPPED, catapult as drawn, cupAt, tone } from "./catapultArt";
import { chance, soft, type Thing } from "./thing";

/** The Catapult. It throws its melon at you, and the next page's
 *  what's in that. */

const [WOUND, LETS_GO, OFF, HITS] = [360, 420, 485, 960];
const OPENS = 520;

/** a melon's face, `SIDE` across, worked out the once: how far round it each place is,
 *  how much of a stripe there has to be there to show, and how it's lit */
const SIDE = 224;
let face: { round: Float32Array; least: Float32Array; light: Float32Array } | null = null;
function faceOf() {
  if (face) return face;
  face = { round: new Float32Array(SIDE * SIDE), least: new Float32Array(SIDE * SIDE), light: new Float32Array(SIDE * SIDE).fill(-9) };
  for (let j = 0; j < SIDE; j++)
    for (let i = 0; i < SIDE; i++) {
      const [u, v] = [((i + 0.5) / SIDE) * 2 - 1, ((j + 0.5) / SIDE) * 2 - 1];
      const deep = 1 - u * u - v * v;
      if (deep < 0) continue;
      const at = j * SIDE + i;
      const z = Math.sqrt(deep);
      const [along, across] = [u * TIPPED.cos + v * TIPPED.sin, v * TIPPED.cos - u * TIPPED.sin];
      const jag = Math.abs(((along * 5 + 20) % 1) - 0.5) + Math.abs(((along * 11.7 + 20) % 1) - 0.5) * 0.5;
      face.round[at] = Math.atan2(across, z);
      face.least[at] = 0.35 - jag * 0.9 + Math.abs(along) * 0.35;
      face.light[at] = z * 0.62 - u * 0.5 - v * 0.6;
    }
  return face;
}

/** the melon, `r` across from (`cx`, `cy`): turned by `spin`, and `dim`, how much light
 *  it's out of */
function melon(easel: Easel, cx: number, cy: number, r: number, spin: number, dim: number) {
  const { round, least, light } = faceOf();
  const scale = SIDE / (r * 2);
  const [left, right] = [Math.max(0, Math.floor(cx - r)), Math.min(easel.w, Math.ceil(cx + r))];
  for (let y = Math.max(0, Math.floor(cy - r)); y < Math.min(easel.h, cy + r); y++) {
    const row = Math.floor((y + 0.5 - cy + r) * scale) * SIDE;
    if (row < 0 || row >= SIDE * SIDE) continue;
    for (let x = left; x < right; x++) {
      const col = Math.floor((x + 0.5 - cx + r) * scale);
      if (col < 0 || col >= SIDE) continue;
      const lit = light[row + col];
      if (lit > -9) easel.set(x, y, tone(lit - dim, Math.sin((round[row + col] + spin) * 7) > least[row + col]));
    }
  }
}

/** what flies out of it as it opens */
const BITS = Array.from({ length: 16 }, (_, n) => ({ way: ((n + 0.7 * chance(n, 3)) / 16) * Math.PI * 2, far: 0.5 + chance(n, 7) * 0.8, size: 2 + Math.round(chance(n, 11) * 4), ink: "vxjkx"[n % 5] }));

export const catapult: Thing = {
  w: CATAPULT.w,
  h: CATAPULT.h,
  top: 26,
  rest: () => drawn(),
  // (its arm gives, and springs back)
  hover: { ms: 1000, draw: (t) => drawn(Math.max(-0.2, t < 0.45 ? 0.6 * soft(t / 0.45) : 0.6 * Math.cos((t - 0.45) * 17) * (1 - (t - 0.45) / 0.55) ** 2)) },
  before: HITS,
  after: OPENS,
  sounds: SOUNDS.catapult,
  trick(on) {
    const [mx, my] = [on.w / 2, on.h / 2];
    /** as big as it has to be to be all there is */
    const most = Math.hypot(mx, my) * 1.12;
    const cup = { x: on.x + CATAPULT.x, y: on.y + cupAt(-0.8).y };
    faceOf();
    let all: Uint32Array | null = null;
    return {
      itself(at) {
        if (at < LETS_GO) return drawn(soft(share(at, 0, WOUND)));
        // over the top, and it shakes where it stops
        const t = at - LETS_GO;
        return t < 80 ? drawn(1 - 2 * (t / 80) ** 1.5, at < OFF) : drawn(-1 + 0.12 * Math.abs(Math.sin((t - 80) / 38)) * Math.exp(-(t - 80) / 130), false);
      },
      over(easel, at) {
        if (at < OFF) return;
        const t = share(at, OFF, HITS);
        const r = MELON * (most / MELON) ** (t ** 1.2);
        const over = t ** 1.3;
        const since = at - HITS;
        // (it's got to the window: it stays like that)
        if (all) easel.paste(all);
        else melon(easel, cup.x + (mx - cup.x) * over, cup.y + (my - cup.y) * over - 34 * Math.sin(Math.PI * t) * (1 - t * 0.4), r, 0.5 + t * 4, 0.95 * t);
        if (since >= 0) all ??= easel.copy();
        const open = share(since, 30, OPENS);
        if (!open) return;
        // it's open from the middle: its flesh, its pale rind, and the next page in it
        const hole = most * open ** 1.5 * 1.1 + 3;
        const [flesh, rind] = [8 + 22 * open, 4 + 8 * open];
        const [near, past] = [hole * 0.88, hole * 1.14 + flesh + rind];
        for (let y = Math.max(0, Math.floor(my - past)); y < Math.min(on.h, my + past); y++) {
          const dy = y + 0.5 - my;
          // (all of the row that's well inside it, at once)
          const clear = Math.floor(Math.sqrt(Math.max(0, near * near - dy * dy)));
          if (clear) easel.erase(mx - clear, y, clear * 2, 1);
          for (let x = Math.max(0, Math.floor(mx - past)); x < Math.min(on.w, mx + past); x++) {
            const dx = x + 0.5 - mx;
            if (Math.abs(dx) < clear) {
              x = Math.floor(mx + clear) - 1;
              continue;
            }
            const far = Math.sqrt(dx * dx + dy * dy);
            if (far > past) continue;
            // (it doesn't break evenly)
            const way = Math.atan2(dy, dx);
            const edge = hole * (1 + 0.07 * Math.sin(way * 5 + 1) + 0.05 * Math.sin(way * 11 + 2));
            if (far < edge) easel.put(x, y, 0);
            else if (far < edge + flesh) easel.set(x, y, far < edge + 2 ? "w" : "x");
            else if (far < edge + flesh + rind) easel.set(x, y, "v");
          }
        }
        for (const { way, far, size, ink } of BITS) {
          const gone = (hole + 14) * far * 1.25;
          const [x, y] = [mx + Math.cos(way) * gone, my + Math.sin(way) * gone + 60 * open * open];
          easel.rect(x, y, size, size, ink).rect(x, y, size, 1, ink === "k" ? "j" : "v");
        }
      },
    };
  },
};

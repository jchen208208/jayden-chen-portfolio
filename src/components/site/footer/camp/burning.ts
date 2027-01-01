/**
 * A fire, a pixel at a time: how hot it is at each one, by a few layers of noise
 * going up through a shape that narrows to its tips. Imports nothing.
 */

/** a pixel's worth of noise, always the same for the same place */
const speck = (x: number, y: number) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const ease = (t: number) => t * t * (3 - 2 * t);
/** and smooth in between */
function noise(x: number, y: number) {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [ease(x - i), ease(y - j)];
  const top = speck(i, j) * (1 - u) + speck(i + 1, j) * u;
  const foot = speck(i, j + 1) * (1 - u) + speck(i + 1, j + 1) * u;
  return top * (1 - v) + foot * v;
}

/** its shades, from the hottest out: the letter, and how hot it has to be */
const SHADES = [
  ["n", 0.66],
  ["v", 0.52],
  ["w", 0.4],
  ["x", 0.23],
  ["y", 0.09],
  ["r", 0],
] as const;

/** the sheet it's on, and how wide and tall the fire itself is in the middle of the foot
 *  of that. There's room round it for it to lean and leap in: it's never cut off */
type Fire = { w: number; h: number; wide: number; high: number };

/** how far either side it reaches, `up` of the way to its tips: widest a bit
 *  over its foot, and drawn in from there */
const body = (up: number) => (up >= 1 ? 0 : up < 0.2 ? 0.66 + 0.34 * Math.sin((up / 0.2) * (Math.PI / 2)) : Math.cos(((up - 0.2) / 0.8) * (Math.PI / 2)) ** 0.75);

/** the fire `t` seconds in */
export function flames({ w, h, wide, high }: Fire, t: number, put: (x: number, y: number, ink: string) => void) {
  const mid = w / 2;
  for (let y = 0; y < h; y++) {
    const up = (h - 1 - y) / (high - 1);
    // it licks from side to side, more the higher it is
    const lick = (noise(y * 0.03 + t * 1.5, 71) - 0.5) * 1.35 * up + Math.sin(t * 1.3 - up * 3) * 0.14 * up;
    // (its tips go out before they've got far)
    const cools = Math.max(0, up - 0.8) * 1.4;
    for (let x = 0; x < w; x++) {
      const across = (x + 0.5 - mid) / (wide / 2) - lick;
      // the tongues: long thin noise, going up
      const tongue = noise(x * 0.15 + 40, y * 0.055 + t * 2.7) * 0.66 + noise(x * 0.3 + 9, y * 0.12 + t * 4.2) * 0.34;
      const out = Math.abs(across) / Math.max(0.04, body(up) * 0.92);
      // hottest low in the middle
      const deep = Math.hypot(across * 1.05, (up - 0.14) * 1.25);
      // (they part at its edges: there's never a hole in the middle of it)
      const part = (tongue - 0.3) * (0.2 + up * 1.25) * (0.5 + 0.5 * Math.min(1, out * 1.3));
      const hot = Math.min(1.02 - out ** 1.5 * 0.95, 1.12 - deep) - part - cools;
      const shade = SHADES.find(([, least]) => hot > least);
      if (shade) put(x, y, shade[0]);
    }
  }
}

/** a spark: where it is on the way up, `t` seconds in, and how bright */
export function sparks(count: number, wide: number, high: number, t: number, put: (x: number, y: number, ink: string) => void) {
  for (let i = 0; i < count; i++) {
    const lives = 2.2 + speck(i, 1) * 1.9;
    const at = (t + speck(i, 2) * lives) / lives;
    const [turn, gone] = [Math.floor(at), at % 1];
    const from = (speck(i, turn + 7) - 0.5) * wide * 0.5;
    const x = wide / 2 + from * (1 + gone * 0.9) + Math.sin(gone * 7 + i * 2) * (2 + gone * 5);
    const y = high * (1 - ease(gone) * (0.75 + speck(i, turn + 3) * 0.25));
    if (gone > 0.94) continue;
    put(Math.round(x), Math.round(y), gone < 0.35 ? "w" : gone < 0.65 ? "x" : gone < 0.85 ? "y" : "r");
  }
}

/** the smoke off it `t` seconds in, on a sheet `w` by `h`: one thin ribbon from the middle
 *  of the foot of that, curling more the higher it gets, and wider, till it's gone */
export function smoke({ w, h }: { w: number; h: number }, t: number, put: (x: number, y: number, ink: string) => void) {
  for (let y = 0; y < h; y++) {
    const up = (h - 1 - y) / (h - 1);
    const curl = Math.sin(up * 7.5 - t * 0.62) * (1 + 6.5 * up) + Math.sin(up * 17 - t * 0.9) * 1.5 * up - up * up * 9;
    const half = (1 + 4.4 * up * (0.55 + 0.9 * noise(y * 0.06 + t * 0.8, 23))) * Math.min(1, up * 8) * Math.min(1, (1 - up) * 2);
    if (half < 0.45) continue;
    const mid = w / 2 + curl;
    const [from, to] = [Math.round(mid - half), Math.round(mid + half)];
    // thinner at its edges, and all of it thinner higher up
    const [core, edge] = up < 0.4 ? ["a", "b"] : up < 0.68 ? ["m", "d"] : ["b", "c"];
    for (let x = from; x <= to; x++) put(x, y, to - from > 2 && (x === from || x === to) ? edge : core);
  }
}

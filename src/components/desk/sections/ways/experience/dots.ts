import { mulberry32 } from "@/lib/svg";
import { clamp, easeInOut, mix, packed, share, type Rgb } from "../../passage/stage";

/**
 * A grey picture as a field of dots, and the dots of one picture going to make
 * the next. No DOM: it's drawn into plain pixels, one to a CSS px.
 */

/** px between dots, and across one */
const STEP = 4;
const DOT = 2;
/** how many brightnesses a dot can be */
const LEVELS = 8;
/** 8 × 8 ordered dither, as the skyline's */
const BAYER = Array.from({ length: 64 }, (_, i) => {
  const [x, y] = [i % 8, i >> 3];
  let v = 0;
  for (let bit = 0; bit < 3; bit++) v |= ((((x ^ y) >> bit) & 1) << (5 - bit * 2)) | (((y >> bit) & 1) << (4 - bit * 2));
  return (v + 0.5) / 64;
});

/** a picture's greys, 0 to 1, added up from its top left corner: the average of
 *  any part of it is then four look-ups */
export type Tones = { w: number; h: number; sums: Float64Array };
export function tonesOf(w: number, h: number, grey: (i: number) => number): Tones {
  const sums = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += grey(y * w + x) / 255;
      sums[(y + 1) * (w + 1) + x + 1] = sums[y * (w + 1) + x + 1] + row;
    }
  }
  return { w, h, sums };
}

export type Dots = { many: number; x: Int16Array; y: Int16Array; level: Uint8Array };

/** how tall a picture stands in a window of `w` by `h`: its own shape, squashed
 *  a little to fit, and past that it loses some off the top */
const SQUASH = 0.86;
export function tall({ w: tw, h: th }: { w: number; h: number }, w: number, h: number) {
  const own = (th / tw) * w;
  return Math.max(Math.min(own, h), own * SQUASH);
}

/** a picture's dots, `w` wide, standing on the bottom of `h` */
export function dotsOf(tones: Tones, w: number, h: number): Dots {
  const { w: tw, h: th, sums } = tones;
  const high = tall(tones, w, h);
  const [sx, sy, top] = [tw / w, th / high, h - high];
  const most = Math.ceil(w / STEP) * Math.ceil(h / STEP);
  const [xs, ys, levels] = [new Int16Array(most), new Int16Array(most), new Uint8Array(most)];
  let many = 0;
  for (let j = 0; j * STEP < h; j++) {
    const from = Math.round((j * STEP - top) * sy);
    if (from < 0) continue;
    const y0 = Math.min(th - 1, from) * (tw + 1);
    const y1 = Math.min(th, Math.max(from + 1, Math.round(((j + 1) * STEP - top) * sy))) * (tw + 1);
    for (let i = 0; i * STEP < w; i++) {
      const x0 = Math.min(tw - 1, Math.round(i * STEP * sx));
      const x1 = Math.min(tw, Math.max(x0 + 1, Math.round((i + 1) * STEP * sx)));
      const grey = (sums[y1 + x1] - sums[y0 + x1] - sums[y1 + x0] + sums[y0 + x0]) / (((y1 - y0) / (tw + 1)) * (x1 - x0));
      if (grey <= BAYER[(j % 8) * 8 + (i % 8)]) continue;
      xs[many] = i * STEP + 1;
      ys[many] = j * STEP + 1;
      levels[many++] = Math.min(LEVELS - 1, Math.floor(grey * LEVELS));
    }
  }
  return { many, x: xs.slice(0, many), y: ys.slice(0, many), level: levels.slice(0, many) };
}

/* ── what they're drawn in ─────────────────────────────────────────────────── */

/** shades between one brightness and the next, and how many steps of dimming */
const FINE = 4;
const DIMS = 32;

/** the pixels being drawn, and how bright a dot is anywhere in them */
export type Plate = {
  w: number;
  h: number;
  pixels: Uint32Array;
  /** 0 to 1 across and down it, times `DIMS` */
  across: Float32Array;
  down: Float32Array;
  /** a colour for every shade and dimming */
  inks: Uint32Array;
};

/** `column`: how wide the list or page in the middle is, and how much of the
 *  light's left under it */
export function plateOf(w: number, h: number, pixels: Uint32Array, column: { wide: number; under: number }): Plate {
  const across = Float32Array.from({ length: w }, (_, x) => {
    const out = easeInOut(share(Math.abs(x + 0.5 - w / 2), column.wide / 2 - 16, column.wide / 2 + 64));
    return column.under + (1 - column.under) * out;
  });
  // it comes out of the dark at the top
  const down = Float32Array.from({ length: h }, (_, y) => DIMS * share(y, 0, h * 0.12));
  return { w, h, pixels, across, down, inks: new Uint32Array(LEVELS * FINE * (DIMS + 1)) };
}

/** the light's changed: `glow`, and `pale` for where it's strongest */
export function light({ inks }: Plate, glow: Rgb, pale: Rgb) {
  for (let shade = 0; shade < LEVELS * FINE; shade++) {
    const level = Math.min(1, shade / FINE / (LEVELS - 1));
    const alpha = 0.34 + 0.62 * level;
    const [r, g, b] = mix(glow, pale, 0.5 * share(level, 0.8, 1));
    for (let dim = 0; dim <= DIMS; dim++) {
      inks[shade * (DIMS + 1) + dim] = ((packed([r, g, b]) & 0xffffff) | (Math.round((alpha * dim * 255) / DIMS) << 24)) >>> 0;
    }
  }
}

function dot({ w, h, pixels, across, down, inks }: Plate, x: number, y: number, shade: number) {
  if (x < 0 || y < 0 || x > w - DOT || y > h - DOT) return;
  const ink = inks[shade * (DIMS + 1) + ((across[x] * down[y]) | 0)];
  const at = y * w + x;
  pixels[at] = pixels[at + 1] = pixels[at + w] = pixels[at + w + 1] = ink;
}

export function still(plate: Plate, { many, x, y, level }: Dots) {
  plate.pixels.fill(0);
  for (let i = 0; i < many; i++) dot(plate, x[i], y[i], level[i] * FINE);
}

/* ── one picture's dots making the next ────────────────────────────────────── */

/** dots are paired off within upright strips this many px wide, more or less */
const STRIP = 28;
/** how much of the change one dot's own move takes */
const MOVE = 0.34;
/** how a move goes, and how far through its hop it is, looked up */
const TICKS = 256;
const EASE = Float32Array.from({ length: TICKS + 1 }, (_, i) => easeInOut(i / TICKS));
const HOP = Float32Array.from({ length: TICKS + 1 }, (_, i) => Math.sin((Math.PI * i) / TICKS) ** 1.3);

export type Change = (plate: Plate, p: number) => void;

/** the order to take dots in: strip by strip from the left, as many dots in
 *  each, and up each from the bottom */
function inStrips({ many, x, y }: Dots, strips: number) {
  const order = Array.from({ length: many }, (_, i) => i).sort((a, b) => x[a] - x[b] || y[b] - y[a]);
  return Array.from({ length: strips }, (_, s) =>
    order.slice(Math.round((s * many) / strips), Math.round(((s + 1) * many) / strips)).sort((a, b) => y[b] - y[a] || x[a] - x[b]),
  );
}

/** from `before` to `after`: the change comes up from the bottom of the window
 *  with the page, dots hopping out of the one and into the other as it gets to
 *  them */
export function change(before: Dots, after: Dots, w: number, h: number): Change {
  const strips = Math.round(w / STRIP);
  const [from, to] = [inStrips(before, strips), inStrips(after, strips)];
  const most = from.reduce((sum, strip, s) => sum + Math.max(strip.length, to[s].length), 0);
  const cols = 9;
  const data = new Float32Array(most * cols);
  const rnd = mulberry32(31);
  let many = 0;
  from.forEach((strip, s) => {
    const into = to[s];
    if (!strip.length || !into.length) return;
    const n = Math.max(strip.length, into.length);
    for (let i = 0; i < n; i++) {
      // (whichever there are fewer of, some go two to a place)
      const a = strip[Math.floor((i * strip.length) / n)];
      const b = into[Math.floor((i * into.length) / n)];
      const late = share(h - (before.y[a] + after.y[b]) / 2, 0, h) * 0.78 + rnd() * 0.22;
      const side = (rnd() + rnd() - 1) * 90;
      data.set([before.x[a], before.y[a], after.x[b] - before.x[a], after.y[b] - before.y[a], late * (1 - MOVE), side, -30 - 110 * rnd() * rnd(), before.level[a] * FINE, (after.level[b] - before.level[a]) * FINE], many++ * cols);
    }
  });
  return (plate, p) => {
    plate.pixels.fill(0);
    for (let i = 0, end = many * cols; i < end; i += cols) {
      const tick = (clamp((p - data[i + 4]) / MOVE, 0, 1) * TICKS) | 0;
      const [k, hop] = [EASE[tick], HOP[tick]];
      const x = Math.round(data[i] + data[i + 2] * k + data[i + 5] * hop);
      const y = Math.round(data[i + 1] + data[i + 3] * k + data[i + 6] * hop);
      dot(plate, x, y, (data[i + 7] + data[i + 8] * k) | 0);
    }
  };
}

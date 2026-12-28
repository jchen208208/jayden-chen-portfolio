import { mulberry32 } from "@/lib/svg";
import { clamp, easeInOut, packed, parse, share } from "../../passage/stage";

/**
 * Steam that thickens into clouds till there's nothing else to be seen, and then
 * parts to the left and the right: what takes the kitchen to the places
 * (`becomes.ts`). In art pixels. No page in here, so Node can draw it out.
 */

/** where the steam comes off: its left end, its top and how wide it is, art px */
export type Source = { x: number; y: number; w: number };

/** the clouds are all across at the first of these, and part from the second */
export const SHUT = [0.49, 0.52] as const;
/** by when the wisps have gone; when the first cloud's begun and the last, how long
 *  one takes, and by when they've all gone */
const WISPS = 0.32;
const [FIRST, LAST] = [0.1, 0.33];
const GROWS = 0.19;
const GONE = 0.96;

/* ── a puff ── */

/** what they're shaded in, from the shade to the light: the desk's greys, and white */
const SHADES = ["#3a3a40", "#5a5a60", "#7b7b81", "#9c9ca2", "#c8c8ce", "#f4f4f6"].map((hex) => packed(parse(hex)));
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** whether a pixel's on in a tint that's `much` of it */
const dotted = (i: number, j: number, much: number) => much * 16 > BAYER[(j & 3) * 4 + (i & 3)] + 0.5;
/** the shade at `level` of those, with a little of the next dotted in between */
const shadeAt = (i: number, j: number, level: number) => {
  const at = clamp(level, 0, SHADES.length - 1.01);
  const much = clamp(((at % 1) - 0.5) * 2 + 0.5, 0, 1);
  return SHADES[Math.floor(at) + (dotted(i, j, much) ? 1 : 0)];
};

type Puff = { r: number; reach: Int16Array; pixels: Uint32Array };
const puffs = new Map<number, Puff>();
const TONES = 12;

/** a round of cloud `r` big, lit from the upper left. `tone`: 0's in the others'
 *  shade, and the last's in the light */
function puffOf(r: number, tone: number): Puff {
  const key = r * TONES + tone;
  const made = puffs.get(key);
  if (made) return made;
  const wide = r * 2;
  const pixels = new Uint32Array(wide * wide);
  const reach = new Int16Array(wide);
  const lit = (tone / (TONES - 1)) * 3.65;
  for (let j = 0; j < wide; j++) {
    const dy = (j + 0.5 - r) / r;
    const half = Math.round(Math.sqrt(Math.max(0, 1 - dy * dy)) * r);
    reach[j] = half;
    for (let i = r - half; i < r + half; i++) {
      const dx = (i + 0.5 - r) / r;
      // (how far it's towards the light: 1 at its upper left edge, -1 at the other)
      const towards = -dx * 0.5 - dy * 0.86;
      pixels[j * wide + i] = shadeAt(i, j, 0.5 + lit + (towards > 0 ? towards ** 1.6 * 1.8 : towards * 1.25));
    }
  }
  const puff = { r, reach, pixels };
  puffs.set(key, puff);
  return puff;
}

/* ── a cloud ── */

/** one of the rounds a cloud's made of, as if it were 1 wide each way: where from
 *  its middle, how big, and how much light's on it. The lowest are in front, and
 *  the finer ones are only there once it's a fair size */
type Round = { x: number; y: number; r: number; lit: number; fine?: boolean };
const lowestLast = (all: Round[]) => all.sort((a, b) => a.y - b.y);

/** which of the ones below are the finer ones */
const FINE = new Set([0, 2, 7, 9, 11]);
/** heaped up in the middle, and lying flat along its foot */
const heap = (rnd: () => number): Round[] => {
  const lean = (rnd() - 0.5) * 0.5;
  const top = [-0.34, 0.02, 0.36].map((x) => ({ x: x + lean * 0.5, y: -0.3 - (0.2 - Math.abs(x) * 0.42) - rnd() * 0.08, r: 0.27 + rnd() * 0.09 }));
  const body = [-0.56, -0.2, 0.2, 0.58].map((x) => ({ x: x + (rnd() - 0.5) * 0.12, y: -0.08 + rnd() * 0.08, r: 0.33 - Math.abs(x) * 0.12 + rnd() * 0.05 }));
  const foot = [-0.74, -0.4, 0.02, 0.42, 0.76].map((x) => ({ x: x + (rnd() - 0.5) * 0.1, y: 0.16 + rnd() * 0.06, r: 0.22 + (1 - Math.abs(x)) * 0.06 + rnd() * 0.04 }));
  const all = [...top, ...body, ...foot].map((round, n) => ({ ...round, fine: FINE.has(n) }));
  return lowestLast(all.map((round) => ({ ...round, lit: clamp(0.62 - round.y * 1.05 - round.x * 0.12 + (rnd() - 0.5) * 0.12, 0, 1) })));
};
/** and what's behind it, in its shade */
const behind = (rnd: () => number): Round[] =>
  lowestLast(
    [
      [-0.6, -0.4, 0.44],
      [0, -0.6, 0.46],
      [0.6, -0.4, 0.44],
      [-0.82, 0.14, 0.44],
      [0.82, 0.14, 0.44],
      [-0.3, 0.36, 0.42],
      [0.34, 0.36, 0.42],
      // and little ones round its edge
      [-1.12, -0.16, 0.24],
      [1.12, -0.16, 0.24],
      [-0.98, 0.5, 0.26],
      [0.98, 0.5, 0.26],
      [-0.34, -0.86, 0.26],
      [0.42, -0.82, 0.24],
    ].map(([x, y, r]) => ({ x: x + (rnd() - 0.5) * 0.16, y: y + (rnd() - 0.5) * 0.12, r: r * (1 + rnd() * 0.22), lit: 0.05 + rnd() * 0.14 - y * 0.12 })),
  );

/** where a cloud ends up, how big it is, where along the steam it comes off, and
 *  which side it goes off to */
type Cloud = { x: number; y: number; size: number; from: number; side: -1 | 1; near: number; row: number; front: Round[]; back: Round[] };

/** how many strands of steam come off something that wide */
const strandsOf = (wide: number) => clamp(Math.round(wide / 32), 3, 6);
/** how far away somewhere is for steam, which goes up sooner than down */
const far = (dx: number, dy: number) => Math.hypot(dx, dy * (dy > 0 ? 1.3 : 0.7));

export type Sky = { draw(q: number, from: Source): Uint32Array };

/** the whole bank of them, for a window `w` by `h` art px */
export function clouds(w: number, h: number): Sky {
  const rnd = mulberry32(31);
  const sky = new Uint32Array(w * h);
  const size = clamp(Math.min(w, h * 1.6) * 0.16, 44, 90);
  const [across, down] = [Math.round(w / (size * 1.42)) + 1, Math.round(h / (size * 0.68)) + 1];
  const bank: Cloud[] = Array.from({ length: across * down }, (_, k) => {
    const [row, col] = [Math.floor(k / across), k % across];
    const x = (col + (row % 2 ? 0.25 : -0.25)) / (across - 1) + (rnd() - 0.5) * 0.05;
    const y = (row + 0.1) / (down - 1) + (rnd() - 0.5) * 0.04;
    return { x: x * w, y: y * h, size: size * (0.92 + rnd() * 0.36), from: rnd(), side: x < 0.5 ? -1 : 1, near: rnd(), row, front: heap(rnd), back: behind(rnd) };
  });

  const blit = ({ r, reach, pixels }: Puff, cx: number, cy: number) => {
    const [left, top] = [cx - r, cy - r];
    for (let j = Math.max(0, -top); j < Math.min(r * 2, h - top); j++) {
      const from = Math.max(left + r - reach[j], 0);
      const to = Math.min(left + r + reach[j], w);
      if (to > from) sky.set(pixels.subarray(j * r * 2 + from - left, j * r * 2 + to - left), (top + j) * w + from);
    }
  };
  const draw = (rounds: readonly Round[], x: number, y: number, size: number) => {
    const full = share(size, 16, 58);
    for (const { fine, ...round } of rounds) {
      const r = Math.round(round.r * size * (fine ? full : 1.35 - 0.35 * full));
      if (r < 1) continue;
      blit(puffOf(r, Math.round((round.lit + (1 - round.lit) * 0.5 * (1 - full)) * (TONES - 1))), Math.round(x + round.x * size), Math.round(y + round.y * size));
    }
  };

  /** the steam, before it's thick: a few strands that wind their way up */
  const wisps = (q: number, { x, y, w: wide }: Source) => {
    const many = strandsOf(wide);
    for (let n = 0; n < many; n++) {
      const t = share(q, ((n * 2) % 3) * 0.02, WISPS);
      if (t <= 0) continue;
      const long = 58 + ((n * 2) % 3) * 14;
      const head = y + 10 - (1 - (1 - t) ** 2.4) * long * 1.7;
      const middle = x + ((n + 0.5) / many) * wide;
      for (let j = Math.max(0, Math.round(head)); j < Math.min(h, y + 10, head + long); j++) {
        const u = (j - head) / long;
        const at = middle + Math.sin(u * 10 + n * 2.1) * (2 + 3.6 * (1 - u));
        const half = 0.9 + 1.9 * Math.sin(Math.PI * u ** 0.8);
        // (it comes to nothing at either end)
        const thick = clamp(Math.min(u * 4, (1 - u) * 2.6, (y + 10 - j) / 9, (1 - t) * 5), 0, 1);
        for (let i = Math.max(0, Math.round(at - half)); i < Math.min(w, Math.round(at + half)); i++) if (dotted(i, j, thick)) sky[j * w + i] = SHADES[i < at ? 5 : 4];
      }
    }
  };

  return {
    draw(q, from) {
      sky.fill(0);
      if (q <= 0 || q >= 1) return sky;
      if (q < WISPS) wisps(q, from);
      const [mx, my] = [from.x + from.w / 2, from.y];
      const many = strandsOf(from.w);
      const furthest = Math.max(...bank.map(({ x, y }) => far(x - mx, y - my)));
      const off = share(q, SHUT[1], GONE) ** 1.35 * (w * 0.5 + size * 1.75);
      const now = bank
        .map((cloud) => {
          const under = cloud.y > my + size * 0.4;
          const away = far(cloud.x - mx, cloud.y - my) / furthest;
          const born = FIRST + (under ? 0.35 + away * 0.65 : away) * (LAST - FIRST);
          const t = share(q, born, born + GROWS);
          const [along, up] = [easeInOut(t), 1 - (1 - t) ** 2];
          // off the buns, up, and out to where it belongs: or up from under the window
          const [sx, sy] = under ? [cloud.x, h + size * 1.2] : [from.x + (from.w * (Math.floor(cloud.from * many) + 0.5)) / many, my - 26];
          return {
            ...cloud,
            t,
            along,
            // the lowest are in front, and of those the nearest to the buns
            order: cloud.row - away,
            x: sx + (cloud.x - sx) * along + cloud.side * off * (1 + cloud.near * 0.3),
            y: sy + (cloud.y - sy) * up - (q - 0.5) * size * 0.4,
            size: cloud.size * (under ? 1 : 0.12 + 0.88 * along),
          };
        })
        .filter(({ t }) => t > 0)
        .sort((a, b) => a.order - b.order);
      for (const { back, x, y, size, along } of now) draw(back, x, y, size * along);
      for (const { front, x, y, size: big } of now) draw(front, x, y, big);
      return sky;
    },
  };
}

import { mulberry32 } from "@/lib/svg";

/**
 * The crowd that comes up over the film (`crowd.ts`): people seen from
 * behind, cheering at it, standing in three rows. Pixel art like the desk, in
 * its greys, lit from the upper left; only what they hold up is in the
 * theme's light, a flag here and a phone's screen there.
 *
 * Everybody's drawn by the same few shapes, measured in their own heads
 * (`u`, a head's width in art pixels), so a row further back is the same
 * people smaller, not the same picture shrunk: a pixel's a pixel in all of
 * them. Who stands where is worked out from their place in the row, so it's
 * the same crowd every time, however wide the window.
 */

/** draws a box of art pixels in one ink */
export type Paint = (x: number, y: number, w: number, h: number, ink: string) => void;

/* ── shapes ────────────────────────────────────────────────────────────────── */

/** a shape: which pixels are in it, and a box it doesn't reach out of */
type Shape = { in: (x: number, y: number) => boolean; box: readonly [left: number, top: number, right: number, bottom: number] };

const limb = (x1: number, y1: number, x2: number, y2: number, r: number, s = r): Shape => {
  const [dx, dy] = [x2 - x1, y2 - y1];
  const long = dx * dx + dy * dy || 1;
  const most = Math.max(r, s);
  return {
    in: (x, y) => {
      const t = Math.min(1, Math.max(0, ((x - x1) * dx + (y - y1) * dy) / long));
      return Math.hypot(x - x1 - t * dx, y - y1 - t * dy) <= r + (s - r) * t;
    },
    box: [Math.min(x1, x2) - most, Math.min(y1, y2) - most, Math.max(x1, x2) + most, Math.max(y1, y2) + most],
  };
};
const oval = (cx: number, cy: number, rx: number, ry: number): Shape => ({
  in: (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1,
  box: [cx - rx, cy - ry, cx + rx, cy + ry],
});
/** a shape with straight sides, `half` as wide either side of `cx` at each
 *  height, or a number for the same all the way down */
const block = (cx: number, top: number, bottom: number, half: number | ((y: number) => number), most = 0): Shape => {
  const at = typeof half === "number" ? () => half : half;
  const reach = typeof half === "number" ? half : most;
  return { in: (x, y) => y >= top && y <= bottom && Math.abs(x - cx) <= at(y), box: [cx - reach, top, cx + reach, bottom] };
};
const any = (...shapes: Shape[]): Shape => ({
  in: (x, y) => shapes.some((s) => s.in(x, y)),
  box: [
    Math.min(...shapes.map((s) => s.box[0])),
    Math.min(...shapes.map((s) => s.box[1])),
    Math.max(...shapes.map((s) => s.box[2])),
    Math.max(...shapes.map((s) => s.box[3])),
  ],
});
/** only the part of a shape `keep` holds */
const part = ({ in: inside, box }: Shape, keep: (x: number, y: number) => boolean): Shape => ({
  in: (x, y) => keep(x, y) && inside(x, y),
  box,
});

/** each grey a tone darker, as shadows fall */
const DARKER: Record<string, string> = { a: "b", m: "b", b: "c", d: "e", c: "e", e: "k" };

const code = (ink: string) => ink.charCodeAt(0);

/**
 * A picture built up shape by shape, each lit as the desk's things are
 * (`pixel/grid.ts`): a pale rim along its top and left, a dimmer one along
 * its bottom and right. It only ever looks at the box a shape's in, so a
 * whole crowd can be drawn as the page opens.
 */
class Sketch {
  /** each pixel's ink, as its letter's code; 0 for none */
  readonly cells: Uint8Array;
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.cells = new Uint8Array(w * h);
  }
  rect(x: number, y: number, w: number, h: number, ink: string) {
    for (let j = Math.max(0, y); j < Math.min(this.h, y + h); j++)
      for (let i = Math.max(0, x); i < Math.min(this.w, x + w); i++) this.cells[j * this.w + i] = code(ink);
    return this;
  }
  /** runs `each` over a shape's pixels and the one-pixel edge round it, told
   *  which of itself and its four neighbours are in it */
  private over(shape: Shape, each: (i: number, on: boolean, up: boolean, left: boolean, down: boolean, right: boolean, x: number, y: number) => void) {
    const x0 = Math.max(0, Math.floor(shape.box[0]) - 1);
    const y0 = Math.max(0, Math.floor(shape.box[1]) - 1);
    const x1 = Math.min(this.w - 1, Math.ceil(shape.box[2]) + 1);
    const y1 = Math.min(this.h - 1, Math.ceil(shape.box[3]) + 1);
    const [w, h] = [x1 - x0 + 1, y1 - y0 + 1];
    if (w <= 0 || h <= 0) return;
    // with a spare edge all round, so a neighbour's always there to look at
    const wide = w + 2;
    const mask = new Uint8Array(wide * (h + 2));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (shape.in(x0 + x, y0 + y)) mask[(y + 1) * wide + x + 1] = 1;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const m = (y + 1) * wide + x + 1;
        each((y0 + y) * this.w + x0 + x, !!mask[m], !!mask[m - wide], !!mask[m - 1], !!mask[m + wide], !!mask[m + 1], x0 + x, y0 + y);
      }
  }
  shape(shape: Shape, fill: string, lit: string, dim: string) {
    this.over(shape, (i, on, up, left, down, right) => {
      if (on) this.cells[i] = code(!up || !left ? lit : !down || !right ? dim : fill);
    });
    return this;
  }
  /** a shape in front of what's there already, casting a shadow on it just
   *  right of itself and just below */
  front(shape: Shape, fill: string, lit: string, dim: string) {
    this.over(shape, (i, on, up, left) => {
      const under = String.fromCharCode(this.cells[i]);
      if (!on && (up || left) && under in DARKER) this.cells[i] = code(DARKER[under]);
    });
    return this.shape(shape, fill, lit, dim);
  }
  /** a shape's inside, off its rims, in other inks: `ink` gives each pixel's,
   *  or nothing to leave it */
  tint(shape: Shape, ink: (x: number, y: number) => string | undefined) {
    this.over(shape, (i, on, up, left, down, right, x, y) => {
      const l = on && up && left && down && right && ink(x, y);
      if (l) this.cells[i] = code(l);
    });
    return this;
  }
}

/* ── people ────────────────────────────────────────────────────────────────── */

/** a row's greys */
type Tones = {
  cloth: readonly string[];
  hair: readonly string[];
  skin: string;
  /** the rims towards the light and away from it, and marks on clothes */
  lit: string;
  dim: string;
  mark: string;
};

const HAIR = ["short", "long", "bun", "tail", "cap", "beanie", "curls", "bob"] as const;
const TOPS = ["plain", "plain", "stripes", "number", "hood", "pack"] as const;
const LEGS = ["long", "long", "shorts", "skirt"] as const;
/** gone through in order along a row, so neighbours never do the same */
const POSES = ["both", "fist", "phone", "both", "clap", "flag", "both", "scarf", "fist", "phone"] as const;

type Person = {
  hair: (typeof HAIR)[number];
  top: (typeof TOPS)[number];
  legs: (typeof LEGS)[number];
  pose: (typeof POSES)[number];
  /** the arm that's up, if it's only one: 1 the right, -1 the left */
  side: 1 | -1;
  /** what they've on top, what they've below, and their hair */
  cloth: string;
  below: string;
  locks: string;
  /** the number on their back */
  number: number;
  /** how tall they are, against everyone else */
  tall: number;
};

/** 3 × 5 figures, for the backs of shirts */
const FIGURES = [
  ["###", "#.#", "#.#", "#.#", "###"],
  [".#.", "##.", ".#.", ".#.", "###"],
  ["###", "..#", "###", "#..", "###"],
  ["###", "..#", ".##", "..#", "###"],
  ["#.#", "#.#", "###", "..#", "..#"],
  ["###", "#..", "###", "..#", "###"],
  ["###", "#..", "###", "#.#", "###"],
  ["###", "..#", ".#.", ".#.", ".#."],
  ["###", "#.#", "###", "#.#", "###"],
  ["###", "#.#", "###", "..#", "###"],
];

/** the room round a person, in heads: either side of them, and up from their feet */
const ROOM = { side: 2.3, up: 6.5 };
/** heights up them, in heads */
const HIP = 1.62;
const SHOULDER = 2.86;
const HEAD = SHOULDER + 0.78;

export type Sprite = {
  w: number;
  h: number;
  cells: Uint8Array;
  /** where their feet are in it: the middle of them, and the ground */
  foot: { x: number; y: number };
};

/** someone, `u` art pixels across the head; `up` is the other half of their
 *  cheering: a little off the ground, their arms further apart */
function drawPerson(p: Person, u: number, { skin, lit, dim, mark }: Tones, up: boolean): Sprite {
  const w = Math.round(ROOM.side * 2 * u) | 1;
  const h = Math.round(ROOM.up * u);
  const cx = (w - 1) / 2;
  const g = new Sketch(w, h);
  /** detail only the nearer rows have the pixels for */
  const fine = u > 15;
  const hop = up ? Math.max(1, Math.round(u * 0.14)) : 0;
  const swing = up ? 0.12 : 0;
  const X = (v: number) => cx + v * u;
  const Y = (v: number) => h - 0.5 - v * u * p.tall - hop;
  const headY = Y(HEAD);

  // ── a flag, behind the hand that holds it ──
  if (p.pose === "flag") {
    const pole = X(p.side * (1.02 + swing));
    const top = Y(SHOULDER + 1.5) - 1.5 * u;
    g.rect(Math.round(pole), Math.round(top), Math.max(1, Math.round(u / 13)), Math.round(1.8 * u), lit);
    // the cloth streams away from its pole, dipping and rising along its length
    const [long, deep] = [1.35 * u, 0.86 * u];
    const from = pole + (p.side > 0 ? 1 : 0);
    const along = (x: number) => (p.side > 0 ? from - x : x - from);
    const dip = (d: number) => Math.round(Math.sin((d / long) * Math.PI * 1.6 + (up ? 1.4 : 0)) * u * 0.09);
    const cloth: Shape = {
      in: (x, y) => {
        const d = along(x);
        return d >= 1 && d <= long && y >= top + dip(d) && y <= top + deep + dip(d);
      },
      box: [from - long, top - u * 0.1, from + long, top + deep + u * 0.1],
    };
    g.shape(cloth, "x", "v", "y");
    g.tint(cloth, (x, y) => (Math.abs(y - top - dip(along(x)) - deep / 2) < u * 0.12 ? "y" : undefined));
  }

  // ── legs and shoes ──
  for (const s of [-1, 1]) {
    g.shape(limb(X(s * 0.3), Y(HIP), X(s * 0.36), Y(0.28), 0.25 * u, 0.2 * u), p.legs === "long" ? p.below : skin, lit, dim);
    if (p.legs === "shorts") g.shape(limb(X(s * 0.3), Y(HIP), X(s * 0.34), Y(1), 0.29 * u), p.below, lit, dim);
    g.shape(block(X(s * 0.37), Y(0.26), Y(0), 0.27 * u), p.locks, lit, dim);
  }

  // ── body ──
  if (p.legs === "skirt") g.shape(block(cx, Y(HIP + 0.05), Y(0.98), (y) => (0.55 + ((y - Y(HIP)) / u) * 0.42) * u, u), p.below, lit, dim);
  const [bodyTop, bodyFoot] = [Y(SHOULDER), Y(HIP)];
  const waist = p.legs === "skirt" ? 0.56 : 0.6;
  const body = part(
    block(cx, bodyTop, Y(HIP - 0.12), (y) => (0.84 - (0.84 - waist) * Math.min(1, ((y - bodyTop) / (Y(HIP - 0.12) - bodyTop)) * 1.3)) * u, 0.84 * u),
    // the shoulders slope
    (x, y) => y >= bodyTop + (0.22 * ((x - cx) / (0.84 * u)) ** 2 - 0.05) * u,
  );
  g.shape(body, p.cloth, lit, dim);
  if (p.top === "stripes") {
    const band = Math.max(1, Math.round(u * 0.13));
    g.tint(body, (_, y) => (Math.floor((y - bodyTop) / band) % 3 === 1 ? mark : undefined));
  }
  if (p.top === "number") {
    const s = Math.max(1, Math.round(u / 11));
    const digits = String(p.number).split("").map(Number);
    const wide = (digits.length * 4 - 1) * s;
    digits.forEach((n, i) =>
      FIGURES[n].forEach((row, y) =>
        [...row].forEach((on, x) => {
          if (on === "#") g.rect(Math.round(cx - (wide - 1) / 2) + (i * 4 + x) * s, Math.round(bodyTop + 0.46 * u) + y * s, s, s, mark);
        }),
      ),
    );
  }
  if (p.top === "pack") {
    g.front(block(cx, bodyTop + 0.24 * u, bodyFoot, 0.46 * u), p.below, lit, dim);
    g.rect(Math.round(cx - 0.3 * u), Math.round((bodyTop + bodyFoot) / 2 + 0.12 * u), Math.round(0.6 * u), 1, lit);
  }

  // ── arms ──
  const thick = 0.19 * u;
  const palm = 0.2 * u;
  type Point = { x: number; y: number };
  const arm = (s: number, elbow: readonly [number, number], end: readonly [number, number]): Point => {
    const [sx, sy] = [X(s * 0.68), Y(SHOULDER - 0.2)];
    const [ex, ey] = [X(s * elbow[0]), Y(elbow[1])];
    const [hx, hy] = [X(s * end[0]), Y(end[1])];
    g.shape(any(limb(sx, sy, ex, ey, thick * 1.12, thick), limb(ex, ey, hx, hy, thick, thick * 0.82)), skin, lit, dim);
    // its sleeve
    g.shape(limb(sx, sy, sx + (ex - sx) * 0.62, sy + (ey - sy) * 0.62, thick * 1.36, thick * 1.3), p.cloth, lit, dim);
    return { x: hx, y: hy };
  };
  /** an open hand, its fingers spread */
  const open = ({ x, y }: Point, s: number) => {
    const fingers = fine ? [-0.62, -0.2, 0.22, 0.62].map((a) => limb(x, y, x + Math.sin(a + s * 0.12) * u * 0.42, y - Math.cos(a) * u * 0.42, 0.055 * u)) : [];
    g.shape(any(oval(x, y, palm, palm * 1.1), limb(x, y, x - s * u * 0.32, y - u * 0.08, 0.06 * u), ...fingers), skin, lit, dim);
  };
  const fist = ({ x, y }: Point) => {
    g.shape(oval(x, y, palm * 1.15, palm * 1.1), skin, lit, dim);
    if (fine) g.rect(Math.round(x - palm * 0.4), Math.round(y - palm * 0.3), Math.round(palm * 0.9), 1, dim);
  };

  if (p.pose === "both") {
    for (const s of [-1, 1]) open(arm(s, [1.14 + swing, SHOULDER + 0.42], [1.2 + swing * 2, SHOULDER + 1.3]), s);
  } else if (p.pose === "clap") {
    for (const s of [-1, 1]) fist(arm(s, [1.12, SHOULDER + 0.55], [up ? 0.42 : 0.14, SHOULDER + 1.72]));
  } else if (p.pose === "scarf") {
    // held out over their head, sagging between their hands
    const y = SHOULDER + 1.34;
    const sag = (x: number) => Math.round((1 - ((x - cx) / (1.2 * u)) ** 2) * u * (up ? 0.1 : 0.2));
    const scarf: Shape = {
      in: (x, yy) => Math.abs(x - cx) <= 1.52 * u && yy >= Y(y) - 0.2 * u + sag(x) && yy <= Y(y) + 0.24 * u + sag(x),
      box: [cx - 1.52 * u, Y(y) - 0.4 * u, cx + 1.52 * u, Y(y) + 0.5 * u],
    };
    g.shape(scarf, p.below, lit, dim);
    g.tint(scarf, (x) => (Math.floor((x - cx) / (0.3 * u) + 40) % 2 ? mark : undefined));
    for (const s of [-1, 1]) fist(arm(s, [1.16, SHOULDER + 0.45], [1.2, y]));
  } else {
    // one arm up, the other down at their side
    arm(-p.side, [0.98, SHOULDER - 0.78], [0.9, SHOULDER - 1.34]);
    const at = arm(p.side, [1.12 + swing, SHOULDER + 0.45], [1.02 + swing, SHOULDER + 1.5]);
    if (p.pose === "phone") {
      const [pw, ph] = [Math.round(0.86 * u), Math.round(0.52 * u)];
      const [x, y] = [Math.round(at.x - pw / 2), Math.round(at.y - ph)];
      g.shape(block(x + (pw - 1) / 2, y, y + ph - 1, (pw - 1) / 2), "x", lit, dim);
      // what it's filming: the strip of film, small
      const middle = y + Math.floor(ph / 2);
      g.rect(x + 2, middle, pw - 4, 1, "v");
      if (fine) g.rect(x + 2, middle - 2, pw - 4, 1, "y").rect(x + 2, middle + 2, pw - 4, 1, "y");
    }
    fist(at);
  }

  // ── head, from behind: it's nearly all hair ──
  const hair = p.locks;
  g.shape(block(cx, headY, Y(SHOULDER - 0.06), 0.2 * u), skin, lit, dim);
  for (const s of [-1, 1]) g.shape(oval(cx + s * 0.5 * u, headY + 0.08 * u, 0.1 * u, 0.15 * u), skin, lit, dim);
  const skull = oval(cx, headY, 0.5 * u, 0.56 * u);
  /** a few strands catching the light, down from the crown */
  const strands = (shape: Shape, at: readonly number[], from: number, to: number) =>
    g.tint(shape, (x, y) => {
      const i = at.findIndex((v) => Math.round(cx + v * u) === x);
      return i >= 0 && y > headY + (from + (i % 2) * 0.16) * u && y < headY + (to - (i % 3) * 0.12) * u ? mark : undefined;
    });
  const band = (y: number, half: number, ink: string) => g.rect(Math.round(cx - half * u), Math.round(y), Math.max(2, Math.round(half * 2 * u)), Math.max(1, Math.round(u / 18)), ink);
  switch (p.hair) {
    case "short":
      // clipped at the nape, the bottom of the head bare
      g.shape(skull, skin, lit, dim);
      g.shape(part(skull, (x, y) => y <= headY + (0.2 + 0.1 * Math.cos(((x - cx) / u) * 9)) * u), hair, lit, dim);
      break;
    case "bob": {
      const bob = any(skull, block(cx, headY, headY + 0.56 * u, 0.54 * u));
      g.front(bob, hair, lit, dim);
      strands(bob, [-0.28, 0.06, 0.32], -0.18, 0.44);
      break;
    }
    case "long": {
      const fall = part(
        block(cx, headY, headY + 1.45 * u, (y) => (0.52 - Math.max(0, (y - headY) / u - 0.9) * 0.3) * u, 0.52 * u),
        (x, y) => y <= headY + (1.36 + 0.07 * Math.cos(((x - cx) / u) * 16)) * u,
      );
      const all = any(skull, fall);
      g.front(all, hair, lit, dim);
      strands(all, [-0.3, -0.08, 0.14, 0.34], -0.12, 1.16);
      break;
    }
    case "bun":
      g.shape(skull, hair, lit, dim);
      g.front(oval(cx, headY - 0.62 * u, 0.25 * u, 0.23 * u), hair, lit, dim);
      band(headY - 0.44 * u, 0.14, mark);
      break;
    case "tail":
      g.shape(skull, hair, lit, dim);
      g.front(any(oval(cx, headY - 0.02 * u, 0.15 * u, 0.14 * u), limb(cx, headY + 0.08 * u, X(up ? 0.16 : 0), headY + 0.98 * u, 0.17 * u, 0.08 * u)), hair, lit, dim);
      band(headY + 0.02 * u, 0.13, mark);
      break;
    case "cap":
      g.shape(skull, hair, lit, dim);
      g.shape(part(oval(cx, headY - 0.04 * u, 0.56 * u, 0.58 * u), (_, y) => y <= headY - 0.02 * u), p.below, lit, dim);
      // the gap over its strap
      g.shape(part(oval(cx, headY - 0.02 * u, 0.22 * u, 0.2 * u), (_, y) => y <= headY - 0.06 * u), hair, dim, dim);
      g.rect(Math.round(cx - 0.5 * u), Math.round(headY - 0.06 * u), Math.round(u) + 1, 1, lit);
      break;
    case "beanie":
      g.shape(skull, hair, lit, dim);
      g.shape(part(oval(cx, headY - 0.06 * u, 0.55 * u, 0.62 * u), (_, y) => y <= headY + 0.02 * u), p.cloth, lit, dim);
      g.shape(block(cx, headY - 0.14 * u, headY + 0.08 * u, 0.57 * u), p.below, lit, dim);
      g.shape(oval(cx, headY - 0.76 * u, 0.15 * u, 0.15 * u), mark, lit, dim);
      break;
    case "curls": {
      const lumps = Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2;
        return oval(cx + Math.cos(a) * 0.48 * u, headY - 0.08 * u + Math.sin(a) * 0.46 * u, 0.25 * u, 0.25 * u);
      });
      const curls = any(oval(cx, headY - 0.08 * u, 0.58 * u, 0.58 * u), ...lumps);
      g.front(curls, hair, lit, dim);
      // each lump's own shadow
      g.tint(curls, (x, y) => (lumps.some((l) => l.in(x, y) && !l.in(x + 1, y + 1)) ? mark : undefined));
      break;
    }
  }
  // a hood, down
  if (p.top === "hood" && p.hair !== "long") {
    g.front(part(oval(cx, Y(SHOULDER - 0.08), 0.5 * u, 0.28 * u), (_, y) => y >= Y(SHOULDER + 0.12)), p.cloth, lit, dim);
  }

  return { w, h, cells: g.cells, foot: { x: cx, y: h - 1 } };
}

/* ── the rows ──────────────────────────────────────────────────────────────── */

/**
 * The rows, the furthest first: how big their people are, how far apart they
 * stand, and their greys. The front row's the darkest, with the brightest
 * rims, as the desk's things are; further back there's less between the two.
 */
export const ROWS: readonly { u: number; gap: number; tones: Tones }[] = [
  { u: 13, gap: 23, tones: { cloth: ["c", "d", "e"], hair: ["e", "k"], skin: "d", lit: "m", dim: "c", mark: "b" } },
  { u: 18, gap: 31, tones: { cloth: ["e", "c", "k"], hair: ["k", "e"], skin: "c", lit: "m", dim: "c", mark: "d" } },
  { u: 26, gap: 45, tones: { cloth: ["k", "e", "k"], hair: ["k", "e"], skin: "c", lit: "a", dim: "b", mark: "d" } },
];

/** where each row starts in the poses, so no two rows' flags are in line */
const FIRST_POSE = [0, 5, 3];

/** how high above their feet a row's tallest things reach, art pixels */
export const reachOf = (row: number) => Math.round(ROWS[row].u * ROOM.up);

const pick = <T>(from: readonly T[], r: number) => from[Math.floor(r * from.length)];

/** whoever stands at place `i` along a row, counted from its middle */
export function standing(row: number, i: number, up: boolean): Sprite {
  const { u, tones } = ROWS[row];
  const r = mulberry32((row + 1) * 7919 + (i + 500) * 104729);
  const cloth = pick(tones.cloth, r());
  const person: Person = {
    hair: pick(HAIR, r()),
    top: pick(TOPS, r()),
    legs: pick(LEGS, r()),
    pose: POSES[(i * 7 + FIRST_POSE[row] + POSES.length * 700) % POSES.length],
    side: r() < 0.5 ? 1 : -1,
    cloth,
    below: pick(tones.cloth.filter((c) => c !== cloth), r()),
    locks: pick(tones.hair, r()),
    number: 1 + Math.floor(r() * 98),
    tall: 0.93 + r() * 0.14,
  };
  return drawPerson(person, u, tones, up);
}

/* ── what they stand on ────────────────────────────────────────────────────── */

/** the board the front row stands on, and how far the bunting hangs under it,
 *  art pixels */
export const BOARD = 11;
export const BUNTING = 24;
/** from one of its brackets to the next */
const BAY = 104;

/** the front row's board across `w`: the trophy shelf's, only bigger, with
 *  bunting strung between its brackets */
export function drawBoard(paint: Paint, w: number) {
  const mid = Math.round(w / 2);
  const bays = Math.ceil(w / 2 / BAY) + 1;
  for (let n = -bays; n <= bays; n++) {
    const from = mid + (n - 0.5) * BAY;
    // the string, and the pennants on it
    const sag = (x: number) => Math.round(36 * (x / BAY) * (1 - x / BAY));
    for (let x = 0; x < BAY; x++) paint(from + x, BOARD + sag(x), 1, 1, "b");
    for (let i = 0; i < 8; i++) {
      const lit = (i * 3 + n * 5 + 400) % 8 === 0;
      const [fill, rim, dim] = lit ? ["x", "v", "y"] : i % 2 ? ["c", "m", "d"] : ["e", "b", "c"];
      const x = from + 7 + i * 12;
      const y = BOARD + sag(11 + i * 12) + 1;
      for (let j = 0; j < 11; j++) {
        const cut = Math.floor(j / 2.4);
        const wide = 9 - cut * 2;
        paint(x + cut, y + j, wide, 1, j ? fill : rim);
        paint(x + cut, y + j, 1, 1, rim);
        if (j) paint(x + cut + wide - 1, y + j, 1, 1, dim);
      }
    }
    // the bracket it hangs from, in the board's shadow at its top
    for (let j = 0; j < 9; j++) {
      const cut = Math.floor(j / 3);
      paint(from - 4 + cut, BOARD + j, 9 - cut * 2, 1, j ? "e" : "k");
      if (j) paint(from - 4 + cut, BOARD + j, 1, 1, "a");
      if (j) paint(from + 4 - cut, BOARD + j, 1, 1, "b");
    }
  }
  paint(0, 0, w, BOARD, "e");
  paint(0, 0, w, 1, "a");
  paint(0, BOARD - 1, w, 1, "b");
}

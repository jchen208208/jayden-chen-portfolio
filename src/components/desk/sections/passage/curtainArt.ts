import { BLACK, clamp, mix, packed, type Inks, type Raster } from "./stage";

/**
 * A theatre's curtain (`curtain.ts`): a rail, a valance hung from it in
 * swags, with a fringe, and the curtain proper under that, in two halves that
 * are drawn aside. It's cut to the window, in the film's own amber, and lit
 * from the upper left as everything on the desk is.
 */

/** how it hangs. `top` is where its rail is, art px down the window */
export type Hang = {
  top: number;
  /** how far apart its halves are, 0 to 1 */
  open: number;
  /** how far the valance has been drawn up out of the way, art px */
  lift: number;
  /** the light on it: 0 is off, 1 the edge of it, 2 all of it */
  spot: number;
};

/* ── the cloth ─────────────────────────────────────────────────────────────── */

/** folds, by how light each is from its lit side round to the shadow it
 *  leaves (a step of `Cloth.tones`), and how wide one after another is */
const BROAD = [2, 3, 4, 5, 5, 4, 4, 3, 3, 3, 2, 2, 1, 1, 0, 0];
const SLIGHT = [1, 3, 4, 3, 3, 2, 1, 0];
const WIDTHS = [31, 24, 13, 35, 27, 15, 22, 33, 12, 28];
/** a swag's, down it */
const DRAPED = [1, 5, 6, 6, 5, 5, 4, 2];

const RAIL = "abeekk";
/** the braid and the fringe along the bottom of a swag, art px */
const HEM = 7;

/** the curtain, cut to a window */
export type Cloth = {
  tones: number[];
  /** how light half a curtain is, from side to side */
  folds: Uint8Array;
  /** the valance and its rail, and how far down it comes along the window */
  valance: Raster;
  drop: Float32Array;
  /** the braid down each half's edge, in from it */
  braid: number[][];
};

export function cutCloth({ w, h }: Raster, inks: Inks): Cloth {
  const { s, t, y } = inks;
  const tones = [mix(s, BLACK, 0.5), mix(s, BLACK, 0.1), mix(s, t, 0.35), mix(s, t, 0.7), t, mix(t, y, 0.25), mix(t, y, 0.5), mix(t, y, 0.8), y].map(packed);
  const tone = (light: number) => tones[clamp(light, 0, tones.length - 1)];
  const ink = (letter: string) => packed(inks[letter]);

  const folds = new Uint8Array(Math.ceil(w / 2) + 1);
  for (let x = 0, i = 0; x < folds.length; i++) {
    const wide = WIDTHS[i % WIDTHS.length];
    const fold = wide < 18 ? SLIGHT : BROAD;
    for (let k = 0; k < wide && x < folds.length; k++, x++) folds[x] = fold[Math.floor((k / wide) * fold.length)];
  }

  // the swags: an odd number, so there's one in the middle
  const deep = Math.round(clamp(h * 0.12, 28, 48));
  const many = Math.max(3, Math.round(w / (deep * 2.67)) | 1);
  const wide = w / many;
  const drop = Float32Array.from({ length: w }, (_, x) => {
    const across = 2 * (((x + 0.5) / wide) % 1) - 1;
    return RAIL.length + deep * (0.25 + 0.75 * (1 - across * across) ** 0.75);
  });
  const valance: Raster = { w, h: RAIL.length + deep + HEM, pixels: new Uint32Array(w * (RAIL.length + deep + HEM)) };
  const put = (x: number, row: number, colour: number) => {
    if (x >= 0 && x < w && row < valance.h) valance.pixels[row * w + x] = colour;
  };
  for (let x = 0; x < w; x++) {
    const along = ((x + 0.5) / wide) % 1;
    const foot = Math.round(drop[x]);
    for (let row = RAIL.length; row < foot + 5; row++) {
      const down = (row - RAIL.length) / (drop[x] - RAIL.length);
      const fold = down * 4.6 + 0.12;
      // it turns away from the light toward its right end, each fold in its own place
      const turned = along + 0.16 * (down - 0.5) + (Math.floor(fold) % 2 ? 0.05 : -0.03);
      const shade = turned > 0.88 ? 3 : turned > 0.72 ? 2 : turned > 0.57 ? 1 : turned < 0.08 ? 1 : 0;
      let colour = tone(Math.min(DRAPED[Math.floor((fold % 1) * DRAPED.length)] - shade, row < RAIL.length + 3 ? row - RAIL.length + 1 : 9));
      if (row > foot) colour = x % 2 ? ink("t") : ink(row === foot + 4 ? "z" : "y");
      else if (row > foot - 3) colour = ink(["y", "v", "x"][foot - row]);
      put(x, row, colour);
    }
  }
  // where two swags meet, a tail with a tassel on its end
  const tail = Math.round(deep * 0.47);
  for (let i = 0; i <= many; i++) {
    for (let row = 0; row < tail + 14; row++) {
      const past = row - tail;
      const half = past < 0 ? 4.5 + row * 0.16 : past < 2 ? 2 : past < 5 ? 3 : 2.6 + (past - 5) * 0.2;
      for (let x = -Math.floor(half); x <= half; x++) {
        const across = x / half;
        const colour =
          past < 0
            ? tone(across < -0.65 ? 4 : across < -0.2 ? 6 : across < 0.15 ? 2 : across < 0.6 ? 4 : 1)
            : ink(past < 2 ? "t" : past < 5 ? (across < -0.3 ? "n" : across < 0.4 ? "x" : "y") : past === 13 && x % 2 ? "t" : x % 2 ? "z" : across < 0 ? "x" : "y");
        put(Math.round(i * wide) + x, RAIL.length + row, colour);
      }
    }
  }
  [...RAIL].forEach((letter, row) => valance.pixels.fill(ink(letter), row * w, (row + 1) * w));

  const [z, x] = [ink("z"), ink("x")];
  return { tones, folds, valance, drop, braid: [[z, x, x, ink("t")], [z, ink("y"), ink("y"), ink("t")]] };
}

/* ── hanging it ────────────────────────────────────────────────────────────── */

const smooth = (t: number) => {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
};

/** the height its halves are drawn aside at, as a share of the window's: they
 *  go from there first, and from the rail last */
const WAIST = 0.66;
/** how much longer the rail takes to follow */
const LAG = 0.55;

export function drawCurtain({ w, h, pixels }: Raster, { tones, folds, valance, drop, braid }: Cloth, { top, open, lift, spot }: Hang) {
  pixels.fill(0);
  const half = w / 2;
  const waist = h * WAIST;
  // as narrow as a half goes when it's gathered, before it's off the side
  const gathered = Math.max(26, w * 0.1);
  const lowest = tones.length - 1;
  const spotR = Math.min(h * 0.33, w * 0.36);
  const shadowTo = top - lift + valance.h + 14;

  for (let y = Math.max(0, top + RAIL.length); y < h; y++) {
    const above = y < waist ? smooth(y / waist) : 1;
    const below = y < waist ? 0 : smooth((y - waist) / (h - waist));
    const follows = 0.18 + 0.82 * above - 0.1 * below;
    // how far out this height of it has got to, and how wide it is there
    const edge = smooth(open * (1 + LAG) - LAG * (1 - follows)) * (half + 4);
    if (edge >= half) continue;
    const cloth = Math.max(gathered * (1.5 - 0.5 * above + 0.35 * below), half - edge);
    const slack = half / cloth;
    // the light's edges, out from the middle
    const reach = 1 - ((y - h * 0.54) / spotR) ** 2;
    const rim = spot > 0 && reach > 0 ? Math.sqrt(reach) * spotR * 0.85 : -1;
    const core = spot > 1 && reach > 0.28 ? Math.sqrt(reach - 0.28) * spotR * 0.85 : -1;
    const dark = spot > 0 ? 1 : 0;
    const from = Math.floor(edge);
    const start = y * w;
    for (let side = 0; side < 2; side++) {
      for (let out = from; out < half; out++) {
        const x = side ? Math.floor(half) + out : Math.ceil(half) - 1 - out;
        if (x < 0 || x >= w) break;
        const inFrom = out - from;
        if (inFrom < 4) {
          pixels[start + x] = braid[y & 2 ? 1 : 0][inFrom];
          continue;
        }
        const along = Math.min(folds.length - 1, Math.floor((out - edge) * slack));
        let light = folds[side ? along : folds.length - 1 - along];
        light += out < core ? 2 : out < rim ? 1 : -dark;
        if (y < shadowTo) {
          // it's in the valance's shadow just under that
          const under = y - top + lift - drop[x];
          if (under < 8) light -= 2;
          else if (under < 14) light -= 1;
        }
        pixels[start + x] = tones[light < 0 ? 0 : light > lowest ? lowest : light];
      }
    }
  }

  const over = top - lift;
  for (let row = Math.max(0, -over); row < valance.h && row + over < h; row++) {
    for (let x = 0; x < w; x++) {
      const colour = valance.pixels[row * w + x];
      if (colour) pixels[(row + over) * w + x] = colour;
    }
  }
}

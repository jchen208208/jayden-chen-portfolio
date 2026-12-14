/**
 * The footer: the bottom of the page as the lotus's pond, cut through from
 * the side — its surface level with the foot of the lotus beside the
 * sign-off, its floor at the page's foot (laid out by `FooterPond`, on the
 * grid in `field.ts`, painted with `paint.ts`).
 *
 * It's a basin: the banks rise out of the water at the screen's two edges,
 * reeds and cattails standing up out of the shallows into the air beside
 * the sign-off, and slope down to a sandy floor, pebbles and stones half
 * sunk in it. Eelgrass and hornwort sway in the water, lily pads float on
 * top with their stems running down to the floor, and the lotus's own stem
 * carries on down to its root in the mud. The lotus's leaves float here too
 * (the lotus itself is drawn without its pads: `lotusAfloat`), broad and a
 * little cupped, their stalks down to the same root.
 *
 * Everything on the water floats in it: a pad's underside sits a pixel
 * below the surface line, its top a pixel above. Koi cruise at their own depths,
 * turning about now and then and now and then coming up for a gulp; a
 * school of minnows darts about by each bank, a snail creeps along, and
 * bubbles rise.
 *
 * The surface is calm: a slow swell no more than a pixel high, stirred only
 * where something breaks it — a koi's gulp, a bubble, the pointer — and the
 * stir spreads and settles. The koi come to see what the pointer is if it
 * lingers in the water, and dart off if it sweeps at them.
 */

import { pickCol, type Field, type Pointer } from "./field";
import { DARKER, Grid, LIGHTER, P, along, bayer, between, koiPatch, pickKoi, type Koi, type Rnd } from "./paint";

/** rows above the water, for the reeds standing up out of it */
export const ABOVE = 26;
/** ticks a second, and how many it's run for before it's first shown — so
 *  it arrives already going, and under reduced motion, the still it shows */
export const HZ = 30;
export const WARM = 90;
/** the floor's thickness (rows) in the middle */
const FLOOR = 8;
/**
 * Each bank its own (the left, then the right), so the two don't mirror
 * each other:
 * - `across`: how far in it runs, as a share of the gutter beside the text
 *   — but at least `least` of the whole width, so it slopes rather than
 *   walls the pond in where the gutters are narrow (on in behind the text,
 *   dimmed there with everything else) — to at most `max` columns;
 * - `shore`: how far the land stands up out of the water at the screen's
 *   edge (rows), and `knoll`, a rise in it before it goes down to the water;
 * - `shelf`: the shallows the reeds stand in — how deep (rows), and where
 *   they run (`from`, `to`: shares of the bank, from the edge);
 * - `ledge`: a step partway down the drop to the floor — how far across the
 *   drop it starts, how far down it, and how wide it runs (shares of the
 *   drop) — or none;
 * - `lumps`: how lumpy its slope runs (rows);
 * - `tilt`: how the layers in its face tilt (rows a column in from the edge);
 * - `rocks`: how rocky it is (1 about average), and `boulders`, big ones
 *   jutting out of its slope;
 * - `reeds`: clumps of reeds a column, and `grass`: blades a column.
 */
type BankShape = {
  across: number;
  least: number;
  max: number;
  shore: number;
  knoll: number;
  shelf: number;
  from: number;
  to: number;
  ledge: readonly [number, number, number] | null;
  lumps: number;
  tilt: number;
  rocks: number;
  boulders: number;
  reeds: number;
  grass: number;
};
const BANKS: readonly [BankShape, BankShape] = [
  // the left: a narrow, sandy bank — a grassy rise, a long shallow shelf for
  // the reeds, then a drop with a ledge partway
  {
    across: 0.55,
    least: 0.07,
    max: 46,
    shore: 4,
    knoll: 2,
    shelf: 3,
    from: 0.14,
    to: 0.44,
    ledge: [0.3, 0.38, 0.2],
    lumps: 0.8,
    tilt: 0.07,
    rocks: 0.7,
    boulders: 0,
    reeds: 0.1,
    grass: 0.6,
  },
  // the right: narrower, low and rocky — a short, deeper shelf, then a steep
  // tumbling drop with boulders jutting out of it
  {
    across: 0.72,
    least: 0.1,
    max: 56,
    shore: 2,
    knoll: 0,
    shelf: 6,
    from: 0.08,
    to: 0.26,
    ledge: null,
    lumps: 1.6,
    tilt: -0.12,
    rocks: 1.5,
    boulders: 2,
    reeds: 0.13,
    grass: 0.25,
  },
];
/** the surface: its swell (rows; under a pixel each way, mostly), and how
 *  a stir in it spreads and settles */
const SWELL = 0.7;
const SPREAD = 0.08;
const SETTLE = 0.985;
/** lily pads: about one per this many columns, their widths, and the share
 *  with a lily open on them */
const PAD_EVERY = 34;
const PAD_W = [6, 13] as const;
const LILIES = 0.35;
/** the lotus's own leaves, as (centre, width) in columns from its stem —
 *  where its pads lay in the art it's drawn from, the two to its left moved
 *  out toward the sign-off's words; a frog sits on the biggest */
const LOTUS_LEAVES = [
  [-66, 14],
  [-41, 22],
  [10, 10],
] as const;
/** the frog, facing out of the screen — light from the upper left, its eyes
 *  in the light — and the same with its eyes shut, for a blink now and then
 *  (about every this many ticks, for this many) */
const FROG = [
  "..am.....mb..",
  ".avkm...mvkb.",
  ".ammmmmmmmmd.",
  "amdmmmmmmmdbd",
  "ammdddddddmbd",
  "ambaaaaaaabdc",
  "mbdbmbbbmbddc",
  "bd.bdb.bdb.dc",
];
const FROG_SHUT = FROG.map((row, y) => (y === 1 ? ".abma...mbdb." : row));
const BLINK_EVERY = 260;
const BLINK_TICKS = 6;
/** how far a koi's fins and tail reach past its middle: along it, besides
 *  half its length (columns, either way: it may be turned either way), and
 *  up or down (rows) — all kept in the water */
const KOI_REACH_X = 5;
const KOI_REACH_Y = 4.5;
/** koi: about one per this many columns, their lengths, their cruising
 *  speed (art px a tick), how long a turn takes (ticks) and the odds of a
 *  gulp at the surface, a tick */
const KOI_EVERY = 75;
const KOI_LEN = [14, 21] as const;
const CRUISE = [0.1, 0.19] as const;
const TURN_TICKS = 26;
const GULP = 0.0012;
/** the pointer: how near the koi come to see it, how near a sweep scares
 *  them, and how fast a sweep is (art px a move) */
const CURIOUS = 18;
const SCARE = 9;
const SWEEP = 2.5;
/** bubbles off the floor, a tick, and minnows in each school */
const BUBBLES = 0.03;
const MINNOWS = 8;

/** a koi's half-height along it, nose (0) to the tail's root (1) */
const KOI_HEIGHT = [
  [0, 0.9],
  [0.06, 1.7],
  [0.25, 2.7],
  [0.5, 2.4],
  [0.75, 1.3],
  [0.92, 0.7],
  [1, 0.6],
] as const;

type Plant = {
  kind: "reed" | "cattail" | "grass" | "eel" | "horn";
  x: number;
  root: number;
  len: number;
  lean: number;
  phase: number;
  /** drawn in front of the koi */
  front: boolean;
};
type Swimmer = {
  koi: Koi;
  len: number;
  /** its middle: it turns about there */
  x: number;
  y: number;
  dir: 1 | -1;
  speed: number;
  cruise: number;
  burst: number;
  wag: number;
  /** how far through turning about (0–1), or −1 if it isn't */
  turn: number;
  goal: number;
  depth: number;
  gulping: boolean;
};
type School = { x: number; y: number; vx: number; vy: number; fish: { dx: number; dy: number; ph: number }[]; side: 0 | 1 };
type Bubble = { x: number; y: number; vy: number; ph: number };
type Pad = {
  x: number;
  w: number;
  bloom: "lily" | "bud" | null;
  stemTo: number;
  phase: number;
  lotus: boolean;
  /** a frog's sitting on it */
  frog: boolean;
};

const LILY = [".v.v.", "vwvwv", ".yxy."];
const SNAIL = [".bm..", "bacbd", "ddddd"];

export class Pond {
  readonly cells: Uint8Array;
  private readonly g: Grid;
  private readonly S: number;
  /** each column's top of the ground */
  private readonly ground: Int16Array;
  /** the ground and stones, which don't move */
  private readonly earth: Uint8Array;
  private readonly wave: Float32Array;
  private readonly vel: Float32Array;
  private plants: Plant[] = [];
  private pads: Pad[] = [];
  private koi: Swimmer[] = [];
  private schools: School[] = [];
  private bubbles: Bubble[] = [];
  private snails: { x: number; dir: 1 | -1 }[] = [];
  private glints: number[] = [];
  private p: Pointer | null = null;
  private t = 0;

  constructor(
    private readonly f: Field,
    private readonly rnd: Rnd,
  ) {
    const { cols, rows } = f;
    this.cells = new Uint8Array(cols * rows);
    this.g = new Grid(cols, rows, this.cells);
    this.S = f.pond.surface;
    this.ground = new Int16Array(cols);
    this.earth = new Uint8Array(cols * rows);
    this.wave = new Float32Array(cols);
    this.vel = new Float32Array(cols);
    this.layGround();
    this.layPlants();
    this.layPads();
    const n = Math.max(3, Math.round(cols / KOI_EVERY));
    for (let i = 0; i < n; i++) this.koi.push(this.newKoi(i));
    for (const side of [0, 1] as const) {
      const [x, y] = this.waterSpot(side === 0 ? "left" : "right", 4);
      this.schools.push({
        x,
        y,
        vx: 0,
        vy: 0,
        side,
        fish: Array.from({ length: MINNOWS }, () => ({ dx: (rnd() - 0.5) * 9, dy: (rnd() - 0.5) * 4, ph: rnd() * 6.28 })),
      });
      this.snails.push({ x: this.bankX(side, between([BANKS[side].to, 0.9], rnd())), dir: rnd() < 0.5 ? 1 : -1 });
      for (let i = 0; i < 2; i++) this.glints.push(pickCol(f, rnd, 1, side === 0 ? "left" : "right"));
    }
  }

  /** whether (x, y) is open water */
  private wet(x: number, y: number) {
    const c = Math.round(x);
    return c >= 0 && c < this.f.cols && y > this.S && y < this.ground[c];
  }

  /** which bank column `x` is on the side of */
  private sideOf(x: number): 0 | 1 {
    return x + 0.5 < this.f.width / 2 ? 0 : 1;
  }

  /** how far column `x` is in from the nearer screen edge */
  private fromEdge(x: number) {
    return this.sideOf(x) === 0 ? x + 0.5 : this.f.width - x - 0.5;
  }

  /** a column `share` of the way down `side`'s bank, from the edge */
  private bankX(side: 0 | 1, share: number) {
    const w = this.bankWidth(side);
    return side === 0 ? w * share : this.f.width - w * share;
  }

  private bankWidth(side: 0 | 1) {
    const b = BANKS[side];
    return Math.min(Math.max(this.f.textL * b.across, this.f.width * b.least), b.max);
  }

  /** somewhere in open water on `side` (picked by the field's `reach`
   *  raised to `pow`: 1 keeps mostly out by the edges, under 1 roams wider),
   *  `margin` clear of the surface and the ground */
  private waterSpot(side: "left" | "right" | undefined, margin: number, pow = 1): [number, number] {
    const { f, rnd, S } = this;
    for (let i = 0; i < 60; i++) {
      const x = pickCol(f, rnd, pow, side);
      const top = S + margin;
      const bottom = this.ground[x] - margin;
      if (bottom > top) return [x + rnd(), top + rnd() * (bottom - top)];
    }
    return [f.cols / 2, (S + f.rows) / 2];
  }

  /** the basin: a bank at each screen edge standing up out of the water and
   *  going down to a sandy floor, each its own shape (`BANKS`); the earth
   *  under it all, cut through where the screen meets it; and stones half
   *  sunk in it */
  private layGround() {
    const { f, rnd, ground, earth } = this;
    const { cols, rows } = f;
    const ph = rnd() * 6;
    const bumps = [rnd() * 6, rnd() * 6];
    for (let x = 0; x < cols; x++) {
      const floor = rows - FLOOR - Math.round(1.1 * Math.sin(x * 0.09 + ph) + 0.8 * Math.sin(x * 0.031 + ph * 2));
      const side = this.sideOf(x);
      const w = this.bankWidth(side);
      const e = this.fromEdge(x);
      let top = floor;
      if (e < w) {
        const b = BANKS[side];
        const t = e / w;
        const lumps = t > b.from * 0.6 ? b.lumps * (0.6 * Math.sin(x * 0.7 + bumps[0]) + 0.5 * Math.sin(x * 0.23 + bumps[1])) : 0;
        top = Math.min(floor, this.bankTop(b, t, floor) + lumps);
      }
      ground[x] = Math.round(top);
    }
    this.layFace();
    this.layStones();
    // the stones are solid too: the ground's top is now whatever's highest
    for (let x = 0; x < cols; x++) {
      let y = 0;
      while (y < rows - 1 && !earth[y * cols + x]) y++;
      ground[x] = y;
    }
  }

  /** a bank's top, `t` of the way across it from the screen's edge: the
   *  land (and its knoll) going down into the water, the shallow shelf,
   *  then the drop to the floor, by way of its ledge */
  private bankTop(b: BankShape, t: number, floor: number) {
    const { S } = this;
    const ease = (v: number) => {
      const k = Math.min(1, Math.max(0, v));
      return k * k * (3 - 2 * k);
    };
    if (t < b.from) {
      const u = t / b.from;
      return S - b.shore + (b.shore + 1) * ease(u) - b.knoll * Math.exp(-(((u - 0.3) / 0.22) ** 2));
    }
    if (t < b.to) return S + 1 + (b.shelf - 1) * ease((t - b.from) / (b.to - b.from));
    const u = (t - b.to) / (1 - b.to);
    let drop = ease(u);
    if (b.ledge) {
      const [at, down, wide] = b.ledge;
      const on = at + wide;
      drop = u < at ? down * ease(u / at) : u < on ? down : down + (1 - down) * ease((u - on) / (1 - on));
    }
    return S + b.shelf + (floor - S - b.shelf) * drop;
  }

  /** the earth's face, cut through where the screen meets it: its rim
   *  catching the light, a crumbly topsoil under that, then the layers laid
   *  down beneath it — dark silt, clay, sand and gravel, tilted a little,
   *  each bank its own way — with pebbles and the odd rock caught in them */
  private layFace() {
    const { f, rnd, S, ground, earth } = this;
    const { cols, rows } = f;
    // the layers top to bottom, as each row's kind (0 silt, 1 clay, 2 sand,
    // 3 gravel), with room above and below for their tilt
    const PAD = 40;
    const layers = new Uint8Array(rows + PAD * 2);
    for (let y = 0, last = -1; y < layers.length; ) {
      let kind = Math.floor(rnd() * 4);
      if (kind === last) kind = (kind + 1) % 4;
      last = kind;
      const thick = kind === 1 ? 1 + Math.floor(rnd() * 2) : 2 + Math.floor(rnd() * 4);
      for (let j = 0; j < thick && y < layers.length; j++, y++) layers[y] = kind;
    }
    // each bank's tilt, carried evenly across the floor between them
    const wl = this.bankWidth(0);
    const wr = this.bankWidth(1);
    const offL = BANKS[0].tilt * wl;
    const offR = BANKS[1].tilt * wr;
    const tilt = (x: number) =>
      x < wl
        ? BANKS[0].tilt * x
        : x > f.width - wr
          ? BANKS[1].tilt * (f.width - x)
          : offL + ((offR - offL) * (x - wl)) / Math.max(1, f.width - wr - wl);
    const wob = [rnd() * 6, rnd() * 6];
    const layerAt = (x: number, y: number) => {
      const ly = Math.round(y + tilt(x) + 1.3 * Math.sin(x * 0.08 + wob[0]) + 0.6 * Math.sin(x * 0.29 + wob[1])) + PAD;
      return layers[Math.max(0, Math.min(layers.length - 1, ly))];
    };
    for (let x = 0; x < cols; x++) {
      for (let y = Math.max(0, ground[x]); y < rows; y++) {
        const d = y - ground[x];
        const dry = y < S;
        const dot = bayer(x, y);
        let shade: number;
        if (d === 0) shade = dry ? P.b : P.d;
        else if (d === 1) shade = dry ? P.d : P.c;
        else if (d === 2) shade = dot < 0.2 ? P.c : P.e;
        else if (d < 5) shade = dot < 0.55 - d * 0.1 ? P.e : P.k;
        else {
          const kind = layerAt(x, y);
          if (kind === 0) shade = dot < 0.1 ? P.e : P.k;
          else if (kind === 1) shade = rnd() < 0.06 ? P.k : P.e;
          else if (kind === 2) shade = dot < 0.32 ? P.e : rnd() < 0.05 ? P.c : P.k;
          else shade = P.k;
        }
        earth[y * cols + x] = shade;
      }
    }
    // pebbles caught in it, thickest in the gravel, and more on the rockier
    // bank: a lit top-left, a shadowed bottom-right
    const n = Math.round((cols * rows) / 45);
    for (let i = 0; i < n; i++) {
      const x = Math.floor(rnd() * cols);
      const y = ground[x] + 5 + Math.floor(rnd() * Math.max(1, rows - ground[x] - 5));
      if (y >= rows - 1) continue;
      const rocky = this.fromEdge(x) < this.bankWidth(this.sideOf(x)) ? BANKS[this.sideOf(x)].rocks : 0.5;
      if (rnd() > (layerAt(x, y) === 3 ? 0.9 : 0.12) * Math.min(1, rocky)) continue;
      const w = 2 + (rnd() < 0.4 ? 1 : 0);
      const h = rnd() < 0.5 ? 1 : 2;
      for (let j = 0; j < h; j++)
        for (let i2 = 0; i2 < w; i2++) {
          const xx = x + i2;
          const yy = y + j;
          if (xx >= cols || yy - ground[xx] < 4 || !earth[yy * cols + xx]) continue;
          earth[yy * cols + xx] = i2 + j === 0 ? P.d : j === h - 1 && i2 === w - 1 && h > 1 ? P.e : P.c;
        }
    }
    // and rocks, cut through with it, deeper in the banks
    for (const side of [0, 1] as const) {
      const m = Math.round(this.bankWidth(side) * 0.07 * BANKS[side].rocks);
      for (let i = 0; i < m; i++) {
        const x = this.bankX(side, 0.05 + rnd() * 0.85);
        const c = Math.round(x);
        const r = 1.4 + rnd() * 1.8;
        const top = ground[c] + 5 + r;
        if (top >= rows - r) continue;
        this.stone(x, top + rnd() * (rows - r - top), r, true);
      }
    }
  }

  /** stones half sunk along the ground, more and bigger on the rockier
   *  bank, with a boulder or two jutting out of its slope; pebbles over the
   *  floor */
  private layStones() {
    const { f, rnd, ground } = this;
    for (const side of [0, 1] as const) {
      const b = BANKS[side];
      const w = this.bankWidth(side);
      const n = Math.round(w * 0.3 * b.rocks);
      for (let i = 0; i < n; i++) {
        const x = this.bankX(side, rnd());
        const r = 1.2 + rnd() * (1 + 1.4 * b.rocks);
        this.stone(x, ground[Math.round(Math.min(f.cols - 1, x))] + r * 0.35, r, false);
      }
      for (let i = 0; i < b.boulders; i++) {
        const x = this.bankX(side, between([b.to + 0.12, 0.8], (i + rnd()) / b.boulders));
        const r = 4 + rnd() * 1.6;
        this.stone(x, ground[Math.round(Math.min(f.cols - 1, x))] + r * 0.25, r, false);
      }
    }
    const wl = this.bankWidth(0);
    const wr = this.bankWidth(1);
    const n = Math.round(f.cols / 14);
    for (let i = 0; i < n; i++) {
      const x = wl + rnd() * (f.width - wl - wr);
      const r = 0.9 + rnd() * 1.2;
      this.stone(x, ground[Math.round(Math.min(f.cols - 1, x))] + r * 0.35, r, false);
    }
  }

  /** a stone, radius `r` (a little wider than tall), lit from the upper
   *  left: paler out of the water, darker cut through in the earth's face.
   *  Where it sits out over a slope, the earth's carried on under it, in its
   *  shadow, so nothing's left floating */
  private stone(cx: number, cy: number, r: number, buried: boolean) {
    const { f, S, ground, earth } = this;
    const { cols, rows } = f;
    for (let x = Math.floor(cx - r * 1.3); x <= cx + r * 1.3; x++) {
      if (x < 0 || x >= cols) continue;
      let bottom = -1;
      for (let y = Math.floor(cy - r); y <= cy + r; y++) {
        if (y < 0 || y >= rows) continue;
        const dx = (x - cx) / 1.3;
        const dy = y - cy;
        const d = Math.hypot(dx, dy);
        if (d > r) continue;
        const lean = (dx + dy) / r;
        let shade: number = lean < -0.6 ? P.m : lean < 0 ? P.b : lean < 0.6 ? P.d : P.c;
        if (d > r - 0.7) shade = P.e;
        if (buried) shade = DARKER[shade];
        else if (cy < S && shade !== P.e) shade = LIGHTER[shade];
        earth[y * cols + x] = shade;
        bottom = y;
      }
      if (!buried && bottom >= 0) for (let y = bottom + 1; y < Math.min(rows, ground[x]); y++) earth[y * cols + x] = P.k;
    }
  }

  /** reeds, cattails and grass on the banks; eelgrass and hornwort in the
   *  water — most by the banks, a few short ones out in the middle */
  private layPlants() {
    const { f, rnd, S, ground } = this;
    for (const side of [0, 1] as const) {
      const bank = BANKS[side];
      const w = this.bankWidth(side);
      // reeds and cattails in the shallows and on the bank, in clumps
      const clumps = Math.max(2, Math.round(w * bank.reeds));
      for (let c = 0; c < clumps; c++) {
        const x0 = this.bankX(side, 0.04 + rnd() * (bank.to - 0.04));
        // a clump fans out from its middle: blades a column or two apart,
        // the outer ones leaning further out and standing lower
        const blades = 2 + Math.floor(rnd() * 3);
        const phase = rnd() * 6.28;
        for (let b = 0; b < blades; b++) {
          const off = (b - (blades - 1) / 2) * 1.6;
          const x = Math.round(x0 + off);
          if (x < 0 || x >= f.cols) continue;
          const root = ground[x];
          // up out of the water, tall enough to stand clear of it
          const tip = Math.max(2, S - 5 - (S - 7) * (0.35 + rnd() * 0.65) * (1 - Math.abs(off) * 0.12));
          const len = root - tip;
          if (len < 4) continue;
          this.plants.push({
            kind: b === Math.floor(blades / 2) && rnd() < 0.5 ? "cattail" : "reed",
            x,
            root,
            len,
            lean: off * 0.05 + (rnd() - 0.5) * 0.04,
            phase: phase + b * 0.4,
            front: false,
          });
          if (rnd() < 0.6) this.root(x, root, 5 + rnd() * 8);
        }
      }
      // grass along the shore
      for (let i = 0; i < w * bank.grass; i++) {
        const x = Math.round(this.bankX(side, rnd() * bank.from * 1.2));
        if (x < 0 || x >= f.cols || ground[x] > S) continue;
        this.plants.push({ kind: "grass", x, root: ground[x], len: 1 + rnd() * 3, lean: (rnd() - 0.5) * 0.5, phase: rnd() * 6.28, front: false });
        if (rnd() < 0.3) this.root(x, ground[x], 3 + rnd() * 4);
      }
    }
    // under the water, rooted in the ground wherever it's deep enough
    const under = Math.round(f.cols / 9);
    for (let i = 0; i < under; i++) {
      const x = pickCol(f, rnd, 1.2);
      const depth = ground[x] - S;
      if (depth < 10) continue;
      const kind = rnd() < 0.75 ? "eel" : "horn";
      const len = Math.min(depth - 4, (kind === "eel" ? 8 : 6) + rnd() * depth * 0.6);
      this.plants.push({ kind, x, root: ground[x], len, lean: (rnd() - 0.5) * 0.15, phase: rnd() * 6.28, front: rnd() < 0.3 });
    }
  }

  /** a plant's roots, down into the earth's face from where it stands */
  private root(x: number, y: number, len: number) {
    const { f, rnd, earth } = this;
    let rx = x;
    for (let d = 2; d < len; d++) {
      rx += (rnd() - 0.5) * 0.9;
      const c = Math.round(rx);
      const yy = y + d;
      if (c < 0 || c >= f.cols || yy >= f.rows || !earth[yy * f.cols + c]) return;
      earth[yy * f.cols + c] = d < len * 0.6 ? P.c : P.e;
      // now and then a rootlet off to one side
      if (rnd() < 0.18) {
        const s = rnd() < 0.5 ? -1 : 1;
        if (c + s >= 0 && c + s < f.cols && earth[(yy + 1) * f.cols + c + s]) earth[(yy + 1) * f.cols + c + s] = P.e;
      }
    }
  }

  /** lily pads on the surface, stems to the floor — some round the lotus */
  private layPads() {
    const { f, rnd, S, ground } = this;
    const lotus = f.pond.lotus;
    const fits = (x: number, w: number) => {
      for (let i = Math.floor(x - w / 2); i <= x + w / 2; i++) if (i < 0 || i >= f.cols || ground[i] < S + 4) return false;
      return !this.pads.some((p) => Math.abs(p.x - x) < (p.w + w) / 2 + 1);
    };
    // and none crowding the lotus's stem where it comes up out of the water
    const offStem = (x: number, w: number) => lotus == null || Math.abs(x - lotus) > w / 2 + 4;
    // the lotus's leaves first, their stalks down toward its root, the frog
    // on the biggest
    const biggest = Math.max(...LOTUS_LEAVES.map(([, w]) => w));
    if (lotus != null)
      for (const [dx, w] of LOTUS_LEAVES) {
        const x = lotus + dx;
        if (fits(x, w))
          this.pads.push({ x, w, bloom: null, stemTo: x + dx * -0.15, phase: rnd() * 6.28, lotus: true, frog: w === biggest });
      }
    // the rest keep out from under the sign-off's words, and a flower, which
    // stands up out of the water toward them, a little further still
    const words = f.pond.words;
    const clear = (x: number, by: number) => !words || x < words.left - by || x > words.right + by;
    const add = (x: number) => {
      const w = Math.round(between(PAD_W, rnd()));
      if (!fits(x, w) || !offStem(x, w) || !clear(x, w / 2 + 4)) return false;
      const bloom = clear(x, 10) && rnd() < LILIES ? (rnd() < 0.6 ? "lily" : "bud") : null;
      this.pads.push({ x, w, bloom, stemTo: x + (rnd() - 0.5) * 8, phase: rnd() * 6.28, lotus: false, frog: false });
      return true;
    };
    const want = Math.round(f.cols / PAD_EVERY);
    for (let i = 0, made = 0; i < want * 20 && made < want; i++) if (add(pickCol(f, rnd, 1.7) + rnd())) made++;
  }

  private newKoi(i: number): Swimmer {
    const { rnd } = this;
    const len = between(KOI_LEN, rnd());
    const top = this.koiTop();
    let [x, y] = this.waterSpot(i % 2 ? "right" : "left", 8, 0.5);
    for (let tries = 0; tries < 80 && this.koiFloor(len, x) < top + 2; tries++)
      [x, y] = this.waterSpot(tries < 40 ? (i % 2 ? "right" : "left") : undefined, 8, 0.5);
    y = Math.max(top, Math.min(this.koiFloor(len, x), y));
    return {
      koi: pickKoi(rnd),
      len,
      x,
      y,
      dir: rnd() < 0.5 ? 1 : -1,
      speed: 0,
      cruise: between(CRUISE, rnd()),
      burst: 0,
      wag: rnd() * 6.28,
      turn: -1,
      goal: x,
      depth: y,
      gulping: false,
    };
  }

  /** the surface's row at column `x`: the swell and any stir in it */
  private surface(x: number) {
    const { t } = this;
    const c = Math.max(0, Math.min(this.f.cols - 1, Math.round(x)));
    const swell = SWELL * (0.6 * Math.sin(x * 0.13 + t * 0.025) + 0.4 * Math.sin(x * 0.051 - t * 0.017));
    return this.S + Math.max(-2, Math.min(1, Math.round(swell + this.wave[c])));
  }

  /** a stir in the surface at `x` */
  private stir(x: number, by: number) {
    const c = Math.round(x);
    for (let i = -1; i <= 1; i++) if (c + i >= 0 && c + i < this.f.cols) this.vel[c + i] += by * (i ? 0.5 : 1);
  }

  pointer(p: Pointer | null) {
    if (!p) {
      this.p = null;
      return;
    }
    const fast = Math.hypot(p.dx, p.dy) > SWEEP;
    if (fast) {
      for (const k of this.koi) {
        if (Math.hypot(k.x - p.x, k.y - p.y) > SCARE) continue;
        k.burst = 0.8;
        if (Math.sign(p.x - k.x) === k.dir && k.turn < 0) k.turn = 0;
        k.depth = k.y + (k.y < p.y ? -8 : 8);
      }
    }
    if (Math.abs(p.y - this.S) < 3 && (p.dx || p.dy)) this.stir(p.x, Math.max(-0.5, Math.min(0.5, p.dy * 0.25 - 0.15)));
    this.p = { ...p, dx: fast ? p.dx : 0, dy: fast ? p.dy : 0 };
  }

  /** the highest a koi's middle may swim: its back just under the surface */
  private koiTop() {
    return this.S + along(KOI_HEIGHT, 0.25) + 1;
  }

  /** the deepest a koi `len` long may swim with its middle at column `x`:
   *  all of it, fins and tail, clear of the ground whichever way it's
   *  turned — −∞ if it'd reach off the screen */
  private koiFloor(len: number, x: number) {
    const span = len / 2 + KOI_REACH_X;
    let lo = Infinity;
    for (let c = Math.floor(x - span); c <= Math.ceil(x + span); c++) {
      if (c < 0 || c >= this.f.cols) return -Infinity;
      lo = Math.min(lo, this.ground[c]);
    }
    return lo - KOI_REACH_Y - 1;
  }

  private swim(k: Swimmer) {
    const { rnd } = this;
    const top = this.koiTop();
    const p = this.p;
    if (p && !p.dx && Math.hypot(p.x - k.x, p.y - k.y) < CURIOUS && this.wet(p.x, p.y)) {
      k.goal = p.x;
      k.depth = p.y;
    } else if ((k.goal - k.x) * k.dir < 0 || rnd() < 0.0015) {
      k.goal = this.waterSpot(undefined, 8, 0.5)[0];
    }
    if (rnd() < 0.004) k.depth = this.waterSpot(undefined, 6, 0.5)[1];
    if (!k.gulping && rnd() < GULP) {
      k.gulping = true;
      k.depth = top + 0.5;
    }
    // turn about: if the goal's behind, or the water a little ahead runs
    // too shallow for it to carry on at about its depth
    const ahead = this.koiFloor(k.len, k.x + k.dir * 6);
    if (k.turn < 0 && (ahead < Math.max(top, k.y - 3) || (k.goal - k.x) * k.dir < -3)) k.turn = 0;
    if (k.turn >= 0) {
      const was = k.turn;
      k.turn += 1 / TURN_TICKS;
      if (was < 0.5 && k.turn >= 0.5) k.dir = k.dir === 1 ? -1 : 1;
      if (k.turn >= 1) k.turn = -1;
    }
    const target = k.cruise * (k.turn >= 0 ? 0.3 : 1) + k.burst;
    k.speed += (target - k.speed) * 0.05;
    k.burst *= 0.96;
    // on, only as far as there's water for all of it
    const next = k.x + k.dir * k.speed;
    if (this.koiFloor(k.len, next) >= top) k.x = next;
    else if (k.turn < 0) k.turn = 0;
    k.y += (k.depth - k.y) * 0.012;
    const floor = this.koiFloor(k.len, k.x);
    // (never caught in the shallows, but if it were: out toward the middle)
    if (floor < top) k.x += this.sideOf(k.x) === 0 ? 0.3 : -0.3;
    k.y = Math.max(top, Math.min(floor, k.y));
    if (k.gulping && k.y < top + 1) {
      k.gulping = false;
      const head = k.x + (k.dir * k.len) / 2;
      this.stir(head, -0.9);
      this.bubbles.push({ x: head, y: k.y - 1, vy: 0.15, ph: rnd() * 6 }, { x: head + k.dir, y: k.y, vy: 0.12, ph: rnd() * 6 });
      k.depth = this.waterSpot(undefined, 6, 0.5)[1];
    }
    k.wag += 0.09 + k.speed * 1.5;
  }

  /** a koi side on: tail fin, fins, then the body over them — squashed
   *  short about its middle while it turns about, as it would look turning
   *  toward you */
  private drawKoi(k: Swimmer) {
    const { g } = this;
    const squash = k.turn < 0 ? 1 : Math.max(0.22, Math.abs(Math.cos(Math.PI * k.turn)));
    const L = k.len * squash;
    const fin = k.koi.fin;
    const at = (s: number) => ({ x: k.x + k.dir * (0.5 - s) * L, y: k.y + Math.sin(k.wag - s * 4) * 0.3 * s });
    // tail fin, its spread changing as it sweeps across
    const tail = at(1);
    const spread = 0.55 + 0.32 * Math.sin(k.wag - 4);
    for (let d = 0; d <= 3.5 * squash + 0.5; d += 0.5) {
      const h = 0.6 + d * spread;
      for (let v = -h; v <= h; v += 0.5) g.put(tail.x - k.dir * d, tail.y + v, Math.abs(v) > h - 0.6 ? DARKER[fin] : fin);
    }
    // dorsal fin along the back, pectoral and pelvic fins below
    for (let s = 0.28; s <= 0.62; s += 0.5 / L) {
      const q = at(s);
      const h = along(KOI_HEIGHT, s);
      g.put(q.x, q.y - h - 0.8, fin);
      if (s < 0.4) g.put(q.x, q.y - h - 1.6, DARKER[fin]);
    }
    const pec = at(0.2);
    const ph = along(KOI_HEIGHT, 0.2);
    const flap = 1.6 + Math.sin(k.wag * 0.5) * 0.7;
    g.line(pec.x, pec.y + ph * 0.6, pec.x - k.dir * flap, pec.y + ph + 1.2, fin);
    const pel = at(0.56);
    g.put(pel.x, pel.y + along(KOI_HEIGHT, 0.56) + 0.7, fin);
    // the body: its markings, lit along the back, darker along the belly
    for (let s = 0; s <= 1; s += 0.5 / Math.max(4, L)) {
      const q = at(s);
      const h = along(KOI_HEIGHT, s);
      for (let v = -h; v <= h; v += 0.5) {
        const u = v / h;
        let shade = koiPatch(k.koi, s, u * 0.85 - 0.2);
        if (u < -0.72) shade = LIGHTER[shade];
        else if (u > 0.72) shade = DARKER[shade];
        g.put(q.x, q.y + v, shade);
      }
    }
    const eye = at(0.08);
    g.put(eye.x, eye.y - 0.5, k.koi.base === P.k ? P.a : P.k);
  }

  private drawPlant(pl: Plant) {
    const { g, S, t } = this;
    const up = pl.kind === "reed" || pl.kind === "cattail" || pl.kind === "grass";
    let lastX = pl.x;
    let lastY = pl.root;
    for (let d = 1; d <= pl.len; d++) {
      const y = pl.root - d;
      const share = d / pl.len;
      let x: number;
      if (up) {
        // the wind, above the water, sways their tops
        const aboveWater = Math.max(0, S - y) / 20;
        x = pl.x + pl.lean * d + Math.sin(t * 0.018 + pl.phase) * 1.6 * aboveWater ** 1.5;
      } else {
        // the current sways them all along, more toward their tips
        x = pl.x + pl.lean * d + Math.sin(t * 0.025 - d * 0.18 + pl.phase) * 2 * share;
      }
      const dry = y < S;
      let shade: number;
      switch (pl.kind) {
        case "reed":
        case "grass":
          // one shade a blade, its tip catching the light
          shade = dry ? (d > pl.len - 2 ? P.m : (pl.phase * 10) % 2 < 1 ? P.b : P.d) : P.e;
          break;
        case "cattail":
          shade = dry ? P.d : P.e;
          break;
        case "eel":
          shade = d % 3 === 0 ? P.d : P.c;
          break;
        default:
          shade = P.e;
      }
      g.line(lastX, lastY, x, y, shade);
      if (pl.kind === "horn" && d % 2 === 0 && d < pl.len - 1) {
        const side = d % 4 === 0 ? 1 : -1;
        g.put(x + side, y, P.c);
        g.put(x + side * 2, y - 1, P.d);
      }
      if (pl.kind === "eel" && share > 0.15 && pl.len > 14) g.put(x + 1, y, P.e);
      lastX = x;
      lastY = y;
    }
    if (pl.kind === "cattail") {
      // the head, just below the tip — lit down its left — the spike above
      const tx = Math.round(lastX);
      const ty = Math.round(lastY);
      for (let j = 2; j < 6; j++) {
        g.put(tx, ty + j, j === 2 ? P.b : P.d);
        g.put(tx + 1, ty + j, P.c);
      }
      g.put(tx, ty, P.d);
      g.put(tx, ty + 1, P.d);
    }
  }

  tick() {
    const { f, rnd, cells, g, S, wave, vel, earth } = this;
    const { cols, rows } = f;
    this.t++;
    // the surface's stirs spread and settle
    for (let x = 1; x < cols - 1; x++) vel[x] = (vel[x] + SPREAD * (wave[x - 1] + wave[x + 1] - 2 * wave[x])) * SETTLE;
    for (let x = 0; x < cols; x++) wave[x] += vel[x];
    for (const k of this.koi) this.swim(k);
    this.moveSchools();
    if (rnd() < BUBBLES) {
      const eel = this.plants.filter((p) => p.kind === "eel" || p.kind === "horn");
      const from = eel[Math.floor(rnd() * eel.length)];
      if (from) this.bubbles.push({ x: from.x, y: from.root - 1, vy: 0.08 + rnd() * 0.08, ph: rnd() * 6 });
    }
    this.bubbles = this.bubbles.filter((b) => {
      b.y -= b.vy;
      b.x += Math.sin(this.t * 0.15 + b.ph) * 0.08;
      if (b.y <= this.surface(b.x) + 0.5) {
        this.stir(b.x, -0.25);
        return false;
      }
      return true;
    });
    if (this.t % 90 === 0)
      for (const s of this.snails) {
        const next = s.x + s.dir;
        const c = Math.round(next);
        if (c < 1 || c >= cols - 1 || this.ground[c] < S + 2 || rnd() < 0.08) s.dir = s.dir === 1 ? -1 : 1;
        else s.x = next;
      }
    for (let i = 0; i < this.glints.length; i++) {
      this.glints[i] += 0.04;
      if (this.glints[i] >= f.width) this.glints[i] = 0;
    }

    // the water just under the surface, a touch lighter than the deep
    cells.set(earth);
    for (let x = 0; x < cols; x++) {
      for (let j = 1; j <= 5; j++) {
        const y = S + j;
        if (y >= this.ground[x] || y >= rows) break;
        if (bayer(x, y) < 0.6 - j * 0.11) g.under(x, y, P.k);
      }
    }
    for (const pl of this.plants) if (!pl.front) this.drawPlant(pl);
    // the stems: the pads', and the lotus's on down to its root
    for (const pad of this.pads) {
      const top = S + 1;
      const bottom = this.ground[Math.max(0, Math.min(cols - 1, Math.round(pad.stemTo)))];
      for (let y = top; y < bottom; y++) {
        const share = (y - top) / Math.max(1, bottom - top);
        const x = pad.x + (pad.stemTo - pad.x) * share + Math.sin(this.t * 0.02 + pad.phase + y * 0.1) * 0.6 * Math.sin(share * Math.PI);
        // faint: a hint of them, not bars across the water
        g.under(x, y, P.k);
      }
    }
    const lotus = f.pond.lotus;
    if (lotus != null && lotus > 0 && lotus < cols) {
      // the stem on down from where the lotus leaves it at the surface (its
      // two columns there, a shade darker under the water) — dead straight:
      // the lotus's own stem hangs on down behind the pond (`LotusBloom`),
      // and this has to cover it exactly
      const bottom = this.ground[lotus];
      for (let y = S + 1; y < bottom; y++) {
        g.put(lotus - 1, y, P.c);
        g.put(lotus, y, P.e);
      }
      // its root, a knobbly runner along the mud under its leaves
      const from = Math.max(1, lotus + LOTUS_LEAVES[0][0] - 3);
      const to = Math.min(cols - 2, lotus + 9);
      for (let x = from; x <= to; x++) {
        const y = this.ground[x];
        const i = x - lotus;
        g.put(x, y + 1, i % 4 === 0 ? P.c : P.d);
        g.put(x, y + 2, P.c);
        if (i % 5 === 2) g.put(x, y + 3, P.e);
      }
    }
    for (const k of this.koi) this.drawKoi(k);
    this.drawSchools();
    for (const pl of this.plants) if (pl.front) this.drawPlant(pl);
    for (const b of this.bubbles) g.put(b.x, b.y, P.m);
    for (const s of this.snails) {
      const c = Math.max(0, Math.min(cols - 1, Math.round(s.x)));
      this.stampSprite(SNAIL, c - 2, this.ground[c] - 3, s.dir === -1);
    }
    // the surface over it all
    for (let x = 0; x < cols; x++) {
      if (this.ground[x] <= S) continue;
      g.put(x, this.surface(x), P.b);
    }
    for (const gl of this.glints) g.put(gl, this.surface(gl), P.a);
    for (const pad of this.pads) this.drawPad(pad);
  }

  /** a pad floating: its underside a pixel into the water, its edge on
   *  the surface line, its top a pixel above, lit from the left — a lotus
   *  leaf's rim turned up a little at either end */
  private drawPad(pad: Pad) {
    const { g } = this;
    const x0 = Math.round(pad.x - pad.w / 2);
    const x1 = x0 + pad.w - 1;
    const y = this.surface(pad.x);
    for (let x = x0 + 1; x < x1; x++) g.put(x, y + 1, P.e);
    for (let x = x0; x <= x1; x++) {
      g.put(x, y, P.d);
      if (x > x0 && x < x1) g.put(x, y - 1, x < x0 + pad.w * 0.4 ? P.a : P.b);
    }
    g.put(x0, y, P.c);
    g.put(x1, y, P.c);
    if (pad.lotus) {
      g.put(x0, y - 1, P.b);
      g.put(x1, y - 1, P.c);
      if (pad.w >= 20) {
        g.put(x0, y - 2, P.m);
        g.put(x1, y - 2, P.d);
      }
    }
    if (pad.frog) {
      const shut = this.t % BLINK_EVERY < BLINK_TICKS;
      this.stampSprite(shut ? FROG_SHUT : FROG, Math.round(pad.x) - 6, y - 1 - FROG.length, false);
    }
    if (pad.bloom === "lily") this.stampSprite(LILY, Math.round(pad.x) - 2, y - 4, false);
    else if (pad.bloom === "bud") {
      const bx = x1 - 1;
      for (let j = 2; j < 5; j++) g.put(bx, y - j, P.c);
      g.put(bx, y - 5, P.x);
      g.put(bx, y - 6, P.w);
      g.put(bx + 1, y - 5, P.y);
    }
  }

  private stampSprite(sprite: readonly string[], x0: number, y0: number, flip: boolean) {
    const w = sprite[0].length;
    sprite.forEach((row, j) => {
      for (let i = 0; i < w; i++) {
        const l = row[flip ? w - 1 - i : i] as keyof typeof P;
        if (l in P) this.g.put(x0 + i, y0 + j, P[l]);
      }
    });
  }

  /** each school wanders its own side, the fish keeping together round it */
  private moveSchools() {
    const { rnd, f } = this;
    for (const s of this.schools) {
      s.vx = (s.vx + (rnd() - 0.5) * 0.03) * 0.97;
      s.vy = (s.vy + (rnd() - 0.5) * 0.015) * 0.95;
      // keep to its side, out of the text's way, and in the water
      const lo = s.side === 0 ? 4 : f.textR - 6;
      const hi = s.side === 0 ? f.textL + 6 : f.width - 4;
      if (s.x < lo) s.vx += 0.01;
      if (s.x > hi) s.vx -= 0.01;
      const c = Math.max(0, Math.min(f.cols - 1, Math.round(s.x + s.vx * 20)));
      if (s.y < this.S + 4) s.vy += 0.008;
      if (s.y > this.ground[c] - 4) s.vy -= 0.012;
      if (!this.wet(s.x + s.vx * 12, s.y)) s.vx = -s.vx;
      s.x += s.vx;
      s.y += s.vy;
    }
  }

  private drawSchools() {
    const { g, t } = this;
    for (const s of this.schools) {
      const dir = s.vx >= 0 ? 1 : -1;
      for (const fish of s.fish) {
        const x = s.x + fish.dx + Math.sin(t * 0.05 + fish.ph) * 0.8;
        const y = s.y + fish.dy + Math.sin(t * 0.07 + fish.ph * 2) * 0.5;
        if (!this.wet(x, y)) continue;
        g.put(x, y, P.m);
        if (this.wet(x - dir, y)) g.put(x - dir, y, P.b);
        if (this.wet(x - dir * 2, y)) g.put(x - dir * 2, y, P.c);
      }
    }
  }
}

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
/** the floor: its thickness (rows) in the middle, and how far the banks
 *  stand up out of the water at the screen's edges */
const FLOOR = 8;
const SHORE = 3;
/** the shallow shelf along each bank, where the reeds stand: how deep
 *  (rows), and where it runs (shares of the bank, from the edge) */
const SHELF = 5;
const SHELF_FROM = 0.12;
const SHELF_TO = 0.42;
/** how far in the banks slope, as a share of the gutter beside the text,
 *  to at most this many columns */
const BANK_SHARE = 0.85;
const BANK_MAX = 64;
/** the surface: its swell (rows; under a pixel each way, mostly), and how
 *  a stir in it spreads and settles */
const SWELL = 0.7;
const SPREAD = 0.08;
const SETTLE = 0.985;
/** lily pads: about one per this many columns, their widths, and the share
 *  with a lily open on them */
const PAD_EVERY = 26;
const PAD_W = [6, 13] as const;
const LILIES = 0.35;
/** the lotus's own leaves, as (centre, width) in columns from its stem —
 *  where its pads lay in the art it's drawn from, laid flat on the water */
const LOTUS_LEAVES = [
  [-62, 16],
  [-33, 26],
  [12, 12],
] as const;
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
type Pad = { x: number; w: number; bloom: "lily" | "bud" | null; stemTo: number; phase: number; lotus: boolean };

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
      this.snails.push({ x: this.bankX(side, 0.55 + rnd() * 0.3), dir: rnd() < 0.5 ? 1 : -1 });
      for (let i = 0; i < 2; i++) this.glints.push(pickCol(f, rnd, 1, side === 0 ? "left" : "right"));
    }
  }

  /** whether (x, y) is open water */
  private wet(x: number, y: number) {
    const c = Math.round(x);
    return c >= 0 && c < this.f.cols && y > this.S && y < this.ground[c];
  }

  /** a column `share` of the way down `side`'s bank, from the edge */
  private bankX(side: 0 | 1, share: number) {
    const w = this.bankWidth();
    return side === 0 ? w * share : this.f.width - w * share;
  }

  private bankWidth() {
    return Math.max(8, Math.min(this.f.textL * BANK_SHARE, BANK_MAX));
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

  /** the basin: banks standing out of the water at the edges, sloping down
   *  to a sandy floor; earth under it all, stones half sunk in it */
  private layGround() {
    const { f, rnd, S, ground, earth } = this;
    const { cols, rows } = f;
    const bank = this.bankWidth();
    const ph = rnd() * 6;
    for (let x = 0; x < cols; x++) {
      const floor = rows - FLOOR - Math.round(1.1 * Math.sin(x * 0.09 + ph) + 0.8 * Math.sin(x * 0.031 + ph * 2));
      const e = Math.max(0, Math.min(x + 0.5, f.width - x - 0.5));
      let top = floor;
      if (e < bank) {
        // the shore going down into the water, a shallow shelf, then the
        // drop to the floor
        const t = e / bank;
        const ease = (v: number) => {
          const k = Math.min(1, Math.max(0, v));
          return k * k * (3 - 2 * k);
        };
        if (t < SHELF_FROM) top = S - SHORE + (SHORE + 1) * ease(t / SHELF_FROM);
        else if (t < SHELF_TO) top = S + 1 + (SHELF - 1) * ease((t - SHELF_FROM) / (SHELF_TO - SHELF_FROM));
        else top = S + SHELF + (floor - S - SHELF) * ease((t - SHELF_TO) / (1 - SHELF_TO));
        top += Math.sin(x * 0.7) * 0.5;
      }
      ground[x] = Math.round(top);
    }
    for (let x = 0; x < cols; x++) {
      for (let y = Math.max(0, ground[x]); y < rows; y++) {
        const d = y - ground[x];
        // dark earth, its top edge catching the light — more out of the
        // water — flecked here and there
        let shade: number = P.k;
        if (d === 0) shade = y < S ? P.b : P.d;
        else if (d === 1) shade = y < S ? P.d : P.c;
        else if (d === 2 || (d < 5 && bayer(x, y) < 0.5 - d * 0.1)) shade = P.e;
        else if (rnd() < 0.035) shade = P.e;
        earth[y * cols + x] = shade;
      }
    }
    // stones and pebbles half sunk along the ground: bigger on the banks
    const stones = Math.round(cols / 5);
    for (let i = 0; i < stones; i++) {
      const x = pickCol(f, rnd, 0.7);
      const onBank = Math.min(x, f.width - x) < bank;
      const r = onBank ? 1.4 + rnd() * 2.8 : 0.9 + rnd() * 1.4;
      const cy = ground[x] + r * 0.35;
      const dry = cy < S;
      for (let y = Math.floor(cy - r); y <= cy + r; y++) {
        for (let xx = Math.floor(x - r * 1.3); xx <= x + r * 1.3; xx++) {
          if (xx < 0 || xx >= cols || y < 0 || y >= rows) continue;
          const dx = (xx - x) / 1.3;
          const dy = y - cy;
          const d = Math.hypot(dx, dy);
          if (d > r) continue;
          const lean = (dx + dy) / r;
          let shade: number = lean < -0.6 ? P.m : lean < 0 ? P.b : lean < 0.6 ? P.d : P.c;
          if (d > r - 0.7) shade = P.e;
          if (dry && shade !== P.e) shade = LIGHTER[shade];
          earth[y * cols + xx] = shade;
        }
      }
    }
  }

  /** reeds, cattails and grass on the banks; eelgrass and hornwort in the
   *  water — most by the banks, a few short ones out in the middle */
  private layPlants() {
    const { f, rnd, S, ground } = this;
    const bank = this.bankWidth();
    for (const side of [0, 1] as const) {
      // reeds and cattails in the shallows and on the bank, in clumps
      const clumps = Math.max(2, Math.round(bank / 9));
      for (let c = 0; c < clumps; c++) {
        const x0 = this.bankX(side, 0.04 + rnd() * (SHELF_TO - 0.04));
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
        }
      }
      // grass along the shore
      for (let i = 0; i < bank * 0.5; i++) {
        const x = Math.round(this.bankX(side, rnd() * 0.45));
        if (x < 0 || x >= f.cols || ground[x] > S) continue;
        this.plants.push({ kind: "grass", x, root: ground[x], len: 1 + rnd() * 3, lean: (rnd() - 0.5) * 0.5, phase: rnd() * 6.28, front: false });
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
    // the lotus's leaves first, their stalks down toward its root
    if (lotus != null)
      for (const [dx, w] of LOTUS_LEAVES) {
        const x = lotus + dx;
        if (fits(x, w)) this.pads.push({ x, w, bloom: null, stemTo: x + dx * -0.15, phase: rnd() * 6.28, lotus: true });
      }
    // a flower stands up out of the water into the sign-off's last line, so
    // only where it's clear of the words
    const words = f.pond.words;
    const clear = (x: number) => !words || x < words.left - 10 || x > words.right + 10;
    const add = (x: number) => {
      const w = Math.round(between(PAD_W, rnd()));
      if (!fits(x, w) || !offStem(x, w)) return false;
      const bloom = clear(x) && rnd() < LILIES ? (rnd() < 0.6 ? "lily" : "bud") : null;
      this.pads.push({ x, w, bloom, stemTo: x + (rnd() - 0.5) * 8, phase: rnd() * 6.28, lotus: false });
      return true;
    };
    const want = Math.round(f.cols / PAD_EVERY);
    for (let i = 0, made = 0; i < want * 20 && made < want; i++) if (add(pickCol(f, rnd, 1.7) + rnd())) made++;
  }

  private newKoi(i: number): Swimmer {
    const { rnd } = this;
    const [x, y] = this.waterSpot(i % 2 ? "right" : "left", 8, 0.5);
    return {
      koi: pickKoi(rnd),
      len: between(KOI_LEN, rnd()),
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

  private swim(k: Swimmer) {
    const { rnd, S, f } = this;
    const half = along(KOI_HEIGHT, 0.25);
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
      k.depth = S + half + 1.5;
    }
    // turn about: if the goal's behind, or the water ahead runs out
    const ahead = k.x + k.dir * (k.len * 0.25 + 3);
    const aground = !this.wet(ahead, k.y) || this.ground[Math.max(0, Math.min(f.cols - 1, Math.round(ahead)))] - k.y < half + 2;
    if (k.turn < 0 && (aground || (k.goal - k.x) * k.dir < -3)) k.turn = 0;
    if (k.turn >= 0) {
      const was = k.turn;
      k.turn += 1 / TURN_TICKS;
      if (was < 0.5 && k.turn >= 0.5) k.dir = k.dir === 1 ? -1 : 1;
      if (k.turn >= 1) k.turn = -1;
    }
    const target = k.cruise * (k.turn >= 0 ? 0.3 : 1) + k.burst;
    k.speed += (target - k.speed) * 0.05;
    k.burst *= 0.96;
    if (this.wet(k.x + k.dir * k.speed, k.y)) k.x += k.dir * k.speed;
    k.y += (k.depth - k.y) * 0.012;
    const c = Math.max(0, Math.min(f.cols - 1, Math.round(k.x)));
    k.y = Math.max(S + half + 1, Math.min(this.ground[c] - half - 2, k.y));
    if (k.gulping && k.y < S + half + 2) {
      k.gulping = false;
      this.stir(k.x, -0.9);
      this.bubbles.push({ x: k.x, y: k.y - 1, vy: 0.15, ph: rnd() * 6 }, { x: k.x + k.dir, y: k.y, vy: 0.12, ph: rnd() * 6 });
      k.depth = this.waterSpot(undefined, 6, 0.5)[1];
    }
    k.wag += 0.09 + k.speed * 1.5;
  }

  /** a koi side on: tail fin, fins, then the body over them — squashed
   *  short while it turns about, as it would look turning toward you */
  private drawKoi(k: Swimmer) {
    const { g } = this;
    const squash = k.turn < 0 ? 1 : Math.max(0.22, Math.abs(Math.cos(Math.PI * k.turn)));
    const L = k.len * squash;
    const fin = k.koi.fin;
    const at = (s: number) => ({ x: k.x - k.dir * s * L, y: k.y + Math.sin(k.wag - s * 4) * 0.3 * s });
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
      // two columns there, a shade darker under the water)
      const bottom = this.ground[lotus];
      for (let y = S + 1; y < bottom; y++) {
        const x = lotus - 1 + Math.sin((y - S) * 0.09) * 1.2;
        g.put(x, y, P.c);
        g.put(x + 1, y, P.e);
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
        g.put(x - dir, y, P.b);
        g.put(x - dir * 2, y, P.c);
      }
    }
  }
}

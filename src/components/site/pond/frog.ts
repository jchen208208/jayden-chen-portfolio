/**
 * The frog on the lotus's biggest leaf (`pond.ts`), and the dragonflies it
 * eats.
 *
 * The frog sits facing out of the screen. Now and then it hops round where
 * it sits to face left or right, side on, and after a while hops back, or
 * round to the other side. Dragonflies dart about over the water, hovering
 * a while between darts — never over the sign-off's words: anywhere under
 * them they keep down low over the water — and now and then come to hover
 * by the frog. One that hovers in its reach gets eaten:
 *
 * - side on, the frog's tongue flicks straight out to it and reels it in;
 * - facing out, when one hovers right in front of it, the tongue comes out
 *   at you — its tip swelling the nearer it comes, the way it would through
 *   a fisheye lens, until it's bigger than the frog — swallows the
 *   dragonfly whole and shrinks back in.
 *
 * Another flies in from the side of the screen a while later. A dragonfly
 * the pointer comes near darts off.
 *
 * All in the pond's shades: the frog grey, its eyes and tongue and the
 * dragonflies' bodies in the theme's light, their wings pale grey.
 */

import { pickCol, type Field, type Pointer } from "./field";
import { P, between, type Grid, type Rnd } from "./paint";

const withRow = (sprite: readonly string[], y: number, row: string) => sprite.map((r, i) => (i === y ? row : r));

/** the frog facing out of the screen, light from the upper left, its eyes in
 *  the light; with its eyes shut, for a blink or a gulp; and with its mouth
 *  open, the root of its tongue showing, as it licks out at you */
const FRONT = [
  "..am.....mb..",
  ".avkm...mvkb.",
  ".ammmmmmmmmd.",
  "amdmmmmmmmdbd",
  "ammdddddddmbd",
  "ambaaaaaaabdc",
  "mbdbmbbbmbddc",
  "bd.bdb.bdb.dc",
];
const FRONT_SHUT = withRow(FRONT, 1, ".abma...mbdb.");
const FRONT_OPEN = withRow(withRow(FRONT, 4, "amdkkkkkkkdbd"), 5, "ambkkxxxkkbdc");
/** …and side on, facing right (mirrored to face left): its eye up on its
 *  head, its haunch folded under it behind, its front leg under its chin */
const SIDE = [
  ".........am..",
  "........avkb.",
  "....aammmmmmb",
  "..ammmmmmmmmd",
  ".ammmmmmmdddc",
  "ambmmmaaaaabc",
  "mbbbbd.bbd...",
  "bddbdd.bdd...",
];
const SIDE_SHUT = withRow(SIDE, 1, "........abbb.");
const FROG_W = FRONT[0].length;
const FROG_H = FRONT.length;
/** where the tongue leaves its mouth, in the sprite: facing out, and side
 *  on (facing right) */
const MOUTH_FRONT = [6, 4.5] as const;
const MOUTH_SIDE = [12, 4] as const;

/** a hop round: how long it takes (ticks), how high it goes (rows), and how
 *  long it sits between hops (ticks) */
const HOP_TICKS = 16;
const HOP_HIGH = 3;
const SIT = [300, 720] as const;
/** blinks: about every this many ticks, for this many; and eyes shut this
 *  long for a gulp */
const BLINK_EVERY = 260;
const BLINK_TICKS = 6;
const GULP_TICKS = 14;
/**
 * The tongue: how long a lick takes (ticks), side on and coming out at you,
 * and how far through it the dragonfly's caught; how far it reaches side on
 * (columns); how big its tip swells coming at you (rows, its radius at the
 * nearest); the odds, a tick, of a lick at a dragonfly in reach; and how
 * long the frog's full after one (ticks).
 */
const LICK_SIDE = 14;
const LICK_FRONT = 24;
const CATCH_SIDE = 0.4;
const CATCH_FRONT = 0.45;
const REACH = 22;
const SWELL = 7;
const SNAP = 0.05;
const FULL = 360;

/** dragonflies: how many, how fast they dart (art px a tick), how long they
 *  hover between darts (ticks), how long before another comes once one's
 *  eaten (ticks), the odds a dart's to the frog, and how near the pointer
 *  scares one off */
const FLIES = 2;
const DART = 0.8;
const HOVER = [20, 90] as const;
const AGAIN = [420, 900] as const;
const TO_FROG = 0.2;
const SHOO = 7;
/** a dragonfly, facing right — its long tail, its thorax, its head and big
 *  eye — its two pairs of wings spread out either side of it, then swept
 *  back: flicked between every other tick */
const FLY = [
  ["....a.a..", "....m.m..", "zyyyyxxwk", "....m.m..", "....a.a.."],
  [".........", "..am.am..", "zyyyyxxwk", "..am.am..", "........."],
];
const FLY_W = FLY[0][0].length;

type Facing = -1 | 0 | 1;
type Fly = {
  x: number;
  y: number;
  /** where it's darting to */
  tx: number;
  ty: number;
  dir: 1 | -1;
  /** ticks left hovering, 0 while it darts */
  hover: number;
  /** ticks till another comes, while it's eaten */
  gone: number;
  /** on the frog's tongue */
  caught: boolean;
  ph: number;
};
type Lick = { t: number; front: boolean; fly: Fly; tx: number; ty: number };

const ease = (v: number) => {
  const k = Math.min(1, Math.max(0, v));
  return k * k * (3 - 2 * k);
};

export class Frog {
  private facing: Facing = 0;
  /** how far through a hop round (0–1), or −1 sitting; and which way it'll
   *  face when it lands */
  private hop = -1;
  private hopTo: Facing = 0;
  private sit: number;
  private lick: Lick | null = null;
  private full = 0;
  private gulp = 0;
  private t = 0;
  /** its sprite's top-left, this tick */
  private x = 0;
  private y = 0;
  private flies: Fly[] = [];

  constructor(
    private readonly f: Field,
    private readonly rnd: Rnd,
    private readonly g: Grid,
    /** the surface's row */
    private readonly S: number,
    /** the middle of the leaf it sits on */
    private readonly padX: number,
    /** the surface's row at a column, swell and all */
    private readonly surface: (x: number) => number,
  ) {
    this.sit = between(SIT, rnd());
    this.place();
    for (let i = 0; i < FLIES; i++) {
      const fly: Fly = { x: 0, y: 0, tx: 0, ty: 0, dir: 1, hover: 0, gone: 0, caught: false, ph: rnd() * 6.28 };
      this.aim(fly, false);
      fly.x = fly.tx;
      fly.y = fly.ty;
      fly.hover = Math.round(between(HOVER, rnd()));
      this.flies.push(fly);
    }
  }

  /** where it sits this tick: on its leaf, as it bobs with the swell, and
   *  up off it mid-hop */
  private place() {
    const lift = this.hop >= 0 ? Math.round(Math.sin(Math.PI * this.hop) * HOP_HIGH) : 0;
    this.x = Math.round(this.padX) - Math.floor(FROG_W / 2);
    this.y = this.surface(this.padX) - 1 - FROG_H - lift;
  }

  /** its mouth, where its tongue comes from */
  private mouth(): [number, number] {
    if (this.facing === 0) return [this.x + MOUTH_FRONT[0], this.y + MOUTH_FRONT[1]];
    const col = this.facing === 1 ? MOUTH_SIDE[0] : FROG_W - 1 - MOUTH_SIDE[0];
    return [this.x + col, this.y + MOUTH_SIDE[1]];
  }

  /** whether a dragonfly's in its reach: right in front of it facing out,
   *  or not too far ahead of its snout side on */
  private inReach(d: Fly) {
    if (this.facing === 0) return d.x >= this.x - 1 && d.x <= this.x + FROG_W && d.y >= this.y - 1 && d.y <= this.y + FROG_H;
    const [mx, my] = this.mouth();
    const ahead = (d.x - mx) * this.facing;
    return ahead >= 2 && ahead <= REACH && Math.abs(d.y - my) <= 2.5;
  }

  /** somewhere for a dragonfly to dart to: by the frog now and then, else
   *  anywhere over the water, keeping clear of the words */
  private aim(d: Fly, frogToo = true) {
    const { f, rnd, S } = this;
    if (frogToo && this.full <= 0 && this.hop < 0 && rnd() < TO_FROG) {
      const [mx, my] = this.mouth();
      if (this.facing === 0) {
        d.tx = mx + (rnd() - 0.5) * 4;
        d.ty = my - 1 + (rnd() - 0.5) * 2;
      } else {
        d.tx = mx + this.facing * between([6, REACH - 4], rnd());
        d.ty = my + (rnd() - 0.5) * 2;
      }
    } else {
      d.tx = pickCol(f, rnd, 0.6) + rnd();
      d.ty = between([3, S - 3], rnd());
    }
    d.tx = Math.max(2, Math.min(f.width - 3, d.tx));
    d.ty = Math.max(this.lowest(d.tx), Math.min(S - 2, d.ty));
  }

  /** the highest a dragonfly may fly at column `x`: under the words, if
   *  it's under them */
  private lowest(x: number) {
    const words = this.f.pond.words;
    return words && x > words.left - 3 && x < words.right + 3 ? Math.min(this.S - 3, words.bottom + 2) : 2;
  }

  /** in from the side of the screen */
  private arrive(d: Fly) {
    const { f, rnd, S } = this;
    const left = rnd() < 0.5;
    d.x = left ? 0 : f.width - 1;
    d.y = between([4, S - 6], rnd());
    d.dir = left ? 1 : -1;
    d.hover = 0;
    this.aim(d, false);
  }

  pointer(p: Pointer | null) {
    if (!p) return;
    const { rnd, S } = this;
    for (const d of this.flies) {
      if (d.gone || d.caught || this.lick?.fly === d) continue;
      if (Math.hypot(d.x - p.x, d.y - p.y) > SHOO) continue;
      d.tx = d.x + (d.x >= p.x ? 1 : -1) * between([12, 24], rnd());
      d.ty = Math.max(2, Math.min(S - 2, d.y - 3 - rnd() * 4));
      d.tx = Math.max(2, Math.min(this.f.width - 3, d.tx));
      d.ty = Math.max(this.lowest(d.tx), d.ty);
      d.hover = 0;
    }
  }

  tick(t: number) {
    const { rnd } = this;
    this.t = t;
    if (this.full > 0) this.full--;
    if (this.gulp > 0) this.gulp--;

    // a hop round, now and then, when it's not busy eating
    if (this.hop >= 0) {
      this.hop += 1 / HOP_TICKS;
      if (this.hop >= 0.5) this.facing = this.hopTo;
      if (this.hop >= 1) {
        this.hop = -1;
        this.sit = between(SIT, rnd());
      }
    } else if (!this.lick && --this.sit <= 0) {
      this.hopTo = this.facing === 0 ? (rnd() < 0.5 ? -1 : 1) : rnd() < 0.65 ? 0 : this.facing === 1 ? -1 : 1;
      this.hop = 0;
    }
    this.place();

    // the dragonflies
    for (const d of this.flies) {
      if (d.gone > 0) {
        if (--d.gone === 0) this.arrive(d);
        continue;
      }
      if (d.caught) continue;
      if (d.hover > 0) {
        d.hover--;
        d.x += Math.sin(t * 0.13 + d.ph) * 0.04;
        d.y += Math.sin(t * 0.21 + d.ph) * 0.06;
        if (d.hover === 0) this.aim(d);
      } else {
        const dx = d.tx - d.x;
        const dy = d.ty - d.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.6) d.hover = Math.round(between(HOVER, rnd()));
        else {
          // quick off the mark, slowing as it arrives
          const step = Math.min(dist, DART * Math.min(1, 0.3 + dist / 6));
          d.x += (dx / dist) * step;
          d.y += (dy / dist) * step;
          if (Math.abs(dx) > 0.3) d.dir = dx > 0 ? 1 : -1;
        }
      }
      // never up over the words
      const low = this.lowest(d.x);
      if (d.y < low) d.y += (low - d.y) * 0.35;
      d.y = Math.min(this.S - 2, d.y);
    }

    // a lick at one in reach
    const L = this.lick;
    if (L) {
      L.t += 1 / (L.front ? LICK_FRONT : LICK_SIDE);
      if (L.t >= (L.front ? CATCH_FRONT : CATCH_SIDE)) L.fly.caught = true;
      if (L.fly.caught && !L.front) [L.fly.x, L.fly.y] = this.tip(L);
      if (L.t >= 1) {
        L.fly.caught = false;
        L.fly.gone = Math.round(between(AGAIN, rnd()));
        this.lick = null;
        this.full = FULL;
        this.gulp = GULP_TICKS;
      }
    } else if (this.hop < 0 && this.full <= 0) {
      for (const d of this.flies) {
        if (d.gone || !this.inReach(d) || rnd() >= SNAP) continue;
        // it holds still for it
        d.hover = Math.max(d.hover, 99);
        this.lick = { t: 0, front: this.facing === 0, fly: d, tx: d.x, ty: d.y };
        break;
      }
    }
  }

  /** how far out the tongue is (0 in, 1 at the dragonfly) */
  private out(L: Lick) {
    const at = L.front ? CATCH_FRONT : CATCH_SIDE;
    return L.t < at ? ease(L.t / at) : 1 - ease((L.t - at) / (1 - at));
  }

  /** the tongue's tip, side on */
  private tip(L: Lick): [number, number] {
    const [mx, my] = this.mouth();
    const k = this.out(L);
    return [mx + (L.tx - mx) * k, my + (L.ty - my) * k];
  }

  /** the frog itself, on its leaf */
  draw() {
    const front = this.facing === 0;
    const shut = this.gulp > 0 || this.t % BLINK_EVERY < BLINK_TICKS;
    const sprite = front ? (this.lick?.front ? FRONT_OPEN : shut ? FRONT_SHUT : FRONT) : shut ? SIDE_SHUT : SIDE;
    this.g.stamp(sprite, this.x, this.y, this.facing === -1);
  }

  /** the dragonflies, and the tongue in front of them */
  drawAir() {
    const { g, t } = this;
    const L = this.lick;
    for (const d of this.flies) {
      if (d.gone || (d.caught && L?.front)) continue;
      g.stamp(FLY[(t >> 1) & 1], Math.round(d.x) - Math.floor(FLY_W / 2), Math.round(d.y) - 2, d.dir === -1);
    }
    if (!L) return;
    const [mx, my] = this.mouth();
    if (!L.front) {
      // flicked straight out, its tip a little blob
      const [tx, ty] = this.tip(L);
      g.line(mx, my, tx, ty, P.x);
      g.put(tx, ty, P.w);
      g.put(tx, ty + 1, P.y);
      g.put(tx + this.facing, ty, P.x);
      return;
    }
    // coming out at you: its tip swells the nearer it comes — faster and
    // faster, as through a fisheye — reaching over toward the dragonfly
    const k = this.out(L);
    const r = SWELL * k ** 1.6;
    const cx = mx + (L.tx - mx) * k * 0.8;
    const cy = my + (L.ty - my) * k * 0.8;
    g.line(mx, my, cx, cy, P.x);
    if (r < 1.2) {
      g.put(cx, cy, P.x);
      return;
    }
    // a tongue's tip, a little wider than it's tall, lit from the upper left
    // like everything else: a pale catch of light, a deeper rim, and the
    // groove down its middle
    const rx = r * 1.15;
    const ry = r * 0.95;
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        const d = Math.hypot(dx, dy);
        if (d > 1) continue;
        const lit = -(dx + dy) / 1.41;
        let s: number = d > 1 - 0.9 / r ? P.y : lit > 0.4 ? P.v : lit > 0.05 ? P.w : P.x;
        if (r > 3 && Math.abs(dx * rx) < 0.5 && dy > 0.15 && d < 1 - 1 / r) s = P.y;
        g.put(x, y, s);
      }
  }
}

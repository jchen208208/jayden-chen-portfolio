/**
 * "Sparks": a grinder just off each screen edge throwing sprays of sparks
 * in across the footer — in surges, a trickle between — each a hot pixel
 * with a short streak behind it, arcing under gravity, bouncing and
 * skittering along the footer's floor, and cooling as it goes: the light's
 * palest, down through its shades to grey, then out.
 *
 * Most burn out in the gutter; the odd long one arcs in behind the text,
 * cooled by then (`carries` keeps them as thick as the field's `reach`). The
 * pointer is in the way: sparks ricochet off it, and a quick swipe through a
 * spray flings them.
 */

import { wander } from "../../../resume/art/canvas";
import { carries, COOLING, type Field, type Pointer, type Sim, type SimSpec } from "./field";

/** sparks thrown a tick, per side: a trickle, surging up to this much more */
const TRICKLE = 0.5;
const SURGE = 2.8;
/** where the spray comes in: its height (share of the footer's, wandering
 *  between these) and its angle up from level, in radians, give or take
 *  `SPREAD` either way */
const HEIGHT = [0.3, 0.75] as const;
const ANGLE = [0.15, 0.7] as const;
const SPREAD = 0.45;
/** a spark's speed (art px a tick; most slow, a few fast) and how long it
 *  lives, in ticks */
const SPEED = [0.6, 2.9] as const;
const LIFE = [80, 190] as const;
const GRAVITY = 0.022;
const DRAG = 0.996;
/** off the floor: what's kept of the bounce, and of the slide */
const BOUNCE = 0.35;
const SKID = 0.75;
/** a spark that's stopped carrying in burns out over this many ticks */
const BURN_OUT = [5, 12] as const;
/** its streak, as a share of its speed */
const STREAK = 2.6;
/** the pointer: how near (art px) a spark ricochets off it, and how much of
 *  its own sweep it hands on to the sparks round it */
const RICOCHET = 2.5;
const FLING = 0.4;
const MAX = 1200;

type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number; out: boolean };

const lerp = (r: readonly [number, number], t: number) => r[0] + (r[1] - r[0]) * t;
/** a spark's shade: the hottest of the ramp (`COOLING`, 1) to the coolest */
const shadeOf = (s: Spark) => 1 + Math.min(COOLING.length - 2, Math.floor((s.age / s.life) * (COOLING.length - 1)));

class Sparks implements Sim {
  readonly cells: Uint8Array;
  private sparks: Spark[] = [];
  private t = 0;
  private owed = [0, 0];
  private p: Pointer | null = null;

  constructor(
    private readonly f: Field,
    private readonly rnd: () => number,
  ) {
    this.cells = new Uint8Array(f.cols * f.rows);
  }

  pointer(p: Pointer | null) {
    if (!p) {
      this.p = null;
      return;
    }
    // a sweep's push is kept a moment, fading, between pointer events
    const dx = Math.max(-4, Math.min(4, p.dx));
    const dy = Math.max(-4, Math.min(4, p.dy));
    this.p = { x: p.x, y: p.y, dx: (this.p?.dx ?? 0) * 0.5 + dx, dy: (this.p?.dy ?? 0) * 0.5 + dy };
  }

  private throwFrom(side: 0 | 1) {
    const { rnd, f } = this;
    const seed = side * 31 + 5;
    const t = this.t / 60;
    const surge = Math.max(0, wander(t * 4, seed)) ** 1.4;
    this.owed[side] += TRICKLE + SURGE * surge;
    const y0 = f.rows * lerp(HEIGHT, (wander(t * 2.2, seed + 1) + 1) / 2);
    const a0 = lerp(ANGLE, (wander(t * 3, seed + 2) + 1) / 2);
    const dir = side === 0 ? 1 : -1;
    while (this.owed[side] >= 1 && this.sparks.length < MAX) {
      this.owed[side]--;
      const a = a0 + (rnd() - 0.5) * 2 * SPREAD;
      const v = lerp(SPEED, rnd() ** 1.6);
      this.sparks.push({
        x: side === 0 ? 0 : f.width - 0.01,
        y: y0 + (rnd() - 0.5) * 3,
        vx: Math.cos(a) * v * dir,
        vy: -Math.sin(a) * v,
        age: 0,
        life: lerp(LIFE, rnd()),
        out: false,
      });
    }
    this.owed[side] = Math.min(this.owed[side], 1);
  }

  tick() {
    const { f, rnd, p } = this;
    this.t++;
    this.throwFrom(0);
    this.throwFrom(1);
    const floor = f.rows - 1;

    const kept: Spark[] = [];
    for (const s of this.sparks) {
      s.vy += GRAVITY;
      s.vx *= DRAG;
      s.vy *= DRAG;
      if (p) {
        const dx = s.x - p.x;
        const dy = s.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d < RICOCHET && d > 0.01) {
          const nx = dx / d;
          const ny = dy / d;
          const vn = s.vx * nx + s.vy * ny;
          if (vn < 0) {
            s.vx -= 1.7 * vn * nx;
            s.vy -= 1.7 * vn * ny;
          }
          s.x = p.x + nx * RICOCHET;
          s.y = p.y + ny * RICOCHET;
        }
        if (d < RICOCHET * 2) {
          s.vx += p.dx * FLING;
          s.vy += p.dy * FLING;
        }
      }
      const from = s.x;
      s.x += s.vx;
      s.y += s.vy;
      if (s.y > floor) {
        s.y = floor - (s.y - floor) * BOUNCE;
        s.vy = Math.abs(s.vy) > 0.15 ? -s.vy * BOUNCE : 0;
        s.vx *= SKID;
      }
      s.age++;
      if (!s.out && Math.floor(from) !== Math.floor(s.x) && !carries(f, from, s.x, rnd)) {
        s.out = true;
        s.life = Math.min(s.life, s.age + lerp(BURN_OUT, rnd()));
      }
      if (s.age < s.life && s.x >= 0 && s.x < f.width) kept.push(s);
    }
    this.sparks = kept;
    if (p) {
      p.dx *= 0.6;
      p.dy *= 0.6;
    }
    this.draw();
  }

  private plot(x: number, y: number, shade: number) {
    const { cols, rows } = this.f;
    const cx = Math.round(x);
    const cy = Math.round(y);
    if (cx < 0 || cx >= cols || cy < 0 || cy >= rows) return;
    const i = cy * cols + cx;
    const was = this.cells[i];
    // the hotter of two wins
    if (!was || shade < was) this.cells[i] = shade;
  }

  private draw() {
    this.cells.fill(0);
    const last = COOLING.length - 1;
    for (const s of this.sparks) {
      const shade = shadeOf(s);
      // the streak, cooling back along it
      const tx = s.vx * STREAK;
      const ty = s.vy * STREAK;
      const n = Math.ceil(Math.max(Math.abs(tx), Math.abs(ty)));
      for (let k = n; k >= 1; k--) {
        const along = k / Math.max(1, n);
        this.plot(s.x - tx * along, s.y - ty * along, Math.min(last, shade + 1 + Math.floor(along * 1.5)));
      }
      this.plot(s.x, s.y, shade);
    }
  }
}

export const SPEC: SimSpec = {
  letters: COOLING,
  hz: 60,
  warm: 240,
  make: (f, rnd) => new Sparks(f, rnd),
};

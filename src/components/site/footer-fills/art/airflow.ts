/**
 * "Airflow": the PC's fans blowing in off each screen edge — warm air
 * streaming in across the footer, each wisp a pixel leaving a short fading
 * streak, carried on a gently curling flow. The air comes off the fans hot,
 * in the light's palest, and cools through its shades to grey as it goes;
 * most peter out in the gutter, and a few faint wisps carry on in behind the
 * text (`carries` keeps them as thick as the field's `reach`).
 *
 * The flow is a steady push inward plus slow swirls (the curl of a few
 * drifting waves, so it never bunches up or thins out on its own). The
 * pointer stands in the way: the air parts round it — the flow past a post
 * — and a sweep of it stirs the wisps along.
 */

import { carries, COOLING, type Field, type Pointer, type Sim, type SimSpec } from "./field";

/** wisps let go a tick, per side */
const RATE = 0.65;
/** the push inward, in art px a tick */
const PUSH = 0.5;
/** the swirls: each a wave drifting through the stream function, its
 *  wavelength (art px), how hard it swirls (art px a tick) and drift speed */
const SWIRLS = [
  { len: 46, angle: 0.5, strength: 0.32, speed: 0.011 },
  { len: 27, angle: 2.1, strength: 0.18, speed: 0.017 },
  { len: 71, angle: -1.2, strength: 0.22, speed: 0.007 },
] as const;
/** how fast a wisp cools a tick, about, and once it's stopped carrying in */
const COOL = [0.0032, 0.0058] as const;
const PETER_OUT = 0.82;
/** a streak's fade a tick, and the brightness its shades step down at */
const TRAIL = 0.88;
const STEPS = [0.62, 0.34, 0.14] as const;
/** the pointer: its post's radius (art px), and how much of a sweep it
 *  hands on to the air round it */
const POST = 4;
const STIR = 0.25;
const MAX = 1400;

type Wisp = { x: number; y: number; heat: number; cool: number; out: boolean };

class Airflow implements Sim {
  readonly cells: Uint8Array;
  private glow: Float32Array;
  private shade: Uint8Array;
  private wisps: Wisp[] = [];
  private owed = [0, 0];
  private t = 0;
  private p: Pointer | null = null;
  private readonly waves: { kx: number; ky: number; amp: number; speed: number; phase: number }[][];

  constructor(
    private readonly f: Field,
    private readonly rnd: () => number,
  ) {
    const n = f.cols * f.rows;
    this.cells = new Uint8Array(n);
    this.glow = new Float32Array(n);
    this.shade = new Uint8Array(n);
    // each side its own swirls, so the two aren't mirror copies
    this.waves = [0, 1].map(() =>
      SWIRLS.map((s) => {
        const k = (Math.PI * 2) / s.len;
        const a = s.angle + (rnd() - 0.5) * 0.6;
        return { kx: Math.cos(a) * k, ky: Math.sin(a) * k, amp: s.strength / k, speed: s.speed, phase: rnd() * 6.283 };
      }),
    );
  }

  pointer(p: Pointer | null) {
    if (!p) {
      this.p = null;
      return;
    }
    const dx = Math.max(-4, Math.min(4, p.dx));
    const dy = Math.max(-4, Math.min(4, p.dy));
    this.p = { x: p.x, y: p.y, dx: (this.p?.dx ?? 0) * 0.5 + dx, dy: (this.p?.dy ?? 0) * 0.5 + dy };
  }

  /** the flow at (x, y), before the pointer: the push in from the nearer
   *  edge, and the swirls (the curl of their stream function) */
  private flow(x: number, y: number): [number, number] {
    const left = x < this.f.width / 2;
    // measured in from the nearer edge, so both sides flow alike
    const ex = left ? x : this.f.width - x;
    let u = PUSH;
    let v = 0;
    for (const w of this.waves[left ? 0 : 1]) {
      const c = w.amp * Math.cos(w.kx * ex + w.ky * y + w.phase + this.t * w.speed);
      // u = ∂ψ/∂y, v = −∂ψ/∂x
      u += c * w.ky;
      v -= c * w.kx;
    }
    // the swirls shouldn't turn the air back out
    u = Math.max(0.12, u);
    return [left ? u : -u, v];
  }

  tick() {
    const { f, rnd } = this;
    this.t++;
    for (const side of [0, 1] as const) {
      this.owed[side] += RATE;
      while (this.owed[side] >= 1 && this.wisps.length < MAX) {
        this.owed[side]--;
        this.wisps.push({
          x: side === 0 ? 0 : f.width - 0.01,
          y: 1 + rnd() * (f.rows - 2),
          heat: 1,
          cool: COOL[0] + (COOL[1] - COOL[0]) * rnd(),
          out: false,
        });
      }
    }

    for (let i = 0; i < this.glow.length; i++) this.glow[i] *= TRAIL;

    const p = this.p;
    // the flow at the pointer, which parts round it
    const at = p ? this.flow(p.x, p.y) : null;
    const kept: Wisp[] = [];
    for (const w of this.wisps) {
      let [u, v] = this.flow(w.x, w.y);
      if (p && at) {
        const zx = w.x - p.x;
        const zy = w.y - p.y;
        const r2 = zx * zx + zy * zy;
        if (r2 < POST * POST) {
          // inside the post: out to its edge
          const r = Math.sqrt(r2) || 1;
          w.x = p.x + (zx / r) * POST;
          w.y = p.y + (zy / r) * POST;
        } else if (r2 < (POST * 5) ** 2) {
          // flow V past a post: V − conj(V)·R² / conj(z)²
          const [ux, uy] = at;
          const ax = zx * zx - zy * zy;
          const ay = -2 * zx * zy;
          const d = ax * ax + ay * ay;
          // conj(V) / conj(z)², with conj(V) = ux − i·uy
          const qx = (ux * ax - uy * ay) / d;
          const qy = (-uy * ax - ux * ay) / d;
          u -= POST * POST * qx;
          v -= POST * POST * -qy;
          if (r2 < (POST * 2.5) ** 2) {
            u += p.dx * STIR;
            v += p.dy * STIR;
          }
        }
      }
      const fx = w.x;
      const fy = w.y;
      w.x += u;
      w.y += v;
      if (w.y < 0) w.y += f.rows;
      if (w.y >= f.rows) w.y -= f.rows;
      if (!w.out && Math.floor(fx) !== Math.floor(w.x) && !carries(f, fx, w.x, rnd)) w.out = true;
      w.heat = w.out ? w.heat * PETER_OUT : w.heat - w.cool;
      if (w.heat > 0.04 && w.x >= 0 && w.x < f.width) {
        this.lay(fx, fy, w.x, w.y, w.heat);
        kept.push(w);
      }
    }
    this.wisps = kept;
    if (p) {
      p.dx *= 0.6;
      p.dy *= 0.6;
    }
    this.draw();
  }

  /** a wisp's streak from where it was to where it is, in its shade */
  private lay(x0: number, y0: number, x1: number, y1: number, heat: number) {
    const { cols, rows } = this.f;
    // jumping the wrap from bottom to top, just mark the end
    if (Math.abs(y1 - y0) > rows / 2) y0 = y1;
    const shade = 1 + Math.min(COOLING.length - 2, Math.floor((1 - heat) * (COOLING.length - 1)));
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let k = 1; k <= n; k++) {
      const cx = Math.round(x0 + ((x1 - x0) * k) / n);
      const cy = Math.round(y0 + ((y1 - y0) * k) / n);
      if (cx < 0 || cx >= cols || cy < 0 || cy >= rows) continue;
      const i = cy * cols + cx;
      // the hotter of two wins
      if (this.glow[i] < STEPS[0] || shade <= this.shade[i]) this.shade[i] = shade;
      this.glow[i] = 1;
    }
  }

  private draw() {
    const last = COOLING.length - 1;
    for (let i = 0; i < this.cells.length; i++) {
      const g = this.glow[i];
      const s = this.shade[i];
      this.cells[i] =
        g > STEPS[0] ? s : g > STEPS[1] ? Math.min(last, s + 1) : g > STEPS[2] ? Math.min(last, s + 2) : 0;
    }
  }
}

export const SPEC: SimSpec = {
  letters: COOLING,
  hz: 60,
  warm: 300,
  make: (f, rnd) => new Airflow(f, rnd),
};

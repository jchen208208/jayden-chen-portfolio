/**
 * "Pond, from above": the bottom of the page as the lotus's pond seen from
 * overhead (`pond.ts`). Its shore winds along under the sign-off — stones
 * packed along the water's edge, rushes standing in it, grass and pebbles
 * thinning out onto the land behind — and rises into a cove round the
 * lotus, which floats in it seen from above too: round leaves, a little
 * cupped, and the flower opening ring by ring as the lotus beside the
 * sign-off (hidden, but still keeping time) plays its bloom. Down the
 * screen's edges the shore runs on as banks, curving in at the foot.
 *
 * Lily pads float in clusters — thickest out by the banks, a few behind the
 * text — some with a lily or a bud on them; under them koi glide about,
 * bending as they turn, tails sweeping. Now and then one comes up for a
 * gulp and sends a ring out over the water; water striders skate in short
 * pushes, and a petal or a leaf drifts by.
 *
 * Calm, all of it: the rings are thin, faint and few, and the koi cruise.
 * They come to see what the pointer is if it lingers over the water, and
 * dart off if it sweeps at them; it leaves small rings where it passes.
 * Nothing's drawn over the sign-off's words.
 */

import { pickCol, type Field, type Pointer, type Sim, type SimSpec } from "./field";
import { DARKER, Grid, LETTERS, P, along, bayer, between, koiShade, pickKoi, type Koi, type Rnd } from "./pond";

/** how far (rows) the pond reaches up above the foot of the lotus's pads
 *  beside the sign-off: room for the cove its lotus floats in */
const ABOVE = 36;
/** the shore along the top: how far (rows) below the foot of the lotus's
 *  pads it runs, give or take how far it wanders */
const SHORE = 4;
const SHORE_WANDER = 3;
/** the banks: how wide (art px) the water's kept off each edge, give or
 *  take, and the radius they curve round by at the top and the foot */
const BANK = [5, 9] as const;
const TOP_CORNER = 9;
const CORNER = 14;
/** the stones along the shore: how deep a band (art px), give or take —
 *  right out to the screen's edge down the banks — and how far past it
 *  the grass and pebbles thin out onto the land */
const BAND = [3, 6] as const;
const EDGE_BAND = 11;
const STRAY = 11;
/** rushes in clumps along the water's edge: about one per this many
 *  columns */
const RUSH_EVERY = 14;
/** the lotus: how far (rows) up from the foot of its pads its flower
 *  floats, the flower's reach open (art px), its leaves as (across, down
 *  from the flower, radius), and the open water the cove leaves round them */
const LOTUS_UP = 18;
const FLOWER_R = 12;
const LOTUS_LEAVES = [
  [-30, 7, 12],
  [-54, 3, 7],
  [20, 9, 8],
] as const;
const COVE = 4;
/** lily pads: about one per this many columns, their radii, and the share
 *  with a lily open on them */
const PAD_EVERY = 15;
const PAD_R = [3.2, 7.6] as const;
const LILIES = 0.3;
/** koi: about one per this many columns, their lengths (art px), their
 *  cruising speed (art px a tick) and how sharply they can turn */
const KOI_EVERY = 70;
const KOI_LEN = [14, 21] as const;
const CRUISE = [0.1, 0.2] as const;
const TURN = 0.018;
/** a koi's odds of coming up for a gulp, a tick */
const GULP = 0.0012;
/** the rings: how fast they spread (art px a tick) and how far, and the
 *  odds of one from nowhere in particular (a bug landing), a tick */
const RING_SPEED = 0.2;
const RING_MAX = [6, 11] as const;
const STRAY_RING = 0.004;
/** the pointer: how near (art px) the koi come to see it, how near a sweep
 *  scares them, and how fast that sweep has to be (art px a move); and how
 *  far it goes between the rings it leaves */
const CURIOUS = 16;
const SCARE = 9;
const SWEEP = 2.5;
const POINTER_RING = 7;
/** water striders and drifting things, per side */
const STRIDERS = 1;
const DRIFTERS = 2;
/** the sky's sheen on the water: faint streaks, about one per this many
 *  columns, drifting slowly by */
const SHEEN_EVERY = 6;
/** weed under the water, by the banks: clumps per side */
const WEEDS = 9;

/** the body's half-width along it, nose (0) to the tail's root (1) */
const KOI_WIDTH = [
  [0, 1.1],
  [0.08, 2],
  [0.26, 2.6],
  [0.5, 2.2],
  [0.75, 1.2],
  [0.92, 0.6],
  [1, 0.5],
] as const;
const SPINE = 12;

type Swimmer = {
  koi: Koi;
  len: number;
  /** the spine, nose first: each point follows the one ahead at `len / SPINE` */
  spine: { x: number; y: number }[];
  heading: number;
  speed: number;
  cruise: number;
  burst: number;
  wag: number;
  goal: { x: number; y: number };
};
type Ring = { x: number; y: number; r: number; max: number };
type Strider = { x: number; y: number; vx: number; vy: number; rest: number };
type Drifter = { x: number; y: number; sprite: readonly string[]; vx: number; phase: number };
type Sheen = { x: number; y: number; len: number; vx: number; shade: number };
type Rush = { x: number; y: number; blades: { a: number; len: number }[]; phase: number };
type Part = { x: number; y: number; r: number; leaf: boolean };

/** eases 0 → 1 with a slow start and finish */
const ease = (v: number) => {
  const k = Math.min(1, Math.max(0, v));
  return k * k * (3 - 2 * k);
};

const STRIDER = ["d...d", ".dcd.", "..c..", ".dcd.", "d...d"];
const LILY = ["..w.w..", ".wvwvw.", "wvvyvvw", ".vyxyv.", "wvvyvvw", ".wvwvw.", "..w.w.."];
/** a bud lying on its pad, closed, pointing off at a slant */
const BUD = ["wv.", "vxv", ".vy"];
const PETAL = ["wv.", ".wx"];
const LEAF = [".mb.", "mbbc", ".cc."];

class PondTop implements Sim {
  readonly cells: Uint8Array;
  private readonly g: Grid;
  /** what lies over the koi and doesn't move: pads, lilies, banks */
  private readonly over: Uint8Array;
  /** what lies under the koi, deep in the water: weed */
  private readonly under: Uint8Array;
  /** where the water is (1) and the land (0) */
  private readonly water: Uint8Array;
  /** the water's surface, where the shore along the top starts from */
  private readonly S: number;
  private rushes: Rush[] = [];
  /** how far open the lotus is, and how far it's opening to */
  private open = -1;
  private openTo = 1;
  private sheen: Sheen[] = [];
  private koi: Swimmer[] = [];
  private rings: Ring[] = [];
  private striders: Strider[] = [];
  private drifters: Drifter[] = [];
  private p: Pointer | null = null;
  private trail = 0;
  private t = 0;

  constructor(
    private readonly f: Field,
    private readonly rnd: Rnd,
  ) {
    const { cols, rows } = f;
    this.cells = new Uint8Array(cols * rows);
    this.g = new Grid(cols, rows, this.cells);
    this.over = new Uint8Array(cols * rows);
    this.under = new Uint8Array(cols * rows);
    this.water = new Uint8Array(cols * rows);
    this.S = f.pond?.surface ?? ABOVE;
    this.layShore();
    this.layWeed();
    this.layPads();
    for (const part of this.lotusParts()) if (part.leaf) this.lotusLeaf(part);
    for (let i = 0; i < cols / SHEEN_EVERY; i++) {
      const [x, y] = this.spot(undefined, 2);
      this.sheen.push({ x, y, len: 2 + Math.floor(rnd() * 5), vx: 0.004 + rnd() * 0.008, shade: rnd() < 0.8 ? P.k : P.e });
    }
    const n = Math.max(3, Math.round(cols / KOI_EVERY));
    for (let i = 0; i < n; i++) this.koi.push(this.newKoi(i));
    for (const side of ["left", "right"] as const) {
      for (let i = 0; i < STRIDERS; i++) {
        const [x, y] = this.spot(side, 6);
        this.striders.push({ x, y, vx: 0, vy: 0, rest: rnd() * 80 });
      }
      for (let i = 0; i < DRIFTERS; i++) {
        const [x, y] = this.spot(side, 4);
        this.drifters.push({
          x,
          y,
          sprite: rnd() < 0.5 ? PETAL : LEAF,
          vx: (rnd() < 0.5 ? -1 : 1) * (0.008 + rnd() * 0.01),
          phase: rnd() * 6.28,
        });
      }
    }
  }

  private wet(x: number, y: number) {
    const cx = Math.round(x);
    const cy = Math.round(y);
    return cx >= 0 && cx < this.f.cols && cy >= 0 && cy < this.f.rows && this.water[cy * this.f.cols + cx] === 1;
  }

  /** somewhere on open water on `side`, `margin` clear of the banks — as
   *  likely as the field's `reach` there, so mostly out by the edges */
  private spot(side: "left" | "right" | undefined, margin: number): [number, number] {
    const { f, rnd } = this;
    for (let i = 0; i < 60; i++) {
      const x = pickCol(f, rnd, 1, side) + rnd();
      const y = margin + rnd() * (f.rows - margin * 2);
      if (this.wet(x - margin, y) && this.wet(x + margin, y) && this.wet(x, y + margin)) return [x, y];
    }
    return [f.cols / 2, f.rows / 2];
  }

  /** the lotus seen from above: its flower, where its stem comes up, and
   *  its leaves round it */
  private lotusParts(): Part[] {
    const lotus = this.f.pond?.lotus;
    if (lotus == null) return [];
    const fy = this.S - LOTUS_UP;
    return [
      { x: lotus, y: fy, r: FLOWER_R, leaf: false },
      ...LOTUS_LEAVES.map(([dx, dy, r]) => ({ x: lotus + dx, y: fy + dy, r, leaf: true })),
    ];
  }

  /** whether (x, y) is over the sign-off's words, which nothing covers */
  private onWords(x: number, y: number) {
    const w = this.f.pond?.words;
    return !!w && y < w.bottom + 1 && x >= w.left - 2 && x <= w.right + 2;
  }

  /** where the water starts down each column, along the top: wandering a
   *  little, rising into a cove round the lotus, and kept down below the
   *  sign-off's words, stones and all */
  private shoreLine() {
    const { f, rnd, S } = this;
    const { cols } = f;
    const ph = [rnd() * 6.28, rnd() * 6.28];
    const top = new Float32Array(cols);
    for (let x = 0; x < cols; x++)
      top[x] = S + SHORE + SHORE_WANDER * (0.6 * Math.sin(x * 0.05 + ph[0]) + 0.4 * Math.sin(x * 0.13 + ph[1]));
    for (const part of this.lotusParts()) {
      const R = part.r + COVE;
      for (let x = Math.max(0, Math.ceil(part.x - R)); x < Math.min(cols, part.x + R); x++)
        top[x] = Math.min(top[x], part.y - Math.sqrt(R * R - (x - part.x) ** 2));
    }
    // smoothed, so the cove's scallops meet softly
    const line = new Float32Array(cols);
    for (let x = 0; x < cols; x++) {
      let sum = 0;
      let n = 0;
      for (let j = Math.max(0, x - 3); j <= Math.min(cols - 1, x + 3); j++, n++) sum += top[j];
      line[x] = sum / n;
    }
    const w = f.pond?.words;
    if (w) {
      const need = w.bottom + BAND[1] + 2;
      for (let x = Math.max(0, w.left - 24); x <= Math.min(cols - 1, w.right + 24); x++) {
        const off = Math.max(0, w.left - 8 - x, x - (w.right + 8));
        line[x] = Math.max(line[x], need - off * 0.7);
      }
    }
    return line;
  }

  /** the water and its shore: the shore along the top, banks down the
   *  edges curving round at the top and the foot; stones packed along the
   *  water's edge (lit from the upper left), grass in their gaps, pebbles
   *  and grass thinning out onto the land behind them; the shallows */
  private layShore() {
    const { f, rnd, over, under, water } = this;
    const { cols, rows } = f;
    const shore = this.shoreLine();
    const narrow = f.textL < 40 ? 0.6 : 1;
    const reachIn = (side: 0 | 1, y: number) => {
      const w =
        between(BANK, 0.5 + 0.5 * Math.sin(y * 0.21 + side * 2.3) * Math.cos(y * 0.07 + side)) * narrow;
      const edge = side === 0 ? Math.round(w) : Math.floor(f.width - w);
      const up = shore[Math.max(0, Math.min(cols - 1, edge))] + TOP_CORNER - y;
      const down = y - (rows - CORNER);
      const round = (r: number, into: number) => (into > 0 ? r - Math.sqrt(Math.max(0, r * r - into * into)) : 0);
      return w + round(TOP_CORNER, up) + round(CORNER, down);
    };
    for (let y = 0; y < rows; y++) {
      const l = reachIn(0, y);
      const r = f.width - reachIn(1, y);
      for (let x = 0; x < cols; x++) water[y * cols + x] = x >= l && x < r && y >= shore[x] ? 1 : 0;
    }

    // how far each spot of land is from the water
    const dist = new Float32Array(cols * rows);
    for (let i = 0; i < dist.length; i++) dist[i] = water[i] ? 0 : 1e4;
    const D = Math.SQRT2;
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        let d = dist[i];
        if (!d) continue;
        if (x > 0) d = Math.min(d, dist[i - 1] + 1);
        if (y > 0) {
          d = Math.min(d, dist[i - cols] + 1);
          if (x > 0) d = Math.min(d, dist[i - cols - 1] + D);
          if (x < cols - 1) d = Math.min(d, dist[i - cols + 1] + D);
        }
        dist[i] = d;
      }
    for (let y = rows - 1; y >= 0; y--)
      for (let x = cols - 1; x >= 0; x--) {
        const i = y * cols + x;
        let d = dist[i];
        if (!d) continue;
        if (x < cols - 1) d = Math.min(d, dist[i + 1] + 1);
        if (y < rows - 1) {
          d = Math.min(d, dist[i + cols] + 1);
          if (x < cols - 1) d = Math.min(d, dist[i + cols + 1] + D);
          if (x > 0) d = Math.min(d, dist[i + cols - 1] + D);
        }
        dist[i] = d;
      }

    // the band of stones: deeper down the banks, out to the screen's edge
    const ph = rnd() * 6.28;
    const band = (x: number) => {
      const e = Math.min(x + 0.5, f.width - x - 0.5);
      const b = between(BAND, 0.5 + 0.5 * Math.sin(x * 0.17 + ph));
      return b + (EDGE_BAND - b) * (1 - ease((e - 6) / 14));
    };
    const stones: { x: number; y: number; r: number }[] = [];
    for (let tries = 0; tries < cols * 10; tries++) {
      const x = rnd() * (cols + 2) - 1;
      const y = rnd() * rows;
      const d = dist[Math.floor(y) * cols + Math.max(0, Math.min(cols - 1, Math.floor(x)))];
      if (!d || d > band(x) + 1.5 || this.onWords(x, y)) continue;
      const r = 1.6 + rnd() * 2.6;
      if (stones.some((s) => Math.hypot(s.x - x, s.y - y) < (s.r + r) * 0.8)) continue;
      stones.push({ x, y, r });
    }
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        const d = dist[i];
        if (!d || this.onWords(x, y)) continue;
        const bw = band(x);
        if (d <= bw) {
          // the stone it's in, if any: the nearest, by a clear margin
          let best = Infinity;
          let second = Infinity;
          let at: (typeof stones)[number] | null = null;
          for (const s of stones) {
            if (Math.abs(s.x - x) > 9 || Math.abs(s.y - y) > 9) continue;
            const dd = Math.hypot(x - s.x, y - s.y) / s.r;
            if (dd < best) {
              second = best;
              best = dd;
              at = s;
            } else if (dd < second) second = dd;
          }
          let shade = 0;
          if (at && best < 1.15 && second - best > 0.14) {
            const lean = (x - at.x + (y - at.y)) / at.r;
            shade = lean < -0.7 ? P.m : lean < -0.15 ? P.b : lean < 0.55 ? P.d : P.c;
            if (best > 0.85) shade = DARKER[shade];
          } else if (rnd() < 0.35) shade = rnd() < 0.5 ? P.c : P.e; // grass in the gaps
          else if (d > bw - 1.5 && rnd() < 0.5) shade = P.k;
          over[i] = shade;
        } else if (d <= bw + STRAY) {
          // grass and the odd pebble, thinning out away from the water
          const k = 1 - (d - bw) / STRAY;
          if (rnd() < 0.2 * k * k) over[i] = rnd() < 0.7 ? P.c : P.d;
          else if (rnd() < 0.04 * k) over[i] = P.b;
        }
      }
    }
    // the water's edge: a dark line where it laps the land; the shallows
    // just off it, faintly
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        if (!water[i]) continue;
        const land = (dx: number, dy: number) => {
          const xx = x + dx;
          const yy = y + dy;
          return xx >= 0 && xx < cols && yy >= 0 && yy < rows && !water[yy * cols + xx];
        };
        if (land(-1, 0) || land(1, 0) || land(0, -1) || land(0, 1)) {
          over[i] = P.e;
          continue;
        }
        let near = false;
        for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2 && !near; dx++) near = land(dx, dy);
        if (near && bayer(x, y) < 0.3) under[i] = P.k;
      }

    // rushes, in clumps at the water's edge
    const want = Math.round(cols / RUSH_EVERY);
    for (let tries = 0; tries < want * 60 && this.rushes.length < want; tries++) {
      const x = rnd() * cols;
      const y = rnd() * rows;
      const d = dist[Math.floor(y) * cols + Math.floor(x)];
      if (d < 1 || d > 2.5) continue;
      if (this.onWords(x - 6, y - 6) || this.onWords(x + 6, y - 6) || this.onWords(x, y - 6)) continue;
      if (this.rushes.some((r) => Math.hypot(r.x - x, r.y - y) < 7)) continue;
      const n = 6 + Math.floor(rnd() * 4);
      this.rushes.push({
        x,
        y,
        blades: Array.from({ length: n }, () => ({ a: rnd() * 6.28, len: 2.5 + rnd() * 3 })),
        phase: rnd() * 6.28,
      });
    }
  }

  /** a lotus leaf from above: round, no notch, its edge a little wavy,
   *  flat and dark, its veins running out to the rim from the middle where
   *  the stalk meets it; its rim lit along the upper left */
  private lotusLeaf({ x: cx, y: cy, r }: Part) {
    const { f, rnd, over } = this;
    const veins = 11 + Math.floor(rnd() * 3);
    const spin = rnd() * 6.28;
    const wob = rnd() * 6.28;
    const wob2 = rnd() * 6.28;
    for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) {
      for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
        if (x < 0 || x >= f.cols || y < 0 || y >= f.rows) continue;
        const dx = x - cx;
        const dy = y - cy;
        const d = Math.hypot(dx, dy);
        const a = Math.atan2(dy, dx);
        const rim = r * (1 + 0.035 * Math.sin(a * 3 + wob) + 0.025 * Math.sin(a * 8 + wob2)) + 0.3;
        if (d > rim) continue;
        let shade: number = P.e;
        if (d > rim - 1) shade = (dx + dy) / r < -0.45 ? P.b : P.c;
        else if (d < 1.5) shade = d < 0.8 ? P.c : P.d;
        else {
          const v = Math.abs(((((a - spin) * veins) / 6.28 + 100) % 1) - 0.5);
          if (v > 0.45 - 0.5 / d) shade = P.c;
        }
        over[y * f.cols + x] = shade;
      }
    }
  }

  /** the lotus's flower from above: three rings of pointed petals round
   *  its seed pod, each opening out after the one outside it and turning a
   *  little as it does — from a closed bud, `open` 0, to the open flower,
   *  1. Each petal's pale toward its base and the light's deeper shades
   *  toward its tip, seamed from its neighbours, lit from the upper left */
  private drawFlower(cx: number, cy: number, open: number) {
    const { g } = this;
    const rings = [
      { n: 8, turn: 0.2, bud: 3.6, full: FLOWER_R, at: ease(open / 0.7) },
      { n: 8, turn: 0.2 + Math.PI / 8, bud: 3, full: FLOWER_R * 0.7, at: ease((open - 0.2) / 0.6) },
      { n: 8, turn: 0.2, bud: 2.3, full: FLOWER_R * 0.42, at: ease((open - 0.45) / 0.55) },
    ];
    const lighter: Record<number, number> = { [P.v]: P.v, [P.w]: P.v, [P.x]: P.w, [P.y]: P.x, [P.z]: P.y };
    const pod = ease((open - 0.6) / 0.4);
    const R = FLOWER_R + 1;
    for (let y = Math.floor(cy - R); y <= cy + R; y++) {
      for (let x = Math.floor(cx - R); x <= cx + R; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const rho = Math.hypot(dx, dy);
        const phi = Math.atan2(dy, dx);
        // the topmost ring reaching this far out here
        let shade = 0;
        for (let k = rings.length - 1; k >= 0; k--) {
          const ring = rings[k];
          const turn = ring.turn + (1 - ring.at) * 0.35;
          const lobe = Math.abs(Math.cos((ring.n * (phi - turn)) / 2));
          // a tight bud's nearly round; open, each petal's broad, rounded
          // at its shoulders, coming to a point
          const round = 0.85 - 0.22 * ring.at;
          const size = ring.bud + (ring.full - ring.bud) * ring.at;
          const reach = size * (round + (1 - round) * (0.8 * lobe ** 0.45 + 0.2 * lobe ** 10));
          if (rho > reach + 0.35) continue;
          const q = rho / reach;
          shade = q > 0.84 || (lobe < 0.1 && q > 0.5) ? P.y : q < 0.45 ? P.v : q < 0.75 ? P.w : P.x;
          // the side toward the light, and the side away
          const facing = -(Math.cos(phi) + Math.sin(phi)) / Math.SQRT2;
          if (rho > 1.5 && facing < -0.45) shade = DARKER[shade];
          else if (rho > 1.5 && facing > 0.45) shade = lighter[shade] ?? shade;
          break;
        }
        // the seed pod and its ring of stamens, once the petals part
        if (pod > 0 && rho < 1.1 + pod * 1.5) shade = rho < 0.6 ? P.z : rho < 0.6 + pod ? P.y : P.x;
        if (shade) g.put(x, y, shade);
      }
    }
  }

  /** weed down in the water off the banks: dark fronds, fanning out */
  private layWeed() {
    const { f, rnd, under } = this;
    for (const side of ["left", "right"] as const) {
      for (let i = 0; i < WEEDS; i++) {
        const [x, y] = this.spot(side, 2);
        const fronds = 3 + Math.floor(rnd() * 4);
        for (let j = 0; j < fronds; j++) {
          const a = rnd() * 6.28;
          const len = 3 + rnd() * 6;
          const bend = (rnd() - 0.5) * 0.5;
          for (let d = 0; d <= len; d += 0.5) {
            const ang = a + bend * d * 0.3;
            const px = Math.round(x + Math.cos(ang) * d);
            const py = Math.round(y + Math.sin(ang) * d);
            if (px < 0 || px >= f.cols || py < 0 || py >= f.rows) continue;
            under[py * f.cols + px] = d < len * 0.55 ? P.e : P.k;
          }
        }
      }
    }
  }

  /** lily pads, in loose clusters — out by the banks, round the lotus, a
   *  few behind the text — some with a lily or a bud on them */
  private layPads() {
    const { f, rnd, over } = this;
    const pads: { x: number; y: number; r: number }[] = [];
    const tryPad = (x: number, y: number, r: number) => {
      if (!this.wet(x - r - 1, y) || !this.wet(x + r + 1, y) || !this.wet(x, y + r)) return false;
      // touching their neighbours, not overlapping them, so each reads as a pad
      if (pads.some((p) => Math.hypot(p.x - x, p.y - y) < p.r + r + 0.6)) return false;
      pads.push({ x, y, r });
      return true;
    };
    // the lotus's own flower and leaves are there first
    for (const part of this.lotusParts()) pads.push({ x: part.x, y: part.y, r: part.r });
    const want = Math.round(f.cols / PAD_EVERY);
    for (let i = 0, made = 0; i < want * 30 && made < want; i++) {
      // a cluster: one pad, then a couple more beside it
      const [x, y] = this.spot(undefined, 3);
      const r = between(PAD_R, rnd() ** 1.3);
      if (!tryPad(x, y, r)) continue;
      made++;
      for (let j = 0; j < 5; j++) {
        const a = rnd() * 6.28;
        const r2 = between(PAD_R, rnd() ** 1.6) * 0.8;
        if (tryPad(x + Math.cos(a) * (r + r2 + 0.8), y + Math.sin(a) * (r + r2 + 0.8), r2)) made++;
      }
    }
    for (const p of pads.slice(this.lotusParts().length)) {
      const notch = rnd() * 6.28;
      const veins = 5 + Math.floor(rnd() * 3);
      const spin = rnd() * 6.28;
      for (let y = Math.floor(p.y - p.r); y <= p.y + p.r; y++) {
        for (let x = Math.floor(p.x - p.r); x <= p.x + p.r; x++) {
          const dx = x - p.x;
          const dy = y - p.y;
          const d = Math.hypot(dx, dy);
          if (d > p.r) continue;
          const a = Math.atan2(dy, dx);
          const off = Math.abs(((a - notch + 9.42) % 6.28) - 3.14);
          if (off < 0.32 && d > 0.6) continue; // the notch
          // a rim lit at the upper left, a dark leaf inside it with its
          // veins running out from the middle
          let shade: number = dx + dy < -p.r * 0.6 && d < p.r - 1.5 ? P.d : P.e;
          if (d > p.r - 1) shade = dx + dy < -p.r * 0.3 ? P.a : dx + dy < p.r * 0.5 ? P.b : P.c;
          else {
            const v = Math.abs((((a - spin) * veins) / 6.28 + 100) % 1 - 0.5);
            if (v > 0.43 && d > 1.2) shade = P.c;
          }
          if (x >= 0 && x < f.cols && y >= 0 && y < f.rows) over[y * f.cols + x] = shade;
        }
      }
      if (rnd() < LILIES) {
        const sprite = p.r > 4 && rnd() < 0.7 ? LILY : BUD;
        const a = rnd() * 6.28;
        this.stamp(over, sprite, p.x + Math.cos(a) * p.r * 0.45, p.y + Math.sin(a) * p.r * 0.45);
      }
    }
  }

  /** a sprite of palette letters, centred on (x, y), onto `buf` */
  private stamp(buf: Uint8Array, sprite: readonly string[], x: number, y: number) {
    const { cols, rows } = this.f;
    const x0 = Math.round(x - sprite[0].length / 2);
    const y0 = Math.round(y - sprite.length / 2);
    sprite.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const l = row[i] as keyof typeof P;
        if (row[i] === "." || !(l in P)) continue;
        const cx = x0 + i;
        const cy = y0 + j;
        if (cx >= 0 && cx < cols && cy >= 0 && cy < rows) buf[cy * cols + cx] = P[l];
      }
    });
  }

  private newKoi(i: number): Swimmer {
    const { rnd } = this;
    const [x, y] = this.spot(i % 2 ? "right" : "left", 8);
    const len = between(KOI_LEN, rnd());
    const heading = rnd() * 6.28;
    const seg = len / SPINE;
    return {
      koi: pickKoi(rnd),
      len,
      spine: Array.from({ length: SPINE + 1 }, (_, j) => ({
        x: x - Math.cos(heading) * seg * j,
        y: y - Math.sin(heading) * seg * j,
      })),
      heading,
      speed: 0,
      cruise: between(CRUISE, rnd()),
      burst: 0,
      wag: rnd() * 6.28,
      goal: { x, y },
    };
  }

  bloom(open: number) {
    this.openTo = open;
    if (this.open < 0) this.open = open;
  }

  pointer(p: Pointer | null) {
    if (!p) {
      this.p = null;
      return;
    }
    const fast = Math.hypot(p.dx, p.dy) > SWEEP;
    if (fast) {
      for (const k of this.koi) {
        const h = k.spine[0];
        const d = Math.hypot(h.x - p.x, h.y - p.y);
        if (d < SCARE) {
          k.heading = Math.atan2(h.y - p.y, h.x - p.x);
          k.burst = 0.9;
          k.goal = this.awayFrom(p.x, p.y);
        }
      }
    }
    this.trail += Math.hypot(p.dx, p.dy);
    if (this.trail > POINTER_RING && this.wet(p.x, p.y)) {
      this.trail = 0;
      this.rings.push({ x: p.x, y: p.y, r: 0, max: 4 });
    }
    this.p = { ...p, dx: fast ? p.dx : 0, dy: fast ? p.dy : 0 };
  }

  private awayFrom(x: number, y: number) {
    for (let i = 0; i < 20; i++) {
      const [gx, gy] = this.spot(undefined, 6);
      if (Math.hypot(gx - x, gy - y) > 40) return { x: gx, y: gy };
    }
    return { x: this.f.cols - x, y: this.f.rows - y };
  }

  private swim(k: Swimmer) {
    const { rnd } = this;
    const head = k.spine[0];
    const p = this.p;
    // where it's headed: somewhere new once it's there, or now and then on
    // a whim; the pointer, if it's lingering near
    if (p && !p.dx && Math.hypot(p.x - head.x, p.y - head.y) < CURIOUS && this.wet(p.x, p.y)) k.goal = { x: p.x, y: p.y };
    else if (Math.hypot(k.goal.x - head.x, k.goal.y - head.y) < 6 || rnd() < 0.002) {
      const [x, y] = this.spot(undefined, 7);
      k.goal = { x, y };
    }
    let want = Math.atan2(k.goal.y - head.y, k.goal.x - head.x);
    // keep off the others' heads
    for (const o of this.koi) {
      if (o === k) continue;
      const d = Math.hypot(o.spine[0].x - head.x, o.spine[0].y - head.y);
      if (d < 7 && d > 0.01) want = Math.atan2(head.y - o.spine[0].y, head.x - o.spine[0].x) * 0.3 + want * 0.7;
    }
    // and off the banks: turn back in if the way ahead runs aground
    const ax = head.x + Math.cos(k.heading) * 5;
    const ay = head.y + Math.sin(k.heading) * 5;
    if (!this.wet(ax, ay) || ay < 2 || ay > this.f.rows - 3)
      want = Math.atan2(this.f.rows / 2 - head.y, this.f.cols / 2 - head.x);
    let turn = ((want - k.heading + 9.42) % 6.28) - 3.14;
    turn = Math.max(-TURN, Math.min(TURN, turn)) + (rnd() - 0.5) * 0.01;
    k.heading += turn;
    // speed: easing toward a cruise, slower when it's nearly there
    const near = Math.hypot(k.goal.x - head.x, k.goal.y - head.y);
    const target = k.cruise * Math.min(1, near / 12 + 0.35) + k.burst;
    k.speed += (target - k.speed) * 0.05;
    k.burst *= 0.96;
    head.x += Math.cos(k.heading) * k.speed;
    head.y += Math.sin(k.heading) * k.speed;
    const seg = k.len / SPINE;
    for (let i = 1; i < k.spine.length; i++) {
      const a = k.spine[i - 1];
      const b = k.spine[i];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      b.x = a.x + (dx / d) * seg;
      b.y = a.y + (dy / d) * seg;
    }
    k.wag += 0.08 + k.speed * 1.6;
    if (this.rnd() < GULP) this.rings.push({ x: head.x, y: head.y, r: 0, max: between(RING_MAX, this.rnd()) });
  }

  /** a koi drawn along its spine — body, then fins and tail — swaying a
   *  little more toward its tail */
  private drawKoi(k: Swimmer) {
    const { g } = this;
    const pts = k.spine;
    const n = pts.length - 1;
    const sway = (s: number) => Math.sin(k.wag - s * 4) * s * s * 0.8;
    const pose = (s: number) => {
      const fi = Math.min(n - 1e-6, s * n);
      const i = Math.floor(fi);
      const t = fi - i;
      const a = pts[i];
      const b = pts[i + 1];
      const tx = a.x - b.x;
      const ty = a.y - b.y;
      const tl = Math.hypot(tx, ty) || 1;
      const nx = -ty / tl;
      const ny = tx / tl;
      const off = sway(s);
      return { x: a.x + (b.x - a.x) * t + nx * off, y: a.y + (b.y - a.y) * t + ny * off, tx: tx / tl, ty: ty / tl, nx, ny };
    };
    const fin = k.koi.fin;
    // pectoral fins, flapping slowly
    const pf = pose(0.2);
    const w0 = along(KOI_WIDTH, 0.2);
    for (const side of [-1, 1]) {
      const reach = 2.2 + Math.sin(k.wag * 0.5 + side) * 0.7;
      const bx = pf.x + pf.nx * side * w0;
      const by = pf.y + pf.ny * side * w0;
      g.line(bx, by, bx + (pf.nx * side * 0.8 - pf.tx * 0.6) * reach, by + (pf.ny * side * 0.8 - pf.ty * 0.6) * reach, fin);
      g.line(bx - pf.tx, by - pf.ty, bx + (pf.nx * side * 0.5 - pf.tx) * reach, by + (pf.ny * side * 0.5 - pf.ty) * reach, fin);
    }
    // the tail fin, a fan off the end, flicking with the sway
    const tail = pose(1);
    const flick = Math.cos(k.wag - 4) * 0.6;
    const dirx = -tail.tx * Math.cos(flick) + tail.nx * Math.sin(flick);
    const diry = -tail.ty * Math.cos(flick) + tail.ny * Math.sin(flick);
    for (let d = 0; d <= 3.2; d += 0.5) {
      const half = 0.5 + d * 0.75;
      const cx = tail.x + dirx * d;
      const cy = tail.y + diry * d;
      for (let v = -half; v <= half; v += 0.5) g.put(cx - diry * v, cy + dirx * v, Math.abs(v) > half - 0.6 ? DARKER[fin] : fin);
    }
    // the body over them
    for (let s = 0; s <= 1; s += 0.5 / k.len) {
      const q = pose(s);
      const w = along(KOI_WIDTH, s);
      for (let v = -w; v <= w; v += 0.5) g.put(q.x + q.nx * v, q.y + q.ny * v, koiShade(k.koi, s, v / w));
    }
    // eyes, either side of the head
    const e = pose(0.07);
    const ew = along(KOI_WIDTH, 0.07) - 0.5;
    if (k.koi.base !== P.k) for (const side of [-1, 1]) g.put(e.x + e.nx * ew * side, e.y + e.ny * ew * side, P.k);
  }

  tick() {
    const { rnd, cells, over, g } = this;
    this.t++;
    for (const k of this.koi) this.swim(k);
    if (rnd() < STRAY_RING) {
      const [x, y] = this.spot(undefined, 4);
      this.rings.push({ x, y, r: 0, max: between(RING_MAX, rnd()) });
    }
    for (const s of this.striders) this.skate(s);
    for (const d of this.drifters) {
      d.x += d.vx;
      d.y += Math.sin(this.t * 0.01 + d.phase) * 0.006;
      if (!this.wet(d.x, d.y)) {
        d.vx = -d.vx;
        d.x += d.vx * 4;
      }
    }

    cells.set(this.under);
    for (const sh of this.sheen) {
      sh.x += sh.vx;
      if (!this.wet(sh.x + sh.len, sh.y)) {
        const [x, y] = this.spot(undefined, 2);
        sh.x = x;
        sh.y = y;
      }
      g.line(sh.x, sh.y, sh.x + sh.len, sh.y, sh.shade);
    }
    for (const k of this.koi) this.drawKoi(k);
    // the rings, on the open water between
    this.rings = this.rings.filter((r) => (r.r += RING_SPEED) < r.max);
    for (const r of this.rings) {
      const age = r.r / r.max;
      g.ring(r.x, r.y, r.r, age < 0.45 ? P.d : age < 0.75 ? P.c : P.e);
      if (r.max > 5 && r.r > 3) g.ring(r.x, r.y, r.r - 2.5, age < 0.6 ? P.c : P.e);
    }
    // the pads, lilies, the lotus's leaves and the shore over them; the
    // rushes, swaying a little; the lotus's flower
    for (let i = 0; i < cells.length; i++) if (over[i]) cells[i] = over[i];
    for (const r of this.rushes) {
      const sway = Math.sin(this.t * 0.02 + r.phase) * 0.6;
      for (const b of r.blades) {
        const tx = r.x + Math.cos(b.a) * b.len + sway;
        const ty = r.y + Math.sin(b.a) * b.len;
        g.line(r.x, r.y, tx, ty, P.c);
        g.put(tx, ty, b.a > 3.1 && b.a < 4.8 ? P.b : P.d);
      }
      g.put(r.x, r.y, P.e);
    }
    this.open = this.open < 0 ? this.openTo : this.open + (this.openTo - this.open) * 0.1;
    const flower = this.lotusParts()[0];
    if (flower) this.drawFlower(flower.x, flower.y, this.open);
    for (const d of this.drifters) this.stampCells(d.sprite, d.x, d.y);
    for (const s of this.striders) this.stampCells(STRIDER, s.x, s.y);
  }

  private stampCells(sprite: readonly string[], x: number, y: number) {
    this.stamp(this.cells, sprite, x, y);
  }

  /** a strider: still a while, then a push across the water, a tiny ring
   *  where it pushed off */
  private skate(s: Strider) {
    const { rnd } = this;
    if (s.rest > 0) {
      s.rest--;
      if (s.rest <= 0) {
        const a = rnd() * 6.28;
        const v = 0.35 + rnd() * 0.3;
        s.vx = Math.cos(a) * v;
        s.vy = Math.sin(a) * v * 0.7;
        this.rings.push({ x: s.x, y: s.y, r: 0, max: 3 });
      }
      return;
    }
    s.x += s.vx;
    s.y += s.vy;
    s.vx *= 0.94;
    s.vy *= 0.94;
    if (!this.wet(s.x - 3, s.y) || !this.wet(s.x + 3, s.y) || s.y < 3 || s.y > this.f.rows - 4) {
      s.vx = -s.vx * 2;
      s.vy = -s.vy * 2;
    }
    if (Math.hypot(s.vx, s.vy) < 0.04) s.rest = 60 + rnd() * 140;
  }
}

export const SPEC: SimSpec = {
  letters: LETTERS,
  hz: 30,
  warm: 90,
  pond: { view: "top", above: ABOVE },
  make: (f, rnd) => new PondTop(f, rnd),
};

/**
 * Where the subtitle's sprite is, moment by moment, and when each word shows.
 * Everything is in px from the top line's top-left corner; sprites sit on
 * whole art pixels (`PX`). Pure functions, so a plain script can check them.
 */
import { BALL, CAT, HEADINGS, PLANE, type SpriteId } from "./sprites";

/** screen px per art px — the name's scale */
export const PX = 4;

/** the text as it's laid out: the top line's width and its words' edges, its
 *  capitals' top and foot, and the foot of both lines */
export type Layout = { w: number; words: { l: number; r: number }[]; cap: number; base: number; h: number };

export type Dot = { x: number; y: number; o: number };
export type Frame = { sprite: SpriteId; x: number; y: number; dots?: Dot[] };
export type Run = {
  ms: number;
  at: (t: number) => Frame;
  /** the word, by index, that's being hit */
  hit?: (t: number) => number | null;
};
export type Act = {
  /** when it sets off, ms after the first paint: as the name's last letters
   *  land */
  start: number;
  load: Run;
  hover: Run;
  /** where it ends up; two sprites take turns, if it's breathing */
  park: Frame & { breath?: SpriteId };
  /** when something this far along the top line shows, ms into `load` */
  shows: (x: number) => number;
};

const snap = (v: number) => Math.round(v / PX) * PX;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const unit = (t: number) => Math.min(1, Math.max(0, t));

/* ── the paper plane ───────────────────────────────────────────────────────── */

type Pt = { x: number; y: number };

/** a line through points, measured, to be flown along by distance */
function track(pts: Pt[]) {
  const far = [0];
  for (let i = 1; i < pts.length; i++) far.push(far[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const length = far[far.length - 1];
  const at = (s: number) => {
    const d = Math.min(length, Math.max(0, s));
    let i = 1;
    while (i < pts.length - 1 && far[i] < d) i++;
    const t = unit((d - far[i - 1]) / (far[i] - far[i - 1] || 1));
    const [a, b] = [pts[i - 1], pts[i]];
    return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), angle: Math.atan2(b.y - a.y, b.x - a.x) };
  };
  return { length, at };
}

/** a smooth curve through `pts` (Catmull–Rom) */
function curve(pts: Pt[], steps = 14): Pt[] {
  const out: Pt[] = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const p = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    for (let n = 1; n <= steps; n++) {
      const t = n / steps;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
      out.push({ x: f(p[0].x, p[1].x, p[2].x, p[3].x), y: f(p[0].y, p[1].y, p[2].y, p[3].y) });
    }
  }
  return out;
}

const heading = (angle: number) => {
  const n = Math.round((angle / (2 * Math.PI)) * HEADINGS);
  return ((n % HEADINGS) + HEADINGS) % HEADINGS;
};
/** parked nose up, just off level */
const PARKED = HEADINGS - 2;

/** px between the trail's dots, how many show, and what the trail keeps clear
 *  of the plane's tail */
const TRAIL = { gap: 18, count: 9, clear: 34 };

function flight(pts: Pt[], ms: number): Run {
  const path = track(pts);
  const tail = TRAIL.gap * TRAIL.count + TRAIL.clear;
  const land = ms;
  // eases down to its landing, then the trail catches up and is gone
  const far = (t: number) => path.length * (1 - (1 - unit(t / land)) ** 1.5);
  const TRAIL_MS = 450;
  return {
    ms: land + TRAIL_MS,
    at: (t) => {
      const s = far(t);
      const p = path.at(s);
      const behind = s + unit((t - land) / TRAIL_MS) * tail;
      const dots: Dot[] = [];
      for (let k = Math.max(1, Math.ceil((behind - tail) / TRAIL.gap)); k * TRAIL.gap <= Math.min(s, behind) - TRAIL.clear; k++) {
        const d = path.at(k * TRAIL.gap);
        const age = (behind - TRAIL.clear - k * TRAIL.gap) / (tail - TRAIL.clear);
        dots.push({ x: snap(d.x), y: snap(d.y), o: age < 0.35 ? 0.7 : age < 0.7 ? 0.45 : 0.2 });
      }
      const facing = t >= land ? PARKED : heading(p.angle);
      return { sprite: `plane${facing}`, ...centred(p), dots };
    },
  };
}
const centred = ({ x, y }: Pt) => ({ x: snap(x - (PLANE * PX) / 2), y: snap(y - (PLANE * PX) / 2) });

function plane({ w, cap, base, h }: Layout): Act {
  const mid = (cap + base) / 2;
  const home = { x: w + 40, y: mid - 2 };
  // in from the left, along the line, and a loop two thirds of the way over
  const loop = { x: w * 0.64, r: 32 };
  const ring: Pt[] = [];
  for (let i = 1; i < 26; i++) {
    const a = Math.PI / 2 - (i / 26) * 2 * Math.PI;
    ring.push({ x: loop.x + (i / 26) * 26 + Math.cos(a) * loop.r, y: mid - loop.r + Math.sin(a) * loop.r });
  }
  const into = curve([{ x: -300, y: mid - 40 }, { x: -170, y: mid + 26 }, { x: -20, y: mid + 8 }, { x: w * 0.35, y: mid - 2 }, { x: loop.x, y: mid }]);
  const out = curve([{ x: loop.x + 26, y: mid }, { x: w * 0.85, y: mid + 5 }, { x: w + 14, y: mid + 5 }, home]);
  const load = flight([...into, ...ring, ...out], 1750);

  // up and back over the text, round its left end, and home under it
  const over = cap - 30;
  const under = h + 20;
  const round = curve([
    home,
    { x: w + 72, y: mid - 14 },
    { x: w + 44, y: over - 6 },
    { x: w * 0.75, y: over },
    { x: w * 0.25, y: over },
    { x: -30, y: over + 4 },
    { x: -58, y: (over + under) / 2 },
    { x: -26, y: under - 2 },
    { x: w * 0.25, y: under },
    { x: w * 0.75, y: under },
    { x: w + 6, y: under - 8 },
    home,
  ]);

  // the first time it's past somewhere, tail and all
  const shows = (x: number) => {
    for (let t = 0; t < load.ms; t += 10) if (load.at(t).x > x) return t;
    return load.ms;
  };
  return { start: 1150, load, hover: flight(round, 1900), park: { sprite: `plane${PARKED}`, ...centred(home) }, shows };
}

/* ── the tennis ball ───────────────────────────────────────────────────────── */

type Hop = { to: Pt; ms: number; up: number; word?: number };

function ball({ w, words, cap, base }: Layout): Act {
  const D = BALL * PX;
  const on = (i: number): Pt => ({ x: (words[i].l + words[i].r) / 2 - D / 2, y: cap - D });
  const home: Pt = { x: w + 8, y: base - D + 2 };
  const all = words.map((_, i) => i);
  const over = (i: number): Hop => ({ to: on(i), ms: 250, up: 22, word: i });

  const bounce = (from: Pt, hops: Hop[]): Run => {
    const ends = hops.reduce<number[]>((sum, hop) => [...sum, (sum.at(-1) ?? 0) + hop.ms], []);
    const ms = ends[ends.length - 1] + 90;
    /** the hop it's in, and how far through */
    const now = (t: number) => {
      const i = Math.max(0, ends.findIndex((end) => t < end));
      return t >= ends[ends.length - 1] ? { i: hops.length - 1, p: 1 } : { i, p: 1 - (ends[i] - t) / hops[i].ms };
    };
    /** the landing just past, if it's this fresh */
    const landed = (t: number, fresh: number) => {
      const i = ends.findIndex((end) => t >= end && t < end + fresh);
      return i < 0 ? null : hops[i];
    };
    return {
      ms,
      at: (t) => {
        const { i, p } = now(t);
        const a = i ? hops[i - 1].to : from;
        const b = hops[i].to;
        // flat for a moment as it lands
        const flat = landed(t, 45);
        if (flat && flat.up > 10) return { sprite: "ballFlat", x: snap(flat.to.x) - PX, y: snap(flat.to.y) };
        const spin = Math.floor(t / 90) % 2 ? "ballSide" : "ballUp";
        return {
          sprite: p === 1 ? "ballUp" : spin,
          x: snap(lerp(a.x, b.x, p)),
          y: snap(lerp(a.y, b.y, p) - hops[i].up * 4 * p * (1 - p)),
        };
      },
      hit: (t) => landed(t, 110)?.word ?? null,
    };
  };

  /** off the last word, down to the line's foot, and still */
  const settle: Hop[] = [
    { to: { x: home.x + 4, y: home.y }, ms: 270, up: 14 },
    { to: { x: home.x + 2, y: home.y }, ms: 170, up: 12 },
    { to: home, ms: 120, up: 5 },
  ];
  const load = bounce({ x: -150, y: cap - 60 }, [{ to: on(0), ms: 330, up: 14, word: 0 }, ...all.slice(1).map(over), ...settle]);
  const back = all.slice(0, -1).reverse().map(over);
  const hover = bounce(home, [{ to: on(words.length - 1), ms: 260, up: 34, word: words.length - 1 }, ...back, ...all.slice(1).map(over), ...settle]);

  // a word shows as it's hit, and what's under it a beat later
  const shows = (x: number) => 330 + 250 * Math.max(0, words.findIndex(({ r }, i) => x <= r || i === words.length - 1));
  return { start: 1450, load, hover, park: { sprite: "ballUp", x: snap(home.x), y: snap(home.y) }, shows };
}

/* ── the cat ───────────────────────────────────────────────────────────────── */

function cat({ w, cap }: Layout): Act {
  const W = CAT.w * PX;
  // its feet on the capitals, never in them
  const y = Math.floor((cap - CAT.h * PX) / PX) * PX;
  const home = snap(w - W - 4);
  const from = { x: -W - 24, y: y + 44 };
  const JUMP = 330;
  const WALK = 1500;
  const step = (t: number): SpriteId => (Math.floor(t / 110) % 2 ? "walkA" : "walkB");
  const walked = (t: number) => lerp(-8, home, unit((t - JUMP) / WALK));

  const load: Run = {
    ms: JUMP + WALK + 260,
    at: (t) => {
      if (t < JUMP) {
        const p = t / JUMP;
        return { sprite: "walkA", x: snap(lerp(from.x, -8, p)), y: snap(lerp(from.y, y, p) - 26 * 4 * p * (1 - p)) };
      }
      return { sprite: t < JUMP + WALK ? step(t) : "swishB", x: snap(walked(t)), y };
    },
  };

  /** awake: a look round, a stretch, a few swishes, and back to sleep */
  const beats: [SpriteId, number][] = [
    ["walkB", 260],
    ["stretch", 620],
    ["walkB", 160],
    ["swishA", 170],
    ["swishB", 130],
    ["walkB", 170],
    ["swishB", 130],
    ["swishA", 170],
    ["swishB", 130],
    ["walkB", 220],
  ];
  const hover: Run = {
    ms: beats.reduce((sum, [, ms]) => sum + ms, 0),
    at: (t) => {
      let left = t;
      const beat = beats.find(([, ms]) => (left -= ms) < 0) ?? beats[beats.length - 1];
      return { sprite: beat[0], x: home, y };
    },
  };

  // it shows as the cat gets there, so there's always something underfoot
  const shows = (x: number) => JUMP + WALK * unit((x - W + 8) / (home + 8));
  return { start: 1000, load, hover, park: { sprite: "sleepA", x: home, y, breath: "sleepB" }, shows };
}

export type ActName = "plane" | "ball" | "cat";
export const ACTS: Record<ActName, (layout: Layout) => Act> = { plane, ball, cat };

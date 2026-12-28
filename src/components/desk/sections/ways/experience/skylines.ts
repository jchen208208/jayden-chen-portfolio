import shanghai from "@/assets/experience/shanghai-density.png";
import vancouver from "@/assets/experience/vancouver-density.png";
import { mulberry32 } from "@/lib/svg";
import { easeInOut, share } from "../../passage/stage";
import { DOT, LEVELS, STEP, brightness, eachDot, readTones, type Tones } from "../../panorama";

/**
 * Experience's skyline, drawn from how far down the roles the page has scrolled:
 * one city's dots falling and building up again as another's, or one whose
 * windows light up as it goes.
 */

export const MAP = { w: shanghai.width, h: shanghai.height };

/** the other city's map is a long low one: it's drawn this much taller */
const TALLER = 1.75;
/** how much of the way each dot's own journey takes: they set off from the left */
const JOURNEY = 0.46;

export type Skyline = {
  /** fits it to its canvas, once its maps are in */
  size(): boolean;
  /** `p` of the way down the roles, 0 to 1 */
  play(p: number): void;
};

export const glow = () => getComputedStyle(document.documentElement).getPropertyValue("--glow").trim() || "#ffbe5c";
const core = () => getComputedStyle(document.documentElement).getPropertyValue("--neon-core").trim() || "#fff4e2";

export function cut(canvas: HTMLCanvasElement) {
  const [w, h] = [canvas.clientWidth, canvas.clientHeight];
  const ctx = canvas.getContext("2d");
  if (!w || !h || !ctx) return null;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

export type Dot = { x: number; y: number; level: number };
function dotsOf(tones: Tones, w: number, h: number, taller = 1) {
  const dots: Dot[] = [];
  eachDot(tones, w, h, (x, y, level) => dots.push({ x, y, level }), taller);
  return dots;
}

/** dots that go from making one thing to making another: down to the ground (`h`
 *  px down) and up again, each in its own time, from the left */
export function crossing(before: Dot[], after: Dot[], w: number, seed = 31) {
  // paired off from left to right, and up each side: a tower's dots go to
  // whatever stands about where it did
  const order = (dots: Dot[]) => dots.sort((a, b) => Math.floor(a.x / 48) - Math.floor(b.x / 48) || b.y - a.y || a.x - b.x);
  order(before);
  order(after);
  const rnd = mulberry32(seed);
  const many = before.length && after.length ? Math.max(before.length, after.length) : 0;
  const pairs = Array.from({ length: many }, (_, i) => {
    // (whichever there's fewer of, some go two to a place)
    const [a, b] = [before[Math.floor((i * before.length) / many)], after[Math.floor((i * after.length) / many)]];
    return { a, b, late: ((a.x + b.x) / 2 / w) * 0.72 + rnd() * 0.28 };
  });
  pairs.sort((m, n) => m.a.level * LEVELS + m.b.level - (n.a.level * LEVELS + n.b.level));
  /** x, y before and after, and how late it sets off, one dot after another, in
   *  runs that share their brightness before and after */
  const data = new Float32Array(many * 5);
  const runs: { from: number; to: number; before: number; after: number }[] = [];
  pairs.forEach(({ a, b, late }, i) => {
    data.set([a.x, a.y, b.x, b.y, late], i * 5);
    const last = runs.at(-1);
    if (last && last.before === a.level && last.after === b.level) last.to = i + 1;
    else runs.push({ from: i, to: i + 1, before: a.level, after: b.level });
  });
  return (ctx: CanvasRenderingContext2D, p: number, h: number, seen = 1) => {
    const wide = DOT * 1.9;
    for (const { from, to, before: dim, after: lit } of runs) {
      ctx.globalAlpha = (brightness(dim) + (brightness(lit) - brightness(dim)) * p) * seen;
      for (let i = from * 5; i < to * 5; i += 5) {
        const t = share(p, data[i + 4] * (1 - JOURNEY), data[i + 4] * (1 - JOURNEY) + JOURNEY);
        const k = easeInOut(t);
        const y = data[i + 1] + (data[i + 3] - data[i + 1]) * k;
        const fall = Math.sin(k * Math.PI) ** 1.5 * 0.72;
        ctx.fillRect(data[i] + (data[i + 2] - data[i]) * k - wide / 2, y + (h - STEP - y) * fall - wide / 2, wide, wide);
      }
    }
  };
}

/** from Shanghai to Vancouver. `at`: the stretch of the roles it happens in */
export async function cityToCity(canvas: HTMLCanvasElement, at: () => readonly [number, number]): Promise<Skyline> {
  const [one, two] = await Promise.all([readTones(shanghai.src), readTones(vancouver.src)]);
  let draw: ReturnType<typeof crossing> | null = null;
  let view: ReturnType<typeof cut> = null;
  return {
    size() {
      view = cut(canvas);
      if (!view) return false;
      const { w, h } = view;
      draw = crossing(dotsOf(one, w, h), dotsOf(two, w, h, TALLER), w);
      return true;
    },
    play(whole) {
      if (!view) return;
      const { ctx, w, h } = view;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = glow();
      draw?.(ctx, share(whole, ...at()), h);
    },
  };
}

/** one city, its lights coming on as it goes: a window at a time, all over */
export async function lightsOn(canvas: HTMLCanvasElement): Promise<Skyline> {
  const tones = await readTones(shanghai.src);
  /** how wide and tall a window is, in dots */
  const [across, up] = [3, 4];
  let dots: (Dot & { on: number })[] = [];
  let view: ReturnType<typeof cut> = null;
  return {
    size() {
      view = cut(canvas);
      if (!view) return false;
      const { w, h } = view;
      const chance = new Map<string, number>();
      const rnd = mulberry32(12);
      dots = dotsOf(tones, w, h).map((dot) => {
        const key = `${Math.floor(dot.x / STEP / across)} ${Math.floor(dot.y / STEP / up)}`;
        if (!chance.has(key)) {
          // from the ground up, and a block of the city at a time
          const block = Math.floor(dot.x / 120);
          chance.set(key, 0.05 + 0.95 * (0.42 * rnd() + 0.33 * ((h - dot.y) / h) + 0.25 * ((((block * 7) % 12) + 0.5) / 12)));
        }
        return { ...dot, on: chance.get(key)! };
      });
      const most = Math.max(...dots.map(({ on }) => on));
      for (const dot of dots) dot.on /= most * 1.04;
      dots.sort((a, b) => a.level - b.level);
      return true;
    },
    play(p) {
      if (!view) return;
      const { ctx, w, h } = view;
      ctx.clearRect(0, 0, w, h);
      const [lit, hot] = [glow(), core()];
      const wide = DOT * 1.9;
      const fresh: Dot[] = [];
      ctx.fillStyle = lit;
      let level = -1;
      let dim = false;
      for (const dot of dots) {
        const off = dot.on > p;
        if (dot.level !== level || off !== dim) {
          [level, dim] = [dot.level, off];
          ctx.globalAlpha = off ? 0.1 + 0.06 * (level / LEVELS) : brightness(level);
        }
        if (!off && p - dot.on < 0.035 && p < 0.99) fresh.push(dot);
        else ctx.fillRect(dot.x - wide / 2, dot.y - wide / 2, wide, wide);
      }
      // just come on: brighter, to begin with
      ctx.fillStyle = hot;
      ctx.globalAlpha = 1;
      for (const { x, y } of fresh) ctx.fillRect(x - wide / 2, y - wide / 2, wide, wide);
    },
  };
}

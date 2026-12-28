import { mulberry32, smooth } from "@/lib/svg";

/**
 * A pen, for what's meant to look drawn by hand: its lines aren't quite
 * straight, go a little past their corners, and what's shaded in is scribbled.
 * A drawing's a function that's handed one, so the same drawing with another
 * seed is the same thing drawn again (`Ink.tsx` goes round a few of them to make
 * it wobble). In whatever units the drawing's in. No React in here, so Node can
 * draw it out.
 */

export type Pt = readonly [x: number, y: number];
/** one go of the pen without lifting it */
export type Stroke = {
  d: string;
  /** roughly how long it is, so it can be drawn at the speed of a hand */
  length: number;
  /** what it's drawn in, a CSS colour, and how thick */
  ink: string;
  width: number;
};
export type Drawing = (pen: Pen) => void;

export type Nib = { ink: string; width: number };
type How = Partial<Nib> & {
  /** how far off true it goes (1's about right for something hand-sized) */
  shake?: number;
};

const dist = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** points every `step` along the lines from one to the next */
function along(points: readonly Pt[], step: number): Pt[] {
  const out: Pt[] = [points[0]];
  let spare = 0;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    const long = dist(a, b);
    let at = step - spare;
    for (; at < long; at += step) out.push([a[0] + ((b[0] - a[0]) * at) / long, a[1] + ((b[1] - a[1]) * at) / long]);
    spare = long - (at - step);
  }
  const end = points[points.length - 1];
  if (out.length > 1 && dist(out[out.length - 1], end) < step * 0.5) out.pop();
  out.push(end);
  return out;
}

/** a curve through `points`, as many close together */
function through(points: readonly Pt[], round = false): Pt[] {
  if (points.length < 3) return [...points];
  const many = points.length;
  const get = (i: number) => (round ? points[(i + many) % many] : points[Math.min(many - 1, Math.max(0, i))]);
  const out: Pt[] = [];
  const pieces = round ? many : many - 1;
  for (let i = 0; i < pieces; i++) {
    const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)];
    for (let k = 0; k < 8; k++) {
      const t = k / 8;
      const mid = (j: 0 | 1) =>
        0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
      out.push([mid(0), mid(1)]);
    }
  }
  out.push(get(pieces));
  return out;
}

export class Pen {
  readonly strokes: Stroke[] = [];
  private readonly rnd: () => number;

  constructor(
    seed: number,
    /** what it draws with, unless told */
    private nib: Nib,
    /** the smallest a wobble gets, in the drawing's units: about 2.5 times
     *  its thickest line reads as a hand rather than a tremor */
    private readonly step = 6,
  ) {
    this.rnd = mulberry32(seed);
  }

  /** from one `most` below to one above */
  off(most: number) {
    return (this.rnd() * 2 - 1) * most;
  }

  with(nib: Partial<Nib>) {
    this.nib = { ...this.nib, ...nib };
    return this;
  }

  private draw(points: readonly Pt[], { ink = this.nib.ink, width = this.nib.width, shake = 1 }: How) {
    const spots = along(points, this.step);
    const most = 0.42 * shake;
    const shaken = spots.map(([x, y]): [number, number] => [x + this.off(most), y + this.off(most)]);
    const [x, y] = shaken[0];
    const length = spots.reduce((sum, at, i) => sum + (i ? dist(spots[i - 1], at) : 0), 0);
    this.strokes.push({ d: `M${x.toFixed(1)},${y.toFixed(1)}${smooth(shaken).trimEnd()}`, length, ink, width });
    return this;
  }

  /** a straight line, near enough: it bows a little, and goes `past` its ends */
  line(from: Pt, to: Pt, { past = 0.8, ...how }: How & { past?: number } = {}) {
    const long = dist(from, to) || 1;
    const [ux, uy] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
    const bow = this.off(Math.min(1.4, long * 0.012)) * (how.shake ?? 1);
    const [a, b] = [past * this.rnd(), past * this.rnd()];
    return this.draw(
      through([
        [from[0] - ux * a, from[1] - uy * a],
        [(from[0] + to[0]) / 2 - uy * bow, (from[1] + to[1]) / 2 + ux * bow],
        [to[0] + ux * b, to[1] + uy * b],
      ]),
      how,
    );
  }

  /** a curve through some points */
  curve(points: readonly Pt[], how: How = {}) {
    return this.draw(through(points), how);
  }

  /** right round some points, and on past where it began */
  round(points: readonly Pt[], { over = 4, ...how }: How & { over?: number } = {}) {
    const all = through(points, true);
    return this.draw([...all, ...all.slice(1, 1 + over)], how);
  }

  /** round an oval, `turns` times: it doesn't quite meet itself */
  oval(cx: number, cy: number, rx: number, ry: number, { turns = 1.08, from = -2, ...how }: How & { turns?: number; from?: number } = {}) {
    const many = Math.ceil(28 * turns);
    const drift = (this.rnd() * 0.5 + 0.5) * 0.022;
    const [skew, lean] = [this.off(0.015), this.off(0.6)];
    const points = Array.from({ length: many + 1 }, (_, i): Pt => {
      const t = (i / many) * turns;
      const a = from + t * Math.PI * 2;
      const r = 1 + drift * (t - turns / 2) + skew * Math.cos(2 * a + lean);
      return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r];
    });
    return this.draw(points, how);
  }

  /** four sides, one after another, each a little past its corner */
  box(x: number, y: number, w: number, h: number, how: How & { past?: number } = {}) {
    const o = () => this.off(0.5 * (how.shake ?? 1));
    const corners: Pt[] = [
      [x + o(), y + o()],
      [x + w + o(), y + o()],
      [x + w + o(), y + h + o()],
      [x + o(), y + h + o()],
    ];
    corners.forEach((at, i) => this.line(at, corners[(i + 1) % 4], how));
    return this;
  }

  /** shades in whatever `inside` says is, between `x`, `y` and `w`, `h` past
   *  it: back and forth, `gap` apart, without lifting off. `slope`'s how far up
   *  it goes for every one across */
  scribble(
    { x, y, w, h, inside = () => true }: { x: number; y: number; w: number; h: number; inside?: (x: number, y: number) => boolean },
    { gap = 3, slope = 1, ...how }: How & { gap?: number; slope?: number } = {},
  ) {
    const lean = Math.hypot(1, slope);
    const [ux, uy] = [1 / lean, -slope / lean];
    // across the lines, from one corner to the far one
    const [vx, vy] = [slope / lean, 1 / lean];
    const [cx, cy] = [x + w / 2, y + h / 2];
    const reach = (Math.abs(w * vx) + Math.abs(h * vy)) / 2;
    const half = (Math.abs(w * ux) + Math.abs(h * uy)) / 2;
    const points: Pt[] = [];
    let back = false;
    for (let k = -reach + gap / 2; k < reach; k += gap) {
      let [first, last] = [Infinity, -Infinity];
      for (let t = -half; t <= half; t += 0.5) {
        const [px, py] = [cx + vx * k + ux * t, cy + vy * k + uy * t];
        if (px < x || py < y || px > x + w || py > y + h || !inside(px, py)) continue;
        first = Math.min(first, t);
        last = Math.max(last, t);
      }
      if (last <= first) continue;
      const at = (t: number): Pt => [cx + vx * k + ux * t, cy + vy * k + uy * t];
      const ends = [at(first + this.off(gap * 0.3)), at(last + this.off(gap * 0.3))];
      points.push(...(back ? ends.reverse() : ends));
      back = !back;
    }
    return points.length > 1 ? this.zigzag(points, how) : this;
  }

  /** from corner to corner, the corners a little rounded */
  zigzag(points: readonly Pt[], { ink = this.nib.ink, width = this.nib.width, shake = 1 }: How = {}) {
    const [first, ...rest] = points.map(([x, y]): Pt => [x + this.off(0.3 * shake), y + this.off(0.3 * shake)]);
    let d = `M${first[0].toFixed(1)},${first[1].toFixed(1)}`;
    let length = 0;
    rest.forEach((to, i) => {
      const from = i ? rest[i - 1] : first;
      const long = dist(from, to);
      length += long;
      // (each goes a little bent, as a wrist does)
      const bow = this.off(Math.min(1.2, long * 0.04)) * shake;
      const [mx, my] = [(from[0] + to[0]) / 2 - ((to[1] - from[1]) / (long || 1)) * bow, (from[1] + to[1]) / 2 + ((to[0] - from[0]) / (long || 1)) * bow];
      d += `Q${mx.toFixed(1)},${my.toFixed(1)} ${to[0].toFixed(1)},${to[1].toFixed(1)}`;
    });
    this.strokes.push({ d, length, ink, width });
    return this;
  }
}

/** a drawing, drawn once */
export function drawn(drawing: Drawing, seed: number, nib: Nib, step?: number): Stroke[] {
  const pen = new Pen(seed, nib, step);
  drawing(pen);
  return pen.strokes;
}

/** its strokes run together, one path to each ink and width */
export function merged(strokes: readonly Stroke[]): Omit<Stroke, "length">[] {
  const all = new Map<string, Omit<Stroke, "length">>();
  for (const { d, ink, width } of strokes) {
    const key = `${ink} ${width}`;
    const known = all.get(key);
    if (known) known.d += d;
    else all.set(key, { d, ink, width });
  }
  return [...all.values()];
}

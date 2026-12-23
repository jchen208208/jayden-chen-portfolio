/**
 * A print on the desk's 3D printer (`PrinterJob`), as a pure function of
 * time — the head's path, which cells of the vase are down, how hot each
 * still is — from the printer's live parts (`PRINTER`, in art pixels).
 * Imports only types, so Node can load it (to render frames offline).
 *
 * The bed is cleared, the gantry drops until the nozzle sits just over it,
 * and the vase goes down a layer — a row of pixels — at a time, from its
 * foot up: the head sweeps each row back and forth like a real print (left
 * to right, then right to left), a cell laid as the nozzle passes over it,
 * and steps up a pixel between rows, the rail riding up the posts with it.
 * Fresh plastic is in the light and cools through its shades to grey; the
 * print's top, while it's the top, catches the light as any top edge does.
 * Done, the head glides home.
 */
import type { PRINTER } from "./deskArt";

export type Printer = typeof PRINTER;
type Cell = readonly [x: number, y: number, letter: string];
/** as much of a printer as a print needs: where its nozzle is at home, and
 *  what it's to make (the souvenirs' printer makes visitors' drawings) */
export type Job = { readonly tip: readonly [number, number]; readonly vase: readonly Cell[] };

/** gantry down from home to the first cell */
const LOWER_MS = 700;
/** the nozzle's time over each cell along a row */
const CELL_MS = 30;
/** from one row's last cell up to the next row's first */
const STEP_MS = 110;
/** home again once the last cell's down */
const PARK_MS = 600;
/** reduced motion: the head stays home and each row appears whole */
const ROW_MS = 140;
/** a fresh cell's cooling, from the light to grey — through these shades */
const HOT_MS = 200;
const COOLING = ["x", "y", "z"] as const;

/** a point on the head's path: where it is (its offset from home, in art
 *  pixels) at time `t`, and whether it eases in from the point before */
type Key = { t: number; dx: number; dy: number; ease?: boolean };
export type Plan = {
  keys: Key[];
  /** the vase's cells in the order they're laid, each with its time */
  laid: { x: number; y: number; letter: string; at: number }[];
  total: number;
};

export function planPrint(p: Job, reduced = false): Plan {
  const [tipX, tipY] = p.tip;
  const rows = new Map<number, Cell[]>();
  for (const c of p.vase) rows.set(c[1], [...(rows.get(c[1]) ?? []), c]);
  // foot first
  const ys = [...rows.keys()].sort((a, b) => b - a);
  const keys: Key[] = [{ t: 0, dx: 0, dy: 0 }];
  const laid: Plan["laid"] = [];
  let t = 0;
  ys.forEach((y, k) => {
    const row = [...rows.get(y)!].sort((a, b) => a[0] - b[0]);
    if (reduced) {
      for (const [x, , letter] of row) laid.push({ x, y, letter, at: k * ROW_MS });
      return;
    }
    // back and forth: every other row right to left
    if (k % 2) row.reverse();
    const dy = y - 1 - tipY;
    t += k === 0 ? LOWER_MS : STEP_MS;
    keys.push({ t, dx: row[0][0] - tipX, dy, ease: k === 0 });
    row.forEach(([x, , letter], i) => laid.push({ x, y, letter, at: t + i * CELL_MS }));
    t += (row.length - 1) * CELL_MS;
    keys.push({ t, dx: row[row.length - 1][0] - tipX, dy });
  });
  if (reduced) return { keys, laid, total: (ys.length - 1) * ROW_MS + HOT_MS };
  t += PARK_MS;
  keys.push({ t, dx: 0, dy: 0, ease: true });
  return { keys, laid, total: t };
}

const easeInOutSine = (u: number) => -(Math.cos(Math.PI * u) - 1) / 2;

export type PrintFrame = {
  /** the head's offset from home, art pixels — the rail takes its `dy` */
  dx: number;
  dy: number;
  /** the vase so far */
  cells: Cell[];
  /** the share of the vase that's down, 0–1 */
  progress: number;
  /** the nozzle's hot: from the drop to the last cell */
  hot: boolean;
};

export function frameAt(plan: Plan, p: Job, t: number): PrintFrame {
  // where the head is
  const { keys } = plan;
  let dx = 0;
  let dy = 0;
  const next = keys.findIndex((k) => k.t > t);
  if (next < 0) {
    ({ dx, dy } = keys[keys.length - 1]);
  } else if (next > 0) {
    const a = keys[next - 1];
    const b = keys[next];
    const u = (t - a.t) / (b.t - a.t);
    const e = b.ease ? easeInOutSine(u) : u;
    dx = a.dx + (b.dx - a.dx) * e;
    dy = a.dy + (b.dy - a.dy) * e;
  }

  // what's down, and how hot
  const down = plan.laid.filter((c) => c.at <= t);
  const isDown = new Set(down.map((c) => `${c.x},${c.y}`));
  const inVase = new Set(p.vase.map(([x, y]) => `${x},${y}`));
  const cells = down.map(({ x, y, letter, at }): Cell => {
    const age = t - at;
    if (age < HOT_MS) return [x, y, COOLING[Math.floor((age / HOT_MS) * COOLING.length)]];
    // the top of the print so far faces the light
    const covered = !inVase.has(`${x},${y - 1}`) || isDown.has(`${x},${y - 1}`);
    return [x, y, covered ? letter : "a"];
  });
  const last = plan.laid[plan.laid.length - 1];
  return { dx, dy, cells, progress: down.length / plan.laid.length, hot: t < last.at + HOT_MS };
}

/** the filament's last bend down into the head, with the head `dx`, `dy`
 *  from home: its end goes with the head, the bend above it most of the
 *  way, so it hangs like a tube — as pixel cells, one pixel wide, without
 *  stair-step corners */
export function bendCells(p: Printer, dx: number, dy: number): (readonly [number, number])[] {
  const [p0, p1, p2, p3] = p.bend;
  const c1 = [p1[0] + dx * 0.25, p1[1] + dy * 0.3];
  const c2 = [p2[0] + dx * 0.7, p2[1] + dy * 0.8];
  const end = [p3[0] + dx, p3[1] + dy];
  const at = (s: number, i: 0 | 1) => {
    const r = 1 - s;
    return r * r * r * p0[i] + 3 * r * r * s * c1[i] + 3 * r * s * s * c2[i] + s * s * s * end[i];
  };
  const path: [number, number][] = [];
  const N = 48;
  for (let i = 0; i <= N; i++) {
    const s = i / N;
    const c: [number, number] = [Math.floor(at(s, 0)), Math.floor(at(s, 1))];
    let prev = path[path.length - 1];
    if (prev && prev[0] === c[0] && prev[1] === c[1]) continue;
    // fill any gap a step at a time
    while (prev && Math.max(Math.abs(c[0] - prev[0]), Math.abs(c[1] - prev[1])) > 1) {
      prev = [prev[0] + Math.sign(c[0] - prev[0]), prev[1] + Math.sign(c[1] - prev[1])];
      path.push(prev);
    }
    path.push(c);
  }
  // cut the corner pixel out of every L, so diagonals run clean
  const out: [number, number][] = [];
  for (let i = 0; i < path.length; i++) {
    const a = out[out.length - 1];
    const b = path[i + 1];
    if (a && b && Math.abs(a[0] - b[0]) === 1 && Math.abs(a[1] - b[1]) === 1) continue;
    out.push(path[i]);
  }
  return out;
}

/** cells as one SVG path per letter, in art pixels */
export function cellPaths(cells: readonly Cell[]): [letter: string, d: string][] {
  const by = new Map<string, string>();
  for (const [x, y, ch] of cells) by.set(ch, `${by.get(ch) ?? ""}M${x} ${y}h1v1h-1z`);
  return [...by];
}

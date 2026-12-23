/**
 * The footer as what's under the desk's floor: the room's wiring. A cable
 * tray hangs from the underside of the floor, the whole width of the page,
 * and everything's fed through it, neatly.
 *
 * On the left is the power: a wall outlet, and a power strip plugged into
 * it, whose plugs feed the links nearest it. On the right is the network: a
 * small switch on a shelf, its ports feeding the rest, and a spare coil on a
 * hook. Each link's cable goes from its plug up into the tray, along, and
 * down the gap beside its column to a jack at its word. The switch needs
 * power too: that runs from the outlet along the floor, by way of an adapter
 * brick, so every cable here goes from something to something.
 *
 * It keeps still but for small things: the ports' lights blink, the coil and
 * the strip's cord sway a little, and now and then a pulse of light runs
 * along one cable to its jack. A link that's hovered or focused lights its
 * whole cable, from its plug to its word. The pointer brushing a hanging
 * cable sets it swinging.
 */

import { bayer, DARKER, Grid, P, type Rnd } from "../../pond/paint";
import { WARM, type Box, type Pointer, type Scene, type Stage } from "../stage";

type Pt = readonly [number, number];
/** a cable's shades: its edge toward the light, its middle, its far edge */
type Jacket = readonly [number, number, number];

const PALE: Jacket = [P.a, P.b, P.d];
const GREY: Jacket = [P.b, P.c, P.e];
const CORD: Jacket = [P.m, P.c, P.e];
/** the ones just passing through the tray, further back */
const BACK: Jacket = [P.c, P.e, P.k];

/** the same edges with light in the cable, from barely any to a pulse's
 *  head (0 leaves the jacket as it is) */
const LIT: readonly Jacket[] = [
  [P.y, P.z, P.c],
  [P.x, P.y, P.z],
  [P.w, P.x, P.y],
  [P.v, P.w, P.x],
];

/** the floor's thickness, and the clear rows between it and the tray */
const SLAB = 3;
const HANG = 3;
/** how wide a cable's bends are, at most: it's stiff, so none are sharp */
const BEND = 6;
/** a jack at a word: how long it is, and how clear of the word it stays (the
 *  page dims whatever's closer) */
const JACK = 6;
const CLEAR = 3;

/** a hovered cable: how many ticks its light takes to reach the word, how
 *  much it loses a tick after, and how fast the ripple in it runs (steps a
 *  tick) */
const REACH = 13;
const FADE = 0.026;
const RIPPLE = 2;
/** pulses: the wait between them (ticks), their speed (steps a tick) and the
 *  length of their tail */
const WAIT = [110, 240] as const;
const PULSE = 1.7;
const TAIL = 13;

/** anything hanging: how hard it's pulled back, what it keeps of its swing a
 *  tick, and the furthest it goes (columns) */
type Hang = {
  x: number;
  v: number;
  /** its own small, endless sway (columns) and where it is in it */
  idle: number;
  phase: number;
  /** how far across it is now, with that */
  at: number;
  most: number;
  /** where the pointer can brush it */
  box: Box;
};
const PULL = 0.02;
const KEEP = 0.955;

/** a run of cable, as the pixels it covers, in order along it */
type Strand = {
  x: Int16Array;
  y: Int16Array;
  /** how far along each is, and which edge it's on (as in `Jacket`) */
  s: Int16Array;
  edge: Uint8Array;
  /** which `Hang` moves it, and how much of its swing it takes (0–1) */
  hang: Int8Array;
  give: Float32Array;
  length: number;
};

type Feed = {
  ids: string[];
  strand: Strand;
  /** its pixels' shades with no light in it (in shade itself in the tray) */
  rest: Uint8Array;
  /** the jack's top-left, and which way it points */
  jack: Pt;
  down: boolean;
  /** the light on its plug or port */
  lamp: Pt;
  net: boolean;
  /** how far its light has got, and how bright it is (0–1) */
  front: number;
  glow: number;
};

type Lamp = { at: Pt; on: boolean; left: number };
/** a strap round a run of hanging cables, moving with them */
type Strap = { x: number; y: number; w: number; hang: number; give: number };
/** where a cable comes down, where it ends, and whose it is */
type Drop = { ids: string[]; x: number; row: number; jack: Pt; down: boolean };

const PLUG = [".aaaaa.", "amcccdb", "amcccdb", ".bbbbb."];
const ROCKER = ["kkkkkkk", "kyxxxyk", "kxwwxxk", "kyxxxyk", "kkkkkkk"];
const RJ = ["aab", "mcb", "mcb"];

export class Wiring implements Scene {
  readonly cells: Uint8Array;
  private readonly g: Grid;
  /** what's behind the cables, and what's in front of them (0 where
   *  there's nothing) */
  private readonly back: Uint8Array;
  private readonly front: Uint8Array;
  private readonly hangs: Hang[] = [];
  private readonly feeds: Feed[] = [];
  private readonly straps: Strap[] = [];
  /** which hangs are cables coming down to the words */
  private readonly falls: number[] = [];
  private readonly lamps: Lamp[] = [];
  private cord: { strand: Strand; rest: Uint8Array } | null = null;
  private coil: { x: number; y: number; hang: number; high: number; px: [number, number, number][] } | null = null;
  private pulse: { feed: Feed; at: number } | null = null;
  private wait = WARM + 40;
  private lit: string | null = null;
  private t = 0;

  /** the tray's rows: its top rail, the first inside it, how many there are
   *  for cables, and the first row clear under it */
  private readonly tray: { rail: number; inside: number; deep: number; under: number };
  /** the row the floor things stand on is on, and the row clear between the
   *  words and the bottom bar that a cable can run along */
  private readonly ground: number;
  private readonly strip: number;

  constructor(
    readonly stage: Stage,
    readonly rnd: Rnd,
  ) {
    const { cols, rows, textTop, textBottom, barTop } = stage;
    this.cells = new Uint8Array(cols * rows);
    this.g = new Grid(cols, rows, this.cells);
    this.back = new Uint8Array(cols * rows);
    this.front = new Uint8Array(cols * rows);
    // four cables lie one above another in the tray, a little squashed
    // together where the words start higher up
    const deep = textTop >= 23 ? 8 : 6;
    const rail = SLAB + HANG;
    this.tray = { rail, inside: rail + 1, deep, under: rail + deep + 3 };
    this.ground = rows - 2;
    this.strip = Math.round((textBottom + barTop) / 2) - 1;

    const behind = new Grid(cols, rows, this.back);
    const before = new Grid(cols, rows, this.front);
    const drops = this.findDrops();
    const half = this.split(drops);
    this.layTray(behind, before, drops, half);
    const power = this.layPower(behind, before, drops.slice(0, half));
    const net = this.layNetwork(behind, before, drops.slice(half, half + 4));
    this.layFloor(behind, before, power, net);
    // each lot of cables coming down is strapped together just under the tray
    for (const hang of this.falls) {
      const { x0, x1, y0, y1 } = this.hangs[hang].box;
      if (y1 - y0 > 8) this.straps.push({ x: x0 - 1, y: y0 + 3, w: x1 - x0 + 2, hang, give: 0.35 });
    }
  }

  /* ── laying it out ─────────────────────────────────────────────────── */

  /**
   * Where the links' cables come down, from left to right. Links in a column
   * share the gap to its left: the top one's cable is nearest the words, the
   * next one's outside it, and so on, so none crosses another. A link with
   * no gap beside it (one of several along a line) shares the cable at the
   * start of its line; and a column with none at all gets one cable, down as
   * far as its top edge.
   */
  private findDrops(): Drop[] {
    const { words, links } = this.stage;
    const { under } = this.tray;
    const columns: Stage["links"][] = [];
    for (const link of [...links].sort((a, b) => a.box.x0 - b.box.x0 || a.box.y0 - b.box.y0)) {
      const col = columns.find((c) => Math.abs(c[0].box.x0 - link.box.x0) <= 3);
      if (col) col.push(link);
      else columns.push([link]);
    }
    const boxes = [...words, ...links.map((l) => l.box)];
    const drops: Drop[] = [];
    for (const col of columns) {
      const x0 = Math.min(...col.map((l) => l.box.x0));
      const foot = Math.max(...col.map((l) => l.box.y1));
      // what's free to the column's left, all the way down to its last link
      let edge = 2;
      for (const b of boxes) if (b.x0 < x0 - 1 && b.y1 > under && b.y0 < foot) edge = Math.max(edge, b.x1);
      const room = x0 - edge - CLEAR - JACK;
      const pitch = room >= col.length * 3 + 1 ? 3 : room >= col.length * 2 + 1 ? 2 : 0;
      if (pitch) {
        col.forEach((link, i) => {
          const row = Math.round((link.box.y0 + link.box.y1) / 2) - 1;
          const jack = x0 - CLEAR - JACK + 1;
          drops.push({ ids: [link.id], x: jack - 2 - i * pitch, row, jack: [jack, row - 1], down: false });
        });
        continue;
      }
      const alone: string[] = [];
      for (const { id, box } of col) {
        const line = drops.filter((d) => !d.down && d.x < box.x0 && d.row >= box.y0 - 1 && d.row < box.y1).pop();
        if (line) line.ids.push(id);
        else alone.push(id);
      }
      const x = x0 + 3;
      const row = Math.min(...boxes.filter((b) => b.x0 < x + 4 && b.x1 > x - 2 && b.y1 > under).map((b) => b.y0)) - JACK - 1;
      if (alone.length && row >= under) drops.push({ ids: alone, x, row, jack: [x - 1, row], down: true });
    }
    return drops.sort((a, b) => a.x - b.x);
  }

  /** how many of `drops` are fed from the left: about half, but a column's
   *  aren't split between the two sides if that can be helped */
  private split(drops: Drop[]) {
    const half = Math.min(4, Math.ceil(drops.length / 2));
    let best = half;
    let off = Infinity;
    for (let i = Math.max(1, drops.length - 4); i < Math.min(5, drops.length); i++) {
      if (drops[i].x - drops[i - 1].x > 6 && Math.abs(i - drops.length / 2) < off) {
        best = i;
        off = Math.abs(i - drops.length / 2);
      }
    }
    return best;
  }

  /** the rows a cable takes in the tray, `i` down from the top of `n` */
  private lane(i: number, n: number) {
    const { inside, deep } = this.tray;
    return inside + (n > 1 ? Math.round((i * (deep - 2)) / (n - 1)) : 2);
  }

  /** a run along the tray from `a` to `b`, straying a row (`by`) off its line
   *  and back here and there, as cables laid in one do */
  private slack(a: Pt, b: Pt, by: number): Pt[] {
    const out: Pt[] = [a];
    const dir = Math.sign(b[0] - a[0]);
    let off = 0;
    for (let x = a[0] + dir * (12 + this.rnd() * 40); (b[0] - x) * dir > 12; x += dir * (34 + this.rnd() * 40)) {
      const at = Math.round(x);
      out.push([at, a[1] + off]);
      off = off ? 0 : by;
      out.push([at + dir * 3, a[1] + off]);
    }
    out.push([b[0], a[1] + off], b);
    return out;
  }

  /** the floor, seen edge on, the tray hung under it, and what's in the tray
   *  already: cables down through the floor from the desk, off along it */
  private layTray(behind: Grid, before: Grid, drops: Drop[], half: number) {
    const { cols } = this.stage;
    const { rail, inside, deep, under } = this.tray;
    for (let x = 0; x < cols; x++) {
      behind.put(x, 0, P.b);
      behind.put(x, 1, P.e);
      behind.put(x, 2, P.k);
    }
    // the ones from the desk: each through a grommet, then off to one side,
    // with the slack a real run has. Between the two lots of link cables, so
    // they're seen
    const mid = drops[half] && drops[half].x - drops[half - 1].x > 30 ? (drops[half - 1].x + drops[half].x) / 2 : cols / 2;
    const ups = [Math.round(mid) - 9, Math.round(mid) + 7];
    const lanes = [0, 1, 2, 3].map((i) => this.lane(i, 4));
    this.bake(behind, strand(corners(this.slack([-4, lanes[3]], [cols + 4, lanes[3]], -1))), BACK);
    this.bake(behind, strand(corners(this.slack([-4, lanes[2]], [cols + 4, lanes[2]], -1))), BACK);
    this.bake(behind, strand(corners([[ups[0], 2], ...this.slack([ups[0], lanes[1]], [-4, lanes[1]], 1)])), GREY);
    this.bake(behind, strand(corners([[ups[1], 2], ...this.slack([ups[1], lanes[0]], [cols + 4, lanes[0]], 1)])), GREY);
    for (const x of ups) {
      for (let i = -1; i < 3; i++) before.put(x + i, SLAB, i < 1 ? P.a : P.b);
      for (let i = -2; i < 4; i++) before.put(x + i, SLAB - 1, P.m);
    }

    // the tray itself, in front of them: two rails and the uprights between
    for (let x = 0; x < cols; x++) {
      before.put(x, rail, P.a);
      before.put(x, inside + deep, P.b);
      before.put(x, inside + deep + 1, P.e);
    }
    for (let x = 7; x < cols; x += 14) {
      for (let y = inside; y < inside + deep; y++) {
        before.put(x, y, P.b);
        before.put(x + 1, y, P.k);
      }
    }
    // what it hangs by: a rod down from the floor and a bar under the tray
    const n = Math.max(3, Math.round(cols / 80));
    for (let i = 0; i < n; i++) {
      const x = Math.round((cols * (i + 0.5)) / n / 14) * 14;
      for (let y = SLAB - 1; y < under; y++) {
        before.put(x, y, P.a);
        before.put(x + 1, y, P.c);
      }
      for (let j = -2; j < 4; j++) {
        before.put(x + j, under - 1, P.m);
        before.put(x + j, under, P.c);
      }
    }
  }

  /** the left: the outlet, and the strip it feeds, with a plug for each of
   *  `drops`; gives back where the outlet's other plug is */
  private layPower(behind: Grid, before: Grid, drops: Drop[]): Pt {
    const { textL, barTop } = this.stage;
    const { under } = this.tray;
    const wide = 11;
    // one under the other where there's no room for them side by side
    const stacked = textL < 36;
    const roomy = textL >= 60;
    const x = stacked ? 2 : roomy ? Math.round(textL - Math.min(textL * 0.54, 62)) : 16;
    const top = under + 3;
    // the outlet: low enough that its lower plug's cord runs straight along
    // under the words, or up beside the strip where there's room
    const ox = roomy ? Math.round(x - Math.min(x * 0.7, 45)) : 2;
    const oy = roomy ? this.strip - 24 : this.strip - 9;
    const space = (stacked ? oy - 3 : barTop - 12) - top;
    const pitch = Math.max(5, Math.min(7, Math.floor((space - 10) / 4)));
    const high = 10 + pitch * 4;
    body(behind, x, top, wide, high, P.e);
    behind.stamp(ROCKER, x + 2, top + 2);
    const sockets = [0, 1, 2, 3].map((i) => top + 9 + i * pitch);

    // the cords: out of each plug's side, up in a row, into the tray
    const n = drops.length;
    const first = x + wide + (stacked ? 1 : 2);
    const gap = Math.max(1, Math.min(3, Math.floor((textL - 6 - first) / 3)));
    const hang = this.hang({ x0: first, x1: first + gap * 3 + 2, y0: under, y1: sockets[0] }, 1.6);
    [...drops].reverse().forEach((d, i) => {
      const y = sockets[i];
      before.stamp(PLUG, x + 2, y);
      const up = first + i * gap;
      const lane = this.lane(i, n);
      const along = this.slack([up, lane], [d.x, lane], i < n - 1 ? 1 : -1);
      this.feed(d, [[x + 9, y + 1], [up, y + 1], ...along], [x + 5, y + 1], i, false, hang);
    });
    for (let i = n; i < 4; i++) behind.stamp([".kkkkk.", "kkbkbkk", ".kkkkk."], x + 2, sockets[i]);
    if (n > 1) this.straps.push({ x: first - 1, y: top + 2, w: gap * (n - 1) + 4, hang, give: 0.6 });

    // the outlet, a plug in each half
    body(behind, ox, oy, 11, 14, P.c);
    behind.put(ox + 5, oy + 6, P.a);
    before.stamp(PLUG, ox + 2, oy + 2);
    before.stamp(PLUG, ox + 2, oy + 8);
    if (stacked) this.bake(behind, strand(corners([[x + 5, top + high - 1], [x + 5, oy + 3]]), 3), CORD);
    else {
      // the strip's own cord, with some slack in it
      const a: Pt = [ox + 9, oy + 4];
      const b: Pt = [x + 5, top + high];
      const low = roomy ? this.strip - 3 : a[1] + 1;
      const h = this.hang({ x0: a[0], x1: b[0], y0: b[1], y1: low }, 2.4, 0.9);
      const deep = low + (low - Math.max(a[1], b[1])) / 2;
      const cord = strand(curve(a, [a[0] + 5, deep], [b[0], deep + 2], b), 3, (_, y) => [h, Math.max(0, Math.min(1, (y - b[1]) / (low - b[1])))]);
      this.cord = { strand: cord, rest: cord.edge.map((e) => CORD[e]) };
    }
    return roomy ? [ox + 5, oy + 12] : [ox + 9, oy + 9];
  }

  /** the right: the switch on its shelf, a port for each of `drops`, and the
   *  spare coil; gives back where the switch takes its power */
  private layNetwork(behind: Grid, before: Grid, drops: Drop[]): Pt {
    const { cols, textR, barTop } = this.stage;
    const { under } = this.tray;
    const room = cols - textR;
    const ports = room < 36 ? 4 : room < 60 ? 6 : 8;
    const w = ports * 4 + 3;
    const x = room < 36 ? cols - w - 2 : room < 60 ? textR + 9 : textR + 16;
    // the coil hangs under the shelf, or beside it where there's room for a
    // bigger one; the shelf's high enough for it to clear the theme bar
    const big = room >= 90;
    const r = big ? 10 : room < 36 ? 5 : 7;
    const y = big ? under + 15 : Math.min(under + 15, barTop - 23 - r * 2);
    body(behind, x, y, w, 12, P.e);
    for (let i = 0; i < ports; i++) {
      const px = x + 2 + i * 4;
      for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) behind.put(px + k, y + 2 + j, P.k);
      behind.put(px + 1, y + 7, P.c);
    }
    for (let i = 0; i < Math.floor(w / 2) - 3; i++) behind.put(x + 2 + i, y + 9, P.c);
    this.lamps.push({ at: [x + w - 3, y + 9], on: true, left: Infinity });
    // its shelf
    for (let i = -2; i < w + 2; i++) {
      if (x + i >= cols) break;
      behind.put(x + i, y + 12, P.a);
      behind.put(x + i, y + 13, P.b);
    }

    const n = drops.length;
    const hang = this.hang({ x0: x + 2, x1: x + 2 + n * 4, y0: under, y1: y }, 1.6);
    [...drops].reverse().forEach((d, i) => {
      const px = x + 2 + i * 4;
      before.stamp(RJ, px, y + 2);
      const lane = this.lane(n - 1 - i, n);
      const along = this.slack([px, lane], [d.x, lane], i ? 1 : -1);
      this.feed(d, [[px, y + 2], ...along], [px + 1, y + 7], i, true, hang);
      this.lamps.push({ at: [px + 1, y + 7], on: this.rnd() < 0.7, left: 5 + this.rnd() * 40 });
    });

    if (n > 1) this.straps.push({ x: x + 1, y: under + 7, w: n * 4, hang, give: 0.9 });

    const cx = big ? textR + Math.round(Math.min(room * 0.74, 90)) : x + Math.round(w * 0.64);
    const cy = big ? under + 9 : y + 16;
    this.layCoil(before, cx, cy, r);
    return [x + 3, y + 14];
  }

  /** a spare length, wound into a coil about `r` across and hung at (x, y),
   *  its end left hanging where there's room for it */
  private layCoil(before: Grid, x: number, y: number, r: number) {
    const ry = r + 2;
    const px: [number, number, number][] = [];
    const loose = y + ry * 2 + 8 < this.stage.barTop;
    const tail = strand(steps([[-r + 2, ry + 3], [-r + 1, ry * 2 - 2], [-r + 2, ry * 2 + 2]]));
    if (loose) for (let k = 0; k < tail.x.length; k++) px.push([tail.x[k], tail.y[k], GREY[tail.edge[k]]]);
    if (loose) RJ.forEach((row, j) => [...row].forEach((l, i) => px.push([-r + 2 + i, ry * 2 + 3 + j, P[l as keyof typeof P]])));
    // its turns, one inside another, lit from the upper left: the outer
    // edge on that side, the inner on the other
    const deep = r > 8 ? 6 : r > 6 ? 4 : 3;
    for (let j = 0; j <= ry * 2; j++) {
      for (let i = -r; i <= r; i++) {
        const v = j - ry;
        const e = Math.hypot(i / (r + 0.4), v / (ry + 0.4)) * r;
        const d = Math.floor(r + 0.4 - e);
        if (d < 0 || d >= deep) continue;
        const lit = i * 0.6 + v < 0;
        const strap = r > 8 && v > 0 && Math.abs(v - Math.abs(i) * 0.6) < 1.7;
        const turn = d === 0 ? (lit ? P.a : P.b) : d === deep - 1 ? (lit ? P.c : P.m) : d % 2 ? P.k : lit ? P.m : P.d;
        px.push([i, j, strap ? (d === 0 ? P.m : P.k) : turn]);
      }
    }
    const hang = this.hang({ x0: x - r, x1: x + r + 1, y0: y, y1: y + ry * 2 }, 3, 1.1);
    this.coil = { x, y, hang, high: ry * 2, px };
    before.stamp([".mm.", "maab", "mccb", ".ab.", ".ab."], x - 1, y - 3);
  }

  /** along the bottom: the floor, the switch's power on its way there by the
   *  adapter brick, and a reel of cable */
  private layFloor(behind: Grid, before: Grid, from: Pt, to: Pt) {
    const { cols, words, barTop } = this.stage;
    const { ground, strip } = this;
    for (let x = 0; x < cols; x++) behind.put(x, ground, P.c);
    // clear of the © on the left and the theme bar on the right
    let left = 0;
    let right = cols;
    for (const b of words) {
      if (b.y0 < barTop - 1) continue;
      if (b.x0 < cols / 2) left = Math.max(left, b.x1);
      else right = Math.min(right, b.x0);
    }
    const a = Math.max(left + 5, from[0] + 8);
    const b = right - 6;
    const low = ground - 2;
    const drop = low - strip;
    const brick = Math.round(a + drop + (b - a) * 0.1);
    this.bake(behind, strand(corners([from, [from[0], strip], [a, strip], [a + drop, low], [brick, low]])), CORD);
    // straight up to the switch if that's short of the theme bar, or else up
    // before the bar and along over it
    const over: Pt[] = to[0] < b ? [[to[0], low]] : [[b - drop, low], [b, strip], [to[0], strip]];
    this.bake(behind, strand(corners([[brick + 18, low], ...over, to])), CORD);
    if (from[0] < a - 12) this.clip(before, a - 9, strip);
    if (to[0] > b + 18) this.clip(before, b + 8, strip);
    body(before, brick, ground - 8, 19, 8, P.e);
    for (const i of [-2, -1, 19, 20]) for (let j = -1; j < 3; j++) before.put(brick + i, low - 1 + j, j < 0 ? P.m : j < 2 ? P.c : 0);
    for (let i = 0; i < 7; i++) before.put(brick + 3 + i, ground - 6, P.c);
    for (let i = 0; i < 5; i++) before.put(brick + 3 + i, ground - 4, P.c);
    this.lamps.push({ at: [brick + 15, ground - 6], on: true, left: Infinity });

    // the reel, its cable's end trailing off it
    const end = Math.min(b - drop, to[0]);
    const rx = Math.round(brick + 19 + (end - brick - 19) * 0.68);
    this.bake(before, strand(corners([[rx + 12, low - 1], [rx + 17, low - 1], [rx + 21, low], [rx + 29, low]])), PALE);
    before.stamp(["maaa..", "mccbaa", "mccbbb", "bbbb.."], rx + 30, low - 1);
    this.layReel(before, rx, ground - 13);
  }

  /** a clip nailed over a cable running along the wall at row `y` */
  private clip(g: Grid, x: number, y: number) {
    g.stamp([".am.", "maab", "m..b", "c..b"], x, y - 2);
    for (let i = 1; i < 3; i++) for (let j = 0; j < 2; j++) g.put(x + i, y + j, j ? P.c : P.m);
  }

  private layReel(g: Grid, x: number, y: number) {
    for (const f of [0, 14]) {
      for (let j = 0; j < 13; j++) {
        g.put(x + f, y + j, P.a);
        g.put(x + f + 1, y + j, j ? P.c : P.a);
        g.put(x + f + 2, y + j, P.b);
      }
    }
    for (let j = 2; j < 11; j++) {
      for (let i = 3; i < 14; i++) {
        const lit = i % 2 === 1;
        g.put(x + i, y + j, j === 2 ? (lit ? P.a : P.b) : j < 6 ? (lit ? P.b : P.e) : j < 9 ? (lit ? P.c : P.k) : lit ? P.e : P.k);
      }
    }
  }

  private hang(box: Box, most: number, idle = 0) {
    this.hangs.push({ x: 0, v: 0, idle, phase: this.rnd() * 6.28, at: 0, most, box });
    return this.hangs.length - 1;
  }

  /** a link's cable: `path` from its plug as far as over its drop, then on
   *  down to its jack */
  private feed(d: Drop, path: Pt[], lamp: Pt, i: number, net: boolean, rise: number) {
    const { rail, under } = this.tray;
    const end: Pt[] = d.down ? [[d.x, d.row]] : [[d.x, d.row], [d.jack[0], d.row]];
    let group = this.falls.find((h) => Math.abs(this.hangs[h].box.x0 - d.x) < 14) ?? -1;
    if (group < 0) this.falls.push((group = this.hang({ x0: d.x, x1: d.x + 2, y0: under, y1: d.row }, 1.5)));
    const box = this.hangs[group].box;
    box.x0 = Math.min(box.x0, d.x);
    box.x1 = Math.max(box.x1, d.x + 2);
    box.y1 = Math.max(box.y1, d.row);
    const plugRow = path[0][1];
    const swing = (y: number, y0: number, y1: number) => (y > y0 && y < y1 ? Math.sin((Math.PI * (y - y0)) / (y1 - y0)) : 0);
    const s = strand(corners([...path, ...end]), 2, (x, y) =>
      Math.abs(x - d.x) < 3 && y > under ? [group, swing(y, under, d.row - 2)] : y > under ? [rise, swing(y, under, plugRow - 2)] : [-1, 0],
    );
    const jacket = [PALE, GREY, CORD, GREY][i % 4];
    const rest = Uint8Array.from(s.edge, (e, k) => (s.y[k] > rail && s.y[k] < under - 2 ? DARKER[jacket[e]] : jacket[e]));
    this.feeds.push({ ids: d.ids, strand: s, rest, jack: d.jack, down: d.down, lamp, net, front: 0, glow: 0 });
  }

  /** a cable that never moves or lights, painted once */
  private bake(g: Grid, s: Strand, jacket: Jacket) {
    for (let i = 0; i < s.x.length; i++) g.put(s.x[i], s.y[i], jacket[s.edge[i]]);
  }

  /* ── running it ────────────────────────────────────────────────────── */

  active(id: string | null) {
    this.lit = id;
  }

  pointer(p: Pointer | null) {
    if (!p || !p.dx) return;
    // brushed if the pointer passed over it, however fast it went
    const x0 = Math.min(p.x, p.x - p.dx);
    const x1 = Math.max(p.x, p.x - p.dx);
    for (const h of this.hangs) {
      const b = h.box;
      if (p.y < b.y0 || p.y > b.y1 || x1 < b.x0 - 1 || x0 > b.x1 + 1) continue;
      h.v += Math.max(-0.3, Math.min(0.3, p.dx * 0.05)) * (h.most / 2);
    }
  }

  tick() {
    this.t++;
    for (const h of this.hangs) {
      h.v = (h.v - h.x * PULL) * KEEP;
      h.x = Math.max(-h.most, Math.min(h.most, h.x + h.v));
      h.at = h.x + h.idle * Math.sin(this.t * 0.03 + h.phase);
    }
    for (const l of this.lamps) {
      if (--l.left > 0) continue;
      l.on = !l.on;
      l.left = l.on ? 14 + this.rnd() * 90 : 4 + this.rnd() * 14;
    }
    for (const f of this.feeds) {
      if (this.lit && f.ids.includes(this.lit)) {
        f.front = Math.min(f.strand.length, f.front + f.strand.length / REACH);
        f.glow = 1;
      } else if (f.glow > 0) {
        f.glow = Math.max(0, f.glow - FADE);
        if (!f.glow) f.front = 0;
      }
    }
    if (this.pulse) {
      this.pulse.at += PULSE;
      if (this.pulse.at > this.pulse.feed.strand.length + TAIL) this.pulse = null;
    } else if (!this.lit && --this.wait <= 0 && this.feeds.length) {
      this.pulse = { feed: this.feeds[Math.floor(this.rnd() * this.feeds.length)], at: 0 };
      this.wait = WAIT[0] + this.rnd() * (WAIT[1] - WAIT[0]);
    }
    this.paint();
  }

  /** how much light there is in `f`, `s` along it (0–1) */
  private light(f: Feed, s: number) {
    const { length } = f.strand;
    let l = 0;
    if (s <= f.front) {
      // brightest at its head on the way there, and after that in a slow
      // ripple that keeps running along to the word
      const back = f.front < length ? f.front - s : (this.t * RIPPLE - s) % (length + 30);
      l = f.glow * (back >= 0 && back < 7 ? 1 : 0.75);
    }
    if (this.pulse?.feed === f) {
      const back = this.pulse.at - s;
      if (back >= 0 && back < TAIL) l = Math.max(l, 1 - back / TAIL);
    }
    return l;
  }

  private paint() {
    const { cells, g, back, front } = this;
    cells.set(back);
    if (this.cord) this.run(this.cord.strand, this.cord.rest);
    // the lit ones last, so they aren't hidden among the rest in the tray
    const lit = (f: Feed) => f.glow > 0 || this.pulse?.feed === f;
    for (const f of this.feeds) if (!lit(f)) this.run(f.strand, f.rest);
    for (const f of this.feeds) if (lit(f)) this.run(f.strand, f.rest, f);
    for (let i = 0; i < front.length; i++) if (front[i]) cells[i] = front[i];
    for (const s of this.straps) {
      const x = s.x + Math.round(this.hangs[s.hang].at * s.give);
      for (let i = 0; i < s.w; i++) {
        g.put(x + i, s.y, P.m);
        g.put(x + i, s.y + 1, i ? P.e : P.m);
        g.put(x + i, s.y + 2, P.k);
      }
    }
    for (const f of this.feeds) this.paintJack(f);
    for (const l of this.lamps) g.put(l.at[0], l.at[1], l.on ? P.x : P.z);
    for (const f of this.feeds) {
      const l = this.light(f, 0);
      if (!f.net) g.put(f.lamp[0], f.lamp[1], l > 0.3 ? P.w : P.z);
      else if (l > 0.3) g.put(f.lamp[0], f.lamp[1], P.v);
    }
    if (this.coil) {
      const { x, y, hang, high, px } = this.coil;
      const sway = this.hangs[hang].at;
      for (const [dx, dy, s] of px) g.put(x + dx + Math.round((sway * dy) / high), y + dy, s);
    }
  }

  /** a cable in the shades it has at `rest`, with the light in it if it's
   *  `lit` */
  private run(s: Strand, rest: Uint8Array, lit?: Feed) {
    for (let i = 0; i < s.x.length; i++) {
      const x = s.x[i] + (s.hang[i] < 0 ? 0 : Math.round(this.hangs[s.hang[i]].at * s.give[i]));
      const y = s.y[i];
      let shade = rest[i];
      if (lit) {
        // between two brightnesses it's a mix of the two, so it fades evenly
        const l = Math.floor(this.light(lit, s.s[i]) * 4 + bayer(x, y));
        if (l > 0) shade = LIT[Math.min(3, l - 1)][s.edge[i]];
      }
      this.g.put(x, y, shade);
    }
  }

  private paintJack(f: Feed) {
    const l = this.light(f, f.strand.length - 1);
    const [x, y] = f.jack;
    const [hot, warm] = l > 0.5 ? [P.v, P.x] : l > 0.15 ? [P.x, P.y] : [P.a, P.b];
    // as it'd be pointing right; pointing down, it's turned about
    const put = (i: number, j: number, s: number) => (f.down ? this.g.put(x + j, y + i, s) : this.g.put(x + i, y + j, s));
    for (let i = 0; i < 4; i++) {
      put(i, 0, i < 3 ? P.a : P.m);
      put(i, 1, i ? (i < 3 ? P.c : P.b) : P.a);
      put(i, 2, i ? (i < 3 ? P.c : P.b) : P.m);
      put(i, 3, P.b);
    }
    for (let i = 4; i < JACK; i++) {
      put(i, 1, hot);
      put(i, 2, warm);
    }
  }
}

/* ── drawing ─────────────────────────────────────────────────────────── */

/** a box as the desk's are: a dark body, a pale rim along its top and left,
 *  a dimmer one along its bottom and right, its corners off */
function body(g: Grid, x: number, y: number, w: number, h: number, shade: number) {
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const side = i === 0 || i === w - 1;
      const end = j === 0 || j === h - 1;
      if (side && end) continue;
      g.put(x + i, y + j, i === 0 || j === 0 ? P.a : side || end ? P.b : shade);
    }
  }
}

/** a path along rows and columns with its corners eased round, one step at a
 *  time */
function corners(path: readonly Pt[]): Pt[] {
  const p = path.filter((q, i) => !i || q[0] !== path[i - 1][0] || q[1] !== path[i - 1][1]);
  const out: Pt[] = [p[0]];
  for (let i = 1; i < p.length - 1; i++) {
    const [a, b, c] = [p[i - 1], p[i], p[i + 1]];
    const la = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    // a corner between two others leaves them half of what's between
    const cut = Math.min(BEND, i > 1 ? la / 2 : la, i < p.length - 2 ? lc / 2 : lc);
    for (let k = 0; k <= 6; k++) {
      const t = k / 6;
      const [u, v] = [((1 - t) * (1 - t) * cut) / la, (t * t * cut) / lc];
      out.push([b[0] + (a[0] - b[0]) * u + (c[0] - b[0]) * v, b[1] + (a[1] - b[1]) * u + (c[1] - b[1]) * v]);
    }
  }
  out.push(p[p.length - 1]);
  return steps(out);
}

/** a cable hanging from `a` to `b`, pulled down toward `c` and `d` */
function curve(a: Pt, c: Pt, d: Pt, b: Pt): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const u = 1 - t;
    const at = (k: 0 | 1) => u * u * u * a[k] + 3 * u * u * t * c[k] + 3 * u * t * t * d[k] + t * t * t * b[k];
    out.push([at(0), at(1)]);
  }
  return steps(out);
}

/** a line through `path`, one art pixel at a time */
function steps(path: readonly Pt[]): Pt[] {
  const out: Pt[] = [];
  const add = (x: number, y: number) => {
    const last = out[out.length - 1];
    if (!last || last[0] !== x || last[1] !== y) out.push([x, y]);
  };
  add(Math.round(path[0][0]), Math.round(path[0][1]));
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]];
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))));
    for (let k = 1; k <= n; k++) add(Math.round(a[0] + ((b[0] - a[0]) * k) / n), Math.round(a[1] + ((b[1] - a[1]) * k) / n));
  }
  return out;
}

/** a cable `wide` art pixels thick along `path`: which pixels it covers, and
 *  for each, whether it's on the edge toward the light (from above, and a
 *  little from the left), the far one or between */
function strand(path: readonly Pt[], wide: 2 | 3 = 2, hanging?: (x: number, y: number) => [hang: number, give: number]): Strand {
  const brush: Pt[] = wide === 2 ? [[0, 0], [1, 0], [0, 1], [1, 1]] : [[0, -1], [-1, 0], [0, 0], [1, 0], [0, 1]];
  const mid = wide === 2 ? 0.5 : 0;
  const best = new Map<string, { x: number; y: number; s: number; edge: number; far: number }>();
  path.forEach(([x, y], s) => {
    const a = path[Math.max(0, s - 1)];
    const b = path[Math.min(path.length - 1, s + 1)];
    // across the cable, on the side the light comes from
    let nx = b[1] - a[1];
    let ny = a[0] - b[0];
    if (nx * -0.45 + ny * -0.9 < 0) [nx, ny] = [-nx, -ny];
    for (const [i, j] of brush) {
      const side = (i - mid) * nx + (j - mid) * ny;
      const far = Math.hypot(i - mid, j - mid);
      const key = `${x + i},${y + j}`;
      const was = best.get(key);
      if (!was || far < was.far) best.set(key, { x: x + i, y: y + j, s, edge: side > 0.1 ? 0 : side < -0.1 ? 2 : 1, far });
    }
  });
  const px = [...best.values()].sort((a, b) => a.s - b.s);
  const holds = px.map((p) => hanging?.(p.x, p.y) ?? [-1, 0]);
  return {
    x: Int16Array.from(px, (p) => p.x),
    y: Int16Array.from(px, (p) => p.y),
    s: Int16Array.from(px, (p) => p.s),
    edge: Uint8Array.from(px, (p) => p.edge),
    hang: Int8Array.from(holds, (h) => h[0]),
    give: Float32Array.from(holds, (h) => h[1]),
    length: path.length,
  };
}

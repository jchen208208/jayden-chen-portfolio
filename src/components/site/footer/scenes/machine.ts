/**
 * The footer as the inside of the desk's PC, seen side-on: the case runs
 * round the whole of it, the motherboard lies along its floor on standoffs,
 * and the parts stand up off the board — a tower cooler in the left gutter,
 * the power supply hung under the case's top on the right with its sleeved
 * cables coming down to the board, and between them, wherever the words
 * leave room, a graphics card, memory, an SSD, capacitors, chokes, a debug
 * display. Behind the words it's just the dark of the case.
 *
 * The fans turn, and the light runs round the lit ones an LED at a time, as
 * it does in the desk's own PC (`desk/PcFanLights`). Now and then a pulse
 * runs through the board, or down a cable, from one part to another, and an
 * activity light flickers. The pointer near a fan speeds it up, and it
 * coasts back down.
 *
 * Every link has its part (`PART_OF`): hover the link and its part's light
 * comes up and sends a pulse out each way along the board.
 *
 * The words' size and place change, so nothing's put at a fixed column:
 * each part has a spot it would like and a few sizes, and takes the nearest
 * spot (`spot`) where it stands clear of the words and the parts already in.
 */

import { Grid, P, lerp, type Rnd } from "../../pond/paint";
import { HZ, type Box, type Pointer, type Scene, type Stage } from "../stage";

type PartId = "gpu" | "cooler" | "ram" | "psu" | "ssd" | "jack" | "display" | "caps";

/** the part that stands for each link */
const PART_OF: Record<string, PartId> = {
  projects: "gpu",
  experience: "cooler",
  skills: "ram",
  about: "psu",
  github: "ssd",
  linkedin: "jack",
  resume: "display",
  email: "caps",
};

/** the case's top, in rows from the scene's, and how thick it is */
const TOP = 1;
const TOP_H = 5;
/** the motherboard's thickness, and the row in it the pulses run along */
const BOARD_H = 4;
const TRACE = 1;

/** LEDs round a fan; the lit one and the ones behind it, as on the desk */
const LEDS = 8;
const TRAIL = [P.v, P.x, P.y, P.z];
/** how many LEDs the light passes in a second, idling: a little under the
 *  desk's pace, there being words by it here */
const PACE = 3.6;
/** a pulse, from its head back */
const PULSE = [P.v, P.x, P.y, P.y, P.z, P.z];
/** how far a pulse goes in a tick (art px) */
const PULSE_V = 1.1;
/** ticks between one pulse and the next with nothing hovered, and how often
 *  a link that's kept hovered sends another */
const QUIET = [80, 210] as const;
const AGAIN = 100;

/** a fan's speeds (turns a second): idling, with its link hovered, and what
 *  the pointer adds right over it; then how quickly it gets up to speed and
 *  coasts back down (a tick) */
const IDLE = 0.16;
const BUSY = 0.75;
const BLOWN = 0.95;
const SPIN_UP = 0.05;
const COAST = 0.012;
/** how far past a fan's edge the pointer still reaches it (art px) */
const NEAR = 12;

/** how lit something is (0–1) as a shade, or nothing if it's off */
const lit = (level: number) =>
  level < 0.1 ? 0 : level < 0.32 ? P.z : level < 0.58 ? P.y : level < 0.9 ? P.x : P.w;

const mod = (n: number, m: number) => ((n % m) + m) % m;
const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** a coil choke: wire wound round a ring, on its foot */
const COIL = [
  "...aca...",
  ".macmcam.",
  ".cmc.cmc.",
  "ama...mab",
  "ccc...ccc",
  "mam...bmb",
  ".cbc.cbc.",
  ".bcbcbcb.",
  "..ccbcc..",
  ".ddddddd.",
];

/** a letter or two for the labels, 5 rows each */
const FONT: Record<string, readonly string[]> = {
  "7": ["###", "..#", ".#.", ".#.", ".#."],
  "5": ["###", "#..", "##.", "..#", "##."],
  "0": ["###", "#.#", "#.#", "#.#", "###"],
  W: ["#...#", "#...#", "#.#.#", "#.#.#", ".#.#."],
  S: [".##", "#..", ".#.", "..#", "##."],
  D: ["##.", "#.#", "#.#", "#.#", "##."],
};

/** a seven-segment digit's segments: top, upper right, lower right, bottom,
 *  lower left, upper left, middle — each its pixels in a 4 × 7 digit */
const SEGMENTS: readonly (readonly (readonly [number, number])[])[] = [
  [[1, 0], [2, 0]],
  [[3, 1], [3, 2]],
  [[3, 4], [3, 5]],
  [[1, 6], [2, 6]],
  [[0, 4], [0, 5]],
  [[0, 1], [0, 2]],
  [[1, 3], [2, 3]],
];
/** which of them each hex digit lights */
const HEX = ["012345", "12", "01346", "01236", "1256", "02356", "023456", "012", "0123456", "012356", "012456", "23456", "0345", "12346", "03456", "0456"];
/** codes a board shows while it's starting up and running, and the one it
 *  settles on for the résumé: computer engineering */
const CODES = ["A0", "9C", "B4", "D5", "A2", "4F", "E1", "AA"];
const RESUME = "CE";

/** something on a part that can light: its pixels, each with when it comes
 *  up as the part does (0 first, 1 last) */
type Lamp = { i: number; at: number };
type Part = {
  id: PartId;
  /** the column its pulses leave from and come to */
  x: number;
  lamps: Lamp[];
  /** how lit its lamps are with nothing going on */
  rest: number;
  /** how far up its light is, and a pulse's arrival, dying away */
  glow: number;
  bump: number;
};
type Fan = {
  part: PartId | null;
  cx: number;
  cy: number;
  r: number;
  blades: number;
  /** its blades' pixels: which, how far round (turns) and how far out (0–1) */
  px: { i: number; a: number; d: number }[];
  /** its LEDs' pixels: which, and which LEDs of the ring they're level with */
  leds: { i: number; on: number[] }[];
  /** whether its LEDs run all the time, or only while it's hurried */
  always: boolean;
  /** whether it's behind a grille, its blades too dim to fight with it */
  caged: boolean;
  /** how many shades down its light is */
  dim: number;
  turn: number;
  head: number;
  speed: number;
};
/** a pulse on its way along `path`, cell by cell */
type Pulse = { path: number[]; at: number; done: () => void };
/** an activity light: how long till it next changes, and how many more times
 *  it will before it rests */
type Blinker = { cells: number[]; on: boolean; wait: number; left: number };

export class Machine implements Scene {
  readonly cells: Uint8Array;
  private readonly g: Grid;
  /** the case and everything in it that never moves, painted once */
  private readonly still: Uint8Array;
  /** the board's top row, and the first row under the case's top */
  private readonly board: number;
  private readonly under = TOP + TOP_H;
  /** how thick the case's sides are */
  private readonly wall: number;
  /** the columns already taken on the board */
  private readonly taken: [number, number][] = [];
  private readonly parts = new Map<PartId, Part>();
  private readonly fans: Fan[] = [];
  private readonly blinkers: Blinker[] = [];
  private pulses: Pulse[] = [];
  /** the cables a pulse can run down, each to its end, and the part there */
  private readonly feeds: { path: number[]; to: PartId; from: PartId }[] = [];
  private display: { x: number; y: number; code: string; wait: number } | null = null;
  private p: Pointer | null = null;
  private on: PartId | null = null;
  private again = 0;
  private quiet = 40;

  constructor(
    readonly stage: Stage,
    readonly rnd: Rnd,
  ) {
    const { cols, rows, textL, barTop } = stage;
    this.cells = new Uint8Array(cols * rows);
    this.g = new Grid(cols, rows, this.cells);
    this.board = Math.min(barTop - 1, rows - 12);
    this.wall = textL < 30 ? 2 : 4;
    this.drawCase();
    this.fit();
    this.still = this.cells.slice();
  }

  /* ── where things go ───────────────────────────────────────────────── */

  /** whether a box is clear of the words by `m` */
  private clear(x0: number, y0: number, x1: number, y1: number, m: number) {
    return !this.stage.words.some((b) => b.x0 < x1 + m && b.x1 > x0 - m && b.y0 < y1 && b.y1 > y0 - m);
  }

  /** the nearest column to `want` where something `w` × `h` can stand on the
   *  board, or null — trying each size in turn. It stands well off the words
   *  if it can, closer if that keeps it from being moved a long way */
  private spot(want: (w: number) => number, sizes: readonly (readonly [number, number])[], reach = 1e3) {
    const { cols } = this.stage;
    const lo = this.wall + 1;
    const gap = 3;
    for (const [w, h] of sizes) {
      const at = Math.round(want(w));
      let best: { x: number; w: number; h: number } | null = null;
      let cost = Infinity;
      for (const m of [5, 3, 2]) {
        for (let d = 0; d <= reach && d < cols; d++) {
          const c = d + (5 - m) * 15;
          if (c >= cost) break;
          for (const x of [at - d, at + d]) {
            if (x < lo || x + w > cols - lo) continue;
            if (this.taken.some(([a, b]) => a < x + w + gap && b > x - gap)) continue;
            if (!this.clear(x, this.board - h, x + w, this.board, m)) continue;
            best = { x, w, h };
            cost = c;
            break;
          }
        }
      }
      if (best) return best;
    }
    return null;
  }

  /** the nearest column to `want` with nothing written in it from the case's
   *  top down to row `y1` — a gap between the words' columns */
  private corridor(want: number, reach: number, y1: number) {
    for (const m of [6, 4]) {
      for (let d = 0; d <= reach; d++) {
        for (const x of d ? [want - d, want + d] : [want]) {
          if (this.clear(Math.round(x) - 2, this.under, Math.round(x) + 3, y1, m)) return Math.round(x);
        }
      }
    }
    return null;
  }

  /** everything in the case, the big parts first */
  private fit() {
    const { cols, textL, textR } = this.stage;
    const W = textR - textL;
    const lo = this.wall + 1;
    const hi = cols - lo;
    const wide = textL > 80;

    // the left gutter's: the cooler, and with room, the drive cage by the
    // case's front
    if (wide) {
      const c = this.spot(() => lo + 8, [[32, 38]], 10);
      if (c) this.drawDrives(c.x, c.w, c.h);
    }
    const room = textL - lo - (wide ? 44 : 0);
    const r = clamp(Math.floor((room - 5) / 2), 6, wide ? 13 : 11);
    const side = 2 * r + 3;
    const finW = clamp(room - 4, side, side + 8);
    // (clear of the fans under the case's top)
    const tall = Math.min(side + 20, this.board - this.under - 8);
    const c = this.spot((w) => (wide ? lo + 46 : lo + (room - w) / 2), [[finW, tall], [side, Math.min(side + 14, tall)]], wide ? 20 : 6);
    if (c) this.drawCooler(c.x, c.w, c.h, r);

    // the right gutter's: the power supply up top, its cables' plug on the
    // board and the ports against the case's back — or in a narrow gutter,
    // the plug there instead, so the cables come straight down
    const psu = this.drawSupply(hi);
    const narrow = cols - textR < 34;
    const ports = [[18, 19], [18, 12]] as const;
    let jack = narrow ? null : this.spot((w) => hi - w, ports, 4);
    if (jack) this.drawJack(jack.x, jack.w, jack.h);
    const plug = this.spot((w) => (jack ? jack.x - (wide ? 32 : 4) : hi) - w, [[15, 6]], 60);
    if (plug) this.drawLoom(plug.x, plug.w, plug.h, psu);
    if (narrow) {
      jack = this.spot((w) => (plug ? plug.x - 3 : hi) - w, ports, 40);
      if (jack) this.drawJack(jack.x, jack.w, jack.h);
    } else if (wide && jack) {
      const card = this.spot((w) => hi - 18 - w - 4, [[21, 24]], 3);
      if (card) this.drawRadio(card.x, card.w, card.h);
    }

    // between them, the parts among the words
    const gap = this.corridor(textL + W * 0.33, 30, this.board) ?? textL + W * 0.33;
    const at = this.among(gap, W);
    for (const [id, { x, w, h }] of at) {
      if (id === "gpu") this.drawCard(x, w, h);
      else if (id === "ram") this.drawMemory(x, w, h);
      else if (id === "display") this.drawDisplay(x, h);
      else if (id === "caps") this.drawCaps(x, w, h);
      else if (h < 8) this.drawStick(x, w);
      else this.drawDisk(x, w, h);
    }

    // the graphics card's power, down the gap over it if there is one — and
    // under the case's top, exhaust fans, as far along as that leaves room
    const gpu = at.get("gpu");
    const top = gpu ? this.board - gpu.h : 0;
    const drop = gpu ? this.corridor(clamp(gap, gpu.x + 6, gpu.x + gpu.w - 6), gpu.w, top) : null;
    const plugged = gpu && drop !== null && drop > gpu.x + 5 && drop < gpu.x + gpu.w - 4 && psu.x0 - drop > 30;
    if (plugged) this.drawPower(drop, top, psu);
    this.drawTopFans(lo + 5, plugged ? Math.min(drop - 12, textL + W * 0.33) : psu.x0 - 8, !!plugged);

    this.litter(lo + 4, hi - 4);
  }

  /** where the parts among the words go: at their biggest if they all fit,
   *  or else each a size down till they do */
  private among(gap: number, W: number) {
    const { textL, textR } = this.stage;
    const list: [PartId, (w: number) => number, [number, number][]][] = [
      ["gpu", (w) => gap - w + 8, [[60, 21], [46, 21], [31, 21], [25, 20]]],
      ["ram", (w) => textR - 24 - w, [[44, 12], [44, 12], [36, 12], [30, 9]]],
      ["ssd", (w) => textL + W * 0.489 - w / 2, [[15, 22], [15, 16], [28, 5]]],
      ["caps", (w) => textL + W * 0.67 - w / 2, [[23, 18], [23, 13], [23, 9], [17, 5]]],
      ["display", (w) => textL + W * 0.565 - w / 2, [[14, 12]]],
    ];
    const free = this.taken.length;
    let best = new Map<PartId, { x: number; w: number; h: number }>();
    for (let down = 0; down < 4 && best.size < list.length; down++) {
      // those that can lie low give way to those that can't
      for (const order of [[0, 1, 2, 3, 4], [0, 1, 4, 2, 3]]) {
        const got: typeof best = new Map();
        for (const k of order) {
          const [id, want, sizes] = list[k];
          const at = this.spot(want, sizes.slice(Math.min(down, sizes.length - 1)));
          if (!at) continue;
          got.set(id, at);
          this.taken.push([at.x, at.x + at.w]);
        }
        this.taken.length = free;
        if (got.size > best.size) best = got;
        if (best.size === list.length) break;
      }
    }
    return best;
  }

  /** …and the small stuff that fills a board, wherever there's still room */
  private litter(x0: number, x1: number) {
    const small: [number, number, (x: number) => void][] = [
      [9, 10, (x) => this.drawCoil(x)],
      [5, 8, (x) => this.drawCap(x, 5, 8)],
      [13, 3, (x) => this.drawChip(x)],
      [17, 7, (x) => this.drawSink(x)],
      [7, 5, (x) => this.drawChoke(x)],
      [11, 4, (x) => this.drawCell(x)],
      [9, 10, (x) => this.drawCoil(x)],
      [9, 4, (x) => this.drawPins(x)],
      [5, 6, (x) => this.drawCap(x, 5, 6)],
    ];
    let k = 0;
    for (let x = x0; x < x1; x++) {
      for (let tries = 0; tries < small.length; tries++) {
        const [w, h, draw] = small[(k + tries) % small.length];
        if (!this.spot(() => x, [[w, h]], 0)) continue;
        this.taken.push([x, x + w]);
        draw(x);
        k += tries + 1;
        x += w + 2 + Math.floor(this.rnd() ** 2 * 14);
        break;
      }
    }
  }

  /* ── drawing ───────────────────────────────────────────────────────── */

  private fill(x: number, y: number, w: number, h: number, s: number) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.g.put(x + i, y + j, s);
  }

  /** a box as the desk draws them: a pale rim on its top and left, a dimmer
   *  one on its right and bottom, its corners off if `round` */
  private slab(x: number, y: number, w: number, h: number, body: number = P.e, tl: number = P.a, br: number = P.b, round = false) {
    const c = round ? 1 : 0;
    this.fill(x + 1, y + 1, w - 2, h - 2, body);
    this.fill(x + c, y + h - 1, w - 2 * c, 1, br);
    this.fill(x + w - 1, y + c, 1, h - 2 * c, br);
    this.fill(x, y + c, 1, h - 2 * c, tl);
    this.fill(x + c, y, w - 2 * c, 1, tl);
  }

  private text(s: string, x: number, y: number, shade: number, each?: (i: number) => void) {
    for (const ch of s) {
      const rows = FONT[ch];
      rows.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
          if (row[i] !== "#") continue;
          this.g.put(x + i, y + j, shade);
          each?.(this.index(x + i, y + j));
        }
      });
      x += rows[0].length + 1;
    }
  }

  private index(x: number, y: number) {
    return Math.round(y) * this.stage.cols + Math.round(x);
  }

  private part(id: PartId, x0: number, w: number, rest = 0) {
    const part: Part = { id, x: Math.round(x0 + w / 2), lamps: [], rest, glow: 0, bump: 0 };
    this.parts.set(id, part);
    return part;
  }

  /** the case — top, sides and floor — and the board on its standoffs */
  private drawCase() {
    const { cols, rows } = this.stage;
    const { g, wall, board } = this;
    const foot = rows - 3;
    // the sides, then the top over them, its corners rounded off
    this.fill(0, TOP + 2, wall, rows - TOP - 2, P.e);
    this.fill(0, TOP + 2, 1, rows - TOP - 2, P.a);
    this.fill(wall - 1, this.under, 1, foot - this.under, P.b);
    this.fill(cols - wall, TOP + 2, wall, rows - TOP - 2, P.e);
    this.fill(cols - wall, this.under, 1, foot - this.under, P.m);
    this.fill(cols - 1, TOP + 2, 1, rows - TOP - 2, P.b);
    this.fill(2, TOP, cols - 4, 1, P.a);
    this.fill(1, TOP + 1, cols - 2, 1, P.e);
    g.put(1, TOP + 1, P.a);
    g.put(cols - 2, TOP + 1, P.b);
    this.fill(1, TOP + 2, cols - 2, TOP_H - 2, P.e);
    this.fill(wall - 1, TOP + TOP_H - 1, cols - 2 * wall + 2, 1, P.b);
    // the floor
    this.fill(wall - 1, foot, cols - 2 * wall + 2, 1, P.m);
    this.fill(1, foot + 1, cols - 2, 2, P.e);
    // the board, held off the floor
    const x0 = wall + 1;
    const w = cols - 2 * wall - 2;
    for (let i = 0, x = x0 + 5; x < x0 + w - 5; i++, x = x0 + 5 + Math.round((i * (w - 12)) / Math.round(w / 44))) {
      this.fill(x, board + BOARD_H, 3, foot - board - BOARD_H, P.c);
      this.fill(x, board + BOARD_H, 1, foot - board - BOARD_H, P.b);
      this.fill(x - 1, foot - 1, 5, 1, P.b);
    }
    this.slab(x0, board, w, BOARD_H, P.e, P.m, P.c);
  }

  /** a fan seen face-on, `r` to its rim: its pixels are kept for `tick` to
   *  turn. Its LEDs sit in a band inside the rim (`band`), or on the rim */
  private fan(part: PartId | null, cx: number, cy: number, r: number, band: boolean, always: boolean, cover?: (dx: number, dy: number) => boolean) {
    const hub = r > 8 ? 2.9 : 1.6;
    const tip = band ? r - 3.2 : r - 0.8;
    const fan: Fan = {
      part,
      cx,
      cy,
      r,
      blades: r > 8 ? 7 : 5,
      px: [],
      leds: [],
      always,
      caged: !!cover,
      dim: 0,
      turn: this.rnd(),
      head: this.rnd() * LEDS,
      speed: IDLE,
    };
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const d = Math.hypot(dx, dy);
        if (d > r + 0.4) continue;
        const x = cx + dx;
        const y = cy + dy;
        const i = this.index(x, y);
        const a = mod(Math.atan2(dy, dx) / (2 * Math.PI), 1);
        const rim = d > r - 0.6;
        this.g.put(x, y, rim ? P.b : P.k);
        if (cover?.(dx, dy)) {
          this.g.put(x, y, P.b);
          continue;
        }
        if (d <= hub) {
          this.g.put(x, y, d > hub - 1 ? P.b : P.e);
          continue;
        }
        const ledRow = band ? !rim && d > r - 2.7 : rim;
        if (ledRow) {
          const f = a * LEDS;
          const off = Math.min(mod(f, 1), 1 - mod(f, 1)) * ((2 * Math.PI * d) / LEDS);
          if (off < 0.6) continue;
          if (band) this.g.put(x, y, P.e);
          fan.leds.push({ i, on: [Math.floor(f)] });
        } else if (d <= tip) fan.px.push({ i, a, d: d / r });
      }
    }
    this.fans.push(fan);
    return fan;
  }

  /** a fan seen edge-on, as the desk PC's front ones are: its box, and its
   *  ring's LEDs stacked up along it, each level with some of the ring's */
  private sideFan(x: number, y: number, len: number, upright: boolean, head: number) {
    const [w, h] = upright ? [5, len] : [len, 5];
    this.slab(x, y, w, h, P.e, P.m, P.b, true);
    const n = Math.floor((len - 3) / 4);
    const pad = Math.floor((len - (n * 4 - 1)) / 2);
    const fan: Fan = {
      part: null,
      cx: x + w / 2,
      cy: y + h / 2,
      r: 5,
      blades: 0,
      px: [],
      leds: [],
      always: true,
      caged: false,
      dim: 1,
      turn: 0,
      head,
      speed: IDLE,
    };
    for (let s = 0; s < n; s++) {
      // the ring's near and far sides, where they pass this one
      const a = Math.asin(((s + 0.5) / n) * 2 - 1) / (2 * Math.PI);
      const on = [a, 0.5 - a].map((turn) => Math.floor(mod(turn, 1) * LEDS));
      for (let j = 0; j < 3; j++) {
        const px = upright ? x + 2 : x + pad + s * 4 + j;
        const py = upright ? y + pad + s * 4 + j : y + 2;
        this.g.put(px, py, P.k);
        fan.leds.push({ i: this.index(px, py), on });
      }
    }
    this.fans.push(fan);
  }

  /** exhaust fans under the case's top, edge-on, and the slots over them:
   *  a pair, or with the whole top to themselves, spread out along it */
  private drawTopFans(x0: number, x1: number, pair: boolean) {
    const w = 31;
    const n = pair ? Math.min(2, Math.floor((x1 - x0 + 12) / (w + 12))) : Math.max(2, Math.round((x1 - x0) / 100));
    const pitch = pair ? w + 12 : (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      const x = Math.round(x0 + i * pitch);
      for (let s = 2; s < w - 2; s += 4) this.fill(x + s, TOP + 2, 3, 1, P.k);
      this.sideFan(x, this.under, w, false, i * 3);
    }
  }

  /** a tower cooler: heat pipes up from the CPU through a stack of fins, a
   *  fan clipped to the front */
  private drawCooler(x: number, w: number, h: number, r: number) {
    const { board, g } = this;
    this.part("cooler", x, w);
    this.taken.push([x, x + w]);
    const top = board - h;
    const foot = board - 8;
    const mid = x + (w - 1) / 2;
    const pipes = w > 24 ? [-9, -5, 5, 9] : [-5, -2, 2, 5];
    // the pipes, out of the top and down into the block on the CPU
    for (const p of pipes) {
      const px = Math.round(mid + p);
      this.fill(px, top, 2, 2, P.m);
      g.put(px + 1, top + 1, P.b);
      const bx = Math.round(mid + p * 0.62);
      g.line(px, foot, bx, board - 4, P.m);
      g.line(px + 1, foot, bx + 1, board - 4, P.b);
    }
    this.slab(Math.round(mid - 7), board - 4, 15, 3, P.d, P.a, P.b);
    this.fill(Math.round(mid - 9), board - 1, 19, 1, P.c);
    // the fins
    for (let y = top + 2; y < foot; y++) {
      const fin = (y - top) % 2 === 0;
      this.fill(x, y, w, 1, fin ? P.c : P.k);
      if (fin) g.put(x, y, P.m);
      if (fin) g.put(x + w - 1, y, P.b);
    }
    this.fill(x, top + 2, w, 1, P.a);
    // the fan, on its square frame
    const side = 2 * r + 3;
    const cx = Math.round(mid);
    const cy = Math.round((top + 2 + foot) / 2);
    this.slab(cx - r - 1, cy - r - 1, side, side, P.e, P.a, P.b, true);
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.put(cx + sx * (r - 1), cy + sy * (r - 1), P.b);
    this.fan("cooler", cx, cy, r, true, true);
    // its lead, to a header on the board
    const lx = cx + r;
    g.line(lx, cy + r + 2, lx, board - 4, P.b);
    this.fill(lx - 1, board - 3, 3, 3, P.b);
  }

  /** hard drives in a cage at the case's front */
  private drawDrives(x: number, w: number, h: number) {
    const { board, g } = this;
    this.taken.push([x, x + w]);
    const top = board - h;
    this.fill(x, top, 2, h, P.b);
    this.fill(x, top, 1, h, P.m);
    this.fill(x + w - 2, top, 2, h, P.c);
    this.fill(x, top, w, 1, P.a);
    const n = Math.floor((h - 4) / 11);
    for (let i = 0; i < n; i++) {
      const y = top + 3 + i * 11;
      this.slab(x + 3, y, w - 6, 9, P.e, P.m, P.b);
      this.fill(x + 6, y + 2, 11, 5, P.c);
      this.fill(x + 7, y + 3, 7, 1, P.b);
      this.fill(x + 7, y + 5, 5, 1, P.d);
      g.put(x + w - 7, y + 6, P.k);
      if (i === 1) this.blinkers.push({ cells: [this.index(x + w - 7, y + 6)], on: false, wait: 50, left: 0 });
      this.fill(x + 2, y + 4, 1, 1, P.a);
      this.fill(x + w - 3, y + 4, 1, 1, P.b);
    }
  }

  /** the power supply, hung in the case's top corner: its fan behind a wire
   *  grille, and what it can put out. Gives where its box is */
  private drawSupply(hi: number): Box {
    const w = 45;
    const x = hi - w;
    const y = this.under;
    const h = [23, 19, 15].find((n) => this.clear(x, y, hi, y + n + 3, 2)) ?? 13;
    const part = this.part("psu", x, w);
    this.slab(x, y - 1, w, h + 1, P.e, P.a, P.b);
    this.fill(x + 1, y - 1, w - 2, 1, P.b);
    const r = Math.floor((h - 4) / 2);
    const cx = x + 3 + r;
    const cy = y + (h - 1) / 2;
    const ring = r * 0.62;
    this.fan("psu", cx, cy, r, false, true, (dx, dy) => {
      const d = Math.hypot(dx, dy);
      return d < r && (Math.abs(d - ring) < 0.5 || (d > ring && (dx === 0 || dy === 0)));
    });
    const tx = x + 2 * r + 8;
    const ty = y + Math.floor(h / 2) - 5;
    this.text("750W", tx, ty, P.m, (i) => part.lamps.push({ i, at: (mod(i, this.stage.cols) - tx) / 17 }));
    this.fill(tx, ty + 7, 14, 1, P.b);
    if (h > 17) this.fill(tx, ty + 9, 17, 1, P.c);
    if (h > 17) this.fill(tx, ty + 11, 9, 1, P.c);
    return { x0: x, y0: y, x1: hi, y1: y + h };
  }

  /** the power supply's sleeved cables, held side by side in combs, down to
   *  their plug on the board: past the words first, then across to it */
  private drawLoom(x: number, w: number, h: number, psu: Box) {
    const { board, g } = this;
    this.taken.push([x, x + w]);
    const n = 6;
    const half = n - 0.5;
    const to = x + (w - 1) / 2;
    const end = board - h;
    // what's written over the plug has to be passed on its right
    const over = this.stage.words.filter((b) => b.y0 < end && b.y1 > psu.y1 && b.x1 > to - half - 4 && b.x0 < psu.x1);
    const from = clamp(Math.max(to + 5, ...over.map((b) => b.x1 + half + 4)), psu.x0 + half + 2, psu.x1 - half - 3);
    const y0 = Math.max(psu.y1, ...over.map((b) => b.y1 + 1));
    const y1 = end - 2;
    const at = (y: number) => lerp(from, to, smooth(clamp((y - y0) / Math.max(1, y1 - y0), 0, 1)));
    this.slab(Math.round(from - half) - 1, psu.y1 - 1, n * 2 + 1, 2, P.k, P.b, P.b);
    const middle: number[] = [];
    for (let s = 0; s < n; s++) {
      const off = s * 2 - half + 0.5;
      let was = Math.round(at(psu.y1) + off);
      for (let y = psu.y1; y <= end; y++) {
        const cx = Math.round(at(y) + off);
        // joined up to the row above where it crosses more than a column
        const step = Math.sign(cx - was);
        for (let i = Math.abs(cx - was) > 1 ? was + step : cx; ; i += step) {
          // the sleeving's weave
          g.put(i, y, (y + s * 2) % 4 === 0 ? P.c : s < 3 ? P.m : P.b);
          if (s === 2) middle.push(this.index(i, y));
          if (i === cx) break;
        }
        was = cx;
      }
    }
    for (const t of [0.24, 0.72]) {
      const y = Math.round(lerp(psu.y1, end, t));
      const cx = Math.round(at(y) - half);
      this.fill(cx - 1, y, n * 2 + 2, 1, P.b);
      this.fill(cx - 1, y + 1, n * 2 + 2, 1, P.d);
      this.fill(cx - 1, y, 1, 2, P.a);
    }
    // the plug, its latch on the side, in its socket
    this.slab(x, end, w, h - 2, P.d, P.a, P.b);
    for (let i = 2; i < w - 2; i += 2) g.put(x + i, end + 2, P.k);
    this.fill(x - 1, board - 2, w + 2, 2, P.c);
    this.fill(x - 1, board - 2, w + 2, 1, P.b);
    // an exhaust fan on the case's back, edge-on, if they and the ports
    // under it leave room
    const back = this.stage.cols - this.wall - 5;
    if (from + half + 4 < back && psu.y1 + 20 <= board - 19) this.sideFan(back, psu.y1 + 3, 15, true, 5);
    this.feeds.push({ path: middle, from: "psu", to: "psu" });
    // it's by the plug that its pulses reach the board
    const part = this.parts.get("psu");
    if (part) part.x = Math.round(to);
  }

  /** the graphics card's power cable: along under the case's top from the
   *  power supply, sagging between its clips, then down between the words */
  private drawPower(gap: number, y1: number, psu: Box) {
    const { g } = this;
    const pts: [number, number][] = [];
    const top = this.under + 3;
    const turn = 7;
    const from = psu.x0;
    const run = from - (gap + turn);
    if (run < 20) return;
    const n = Math.max(1, Math.round(run / 42));
    // how far along each clip is, unevenly
    const clips = Array.from({ length: n + 1 }, (_, k) =>
      Math.round((run * (k + (k && k < n ? (this.rnd() - 0.5) * 0.5 : 0))) / n),
    );
    for (let i = 0, k = 0; i <= run; i++) {
      if (k < n - 1 && i >= clips[k + 1]) k++;
      const span = clips[k + 1] - clips[k];
      const t = (i - clips[k]) / span;
      pts.push([from - i, top + 0.4 * span * t * (1 - t)]);
    }
    for (let a = 0; a <= 1; a += 0.05) {
      const q = (a * Math.PI) / 2;
      pts.push([gap + turn - turn * Math.sin(q), top + turn - turn * Math.cos(q)]);
    }
    for (let y = top + turn; y < y1 - 2; y++) pts.push([gap, y]);
    const path: number[] = [];
    pts.forEach(([x, y], i) => {
      const [ax, ay] = pts[Math.max(0, i - 2)];
      const [bx, by] = pts[Math.min(pts.length - 1, i + 2)];
      const len = Math.hypot(bx - ax, by - ay) || 1;
      // its upper-left side is the lit one, whichever way it's running
      const nx = -(by - ay) / len;
      const ny = (bx - ax) / len;
      const weave = Math.floor(i / 2) % 2 === 0;
      g.put(x + nx, y + ny, P.m);
      g.put(x - nx, y - ny, P.c);
      g.put(x, y, weave ? P.d : P.b);
      const c = this.index(x, y);
      if (path[path.length - 1] !== c) path.push(c);
    });
    // the clips it hangs from
    for (const c of clips.slice(1)) {
      const x = from - c;
      this.fill(x - 1, this.under, 3, top - this.under + 2, P.d);
      this.fill(x - 1, this.under, 1, top - this.under + 2, P.a);
      this.fill(x - 1, top + 2, 3, 1, P.b);
    }
    // the plug on the card
    this.slab(gap - 3, y1 - 3, 7, 4, P.d, P.a, P.b);
    this.feeds.push({ path, from: "psu", to: "gpu" });
  }

  /** a graphics card on its long edge: fans in its shroud, a bracket at the
   *  end, its contacts down in the slot */
  private drawCard(x: number, w: number, h: number) {
    const { board, g } = this;
    this.part("gpu", x, w);
    this.taken.push([x, x + w]);
    const top = board - h;
    const body = h - 4;
    const r = Math.floor((body - 4) / 2);
    // the slot, and the contacts going into it
    this.fill(x + 8, board - 2, w - 16, 2, P.c);
    this.fill(x + 8, board - 2, w - 16, 1, P.b);
    for (let i = x + 10; i < x + w - 10; i++) g.put(i, board - 3, (i - x) % 2 ? P.m : P.c);
    this.fill(x + 5, board - 4, w - 8, 1, P.d);
    // the shroud
    this.slab(x + 3, top, w - 3, body, P.e, P.a, P.b, true);
    // the bracket it's screwed to the case by
    this.fill(x, top - 2, 2, h + 2, P.b);
    this.fill(x, top - 2, 1, h + 2, P.a);
    this.fill(x + 2, top + 2, 1, 3, P.c);
    this.fill(x + 2, top + body - 4, 1, 3, P.c);
    const n = Math.max(1, Math.floor((w - 6) / (2 * r + 3)));
    const pitch = (w - 5) / n;
    for (let i = 1; i < n; i++) {
      // the shroud's cut on the slant between the fans
      const cx = Math.round(x + 3.5 + pitch * i);
      g.line(cx + 2, top + 1, cx - 2, top + body - 2, P.k);
      g.line(cx + 3, top + 1, cx - 1, top + body - 2, P.c);
    }
    for (let i = 0; i < n; i++) {
      this.fan("gpu", Math.round(x + 3.5 + pitch * (i + 0.5)), top + Math.floor(body / 2), r, false, false);
    }
  }

  /** two sticks of memory in their slots, latches either end, a light bar
   *  along the top */
  private drawMemory(x: number, w: number, h: number) {
    const { board, g } = this;
    const part = this.part("ram", x, w, 0.2);
    this.taken.push([x, x + w]);
    const top = board - h;
    this.slab(x + 2, top, w - 4, h - 2, P.c, P.a, P.b);
    // the light bar
    for (let i = 3; i < w - 3; i++) {
      if (i % 5 === 2) continue;
      g.put(x + i, top + 1, P.e);
      part.lamps.push({ i: this.index(x + i, top + 1), at: Math.abs(i / (w - 1) - 0.5) * 2 });
    }
    // the chips, a gap in the middle
    for (let i = 5; i + 4 <= w - 4; i += 5) {
      this.fill(x + i, top + 3, 4, h - 7, P.k);
      this.fill(x + i, top + 3, 4, 1, P.e);
    }
    for (let i = 3; i < w - 3; i++) g.put(x + i, board - 3, i % 2 ? P.m : P.d);
    this.fill(x + Math.round(w * 0.56), board - 3, 1, 1, P.k);
    // the slot and its latches
    this.fill(x, board - 2, w, 2, P.c);
    this.fill(x, board - 2, w, 1, P.b);
    this.fill(x, board - 5, 2, 4, P.a);
    this.fill(x + w - 2, board - 5, 2, 4, P.b);
  }

  /** a solid-state drive stood on its end */
  private drawDisk(x: number, w: number, h: number) {
    const { board, g } = this;
    const part = this.part("ssd", x, w);
    this.taken.push([x, x + w]);
    const top = board - h;
    this.slab(x, top, w, h - 2, P.e, P.a, P.b, true);
    for (const [i, j] of [[2, 2], [w - 3, 2]]) g.put(x + i, top + j, P.b);
    const ly = top + (h > 18 ? 5 : 4);
    this.fill(x + 1, ly - 1, w - 2, 7, P.k);
    this.text("SSD", x + 2, ly, P.m, (i) => part.lamps.push({ i, at: (mod(i, this.stage.cols) - x) / w }));
    if (h > 18) {
      this.fill(x + 3, ly + 8, 7, 1, P.c);
      this.fill(x + 3, ly + 10, 5, 1, P.c);
    }
    const led = this.index(x + w - 3, board - 4);
    this.cells[led] = P.k;
    this.blinkers.push({ cells: [led], on: false, wait: 20, left: 0 });
    this.fill(x + 1, board - 2, w - 2, 2, P.c);
    this.fill(x + 1, board - 2, w - 2, 1, P.b);
  }

  /** a drive that lies flat on the board instead, where there's no height for
   *  it: a stick of chips from its socket to its screw */
  private drawStick(x: number, w: number) {
    const { board, g } = this;
    const part = this.part("ssd", x, w);
    this.taken.push([x, x + w]);
    this.fill(x, board - 4, 4, 4, P.d);
    this.fill(x, board - 4, 4, 1, P.m);
    this.fill(x + 4, board - 2, w - 5, 1, P.b);
    for (const [i, n] of [[5, 5], [11, 6], [18, 6]]) {
      this.fill(x + i, board - 4, n, 2, P.e);
      this.fill(x + i, board - 5, n, 1, P.m);
      for (let j = 0; j < n; j++) part.lamps.push({ i: this.index(x + i + j, board - 5), at: (i + j) / w });
    }
    this.fill(x + w - 3, board - 3, 3, 3, P.b);
    g.put(x + w - 3, board - 3, P.a);
    this.blinkers.push({ cells: [this.index(x + 5, board - 3)], on: false, wait: 20, left: 0 });
  }

  /** the ports at the board's end: a network jack, with its two lights,
   *  over a pair of USB */
  private drawJack(x: number, w: number, h: number) {
    const { board, g } = this;
    const part = this.part("jack", x, w);
    this.taken.push([x, x + w]);
    const top = board - h;
    this.slab(x, top, w, h, P.d, P.a, P.b);
    // the jack: a light in each top corner, its contacts, the latch's notch
    this.fill(x + 3, top + 4, 12, 5, P.k);
    this.fill(x + 6, top + 9, 6, 2, P.k);
    for (let i = 5; i < 14; i += 2) {
      g.put(x + i, top + 5, P.m);
      part.lamps.push({ i: this.index(x + i, top + 5), at: 0.3 }, { i: this.index(x + i, top + 6), at: 0.4 });
    }
    for (const [i, at] of [[3, 0], [4, 0], [5, 0], [12, 0.6], [13, 0.6], [14, 0.6]]) {
      g.put(x + i, top + 2, P.k);
      part.lamps.push({ i: this.index(x + i, top + 2), at });
    }
    this.blinkers.push({ cells: [12, 13, 14].map((i) => this.index(x + i, top + 2)), on: true, wait: 90, left: 0 });
    if (h > 14) {
      for (const i of [2, 10]) {
        this.fill(x + i, top + 13, 6, 4, P.k);
        this.fill(x + i + 1, top + 15, 4, 1, P.b);
        for (let j = 1; j < 5; j++) part.lamps.push({ i: this.index(x + i + j, top + 15), at: 1 });
      }
    }
  }

  /** a wireless card in its slot, its two aerials up */
  private drawRadio(x: number, w: number, h: number) {
    const { board, g } = this;
    this.taken.push([x, x + w]);
    const top = board - 14;
    for (const [i, lean] of [[5, 0], [w - 5, 2]]) {
      const tip = board - h;
      g.line(x + i, top, x + i + lean, tip, P.m);
      g.line(x + i + 1, top, x + i + 1 + lean, tip, P.b);
      this.fill(x + i - 1, top - 2, 4, 2, P.d);
      g.put(x + i - 1, top - 2, P.a);
    }
    this.slab(x, top, w, 11, P.e, P.a, P.b);
    this.slab(x + 3, top + 2, 9, 6, P.d, P.m, P.c);
    this.fill(x + 14, top + 3, 4, 3, P.k);
    this.fill(x + 14, top + 8, 4, 1, P.c);
    for (let i = 2; i < w - 2; i++) g.put(x + i, board - 3, i % 2 ? P.m : P.c);
    this.fill(x, board - 2, w, 2, P.c);
    this.fill(x, board - 2, w, 1, P.b);
  }

  /** an electrolytic capacitor: a can with a stripe down it. Gives the
   *  stripe's pixels, from the bottom up */
  private drawCap(x: number, w: number, h: number) {
    const { board, g } = this;
    const top = board - h;
    this.fill(x, top + 1, w, h - 1, P.e);
    this.fill(x, top + 1, 1, h - 2, P.m);
    this.fill(x + w - 1, top + 1, 1, h - 2, P.b);
    this.fill(x + 1, top, w - 2, 1, P.a);
    this.fill(x + 1, top + 1, w - 2, 1, P.b);
    this.fill(x + 1, board - 1, w - 2, 1, P.k);
    // the crimp near its foot
    if (w > 6) {
      g.put(x, board - 3, P.k);
      g.put(x + w - 1, board - 3, P.k);
    }
    const stripe: number[] = [];
    for (let y = board - (h < 6 ? 2 : 4); y > top + (h < 6 ? 1 : 2); y--) {
      for (let i = w > 6 ? 3 : 2; i > 1; i--) {
        g.put(x + w - i, y, w > 6 && i === 2 && (board - y) % 3 === 0 ? P.b : P.c);
        stripe.push(this.index(x + w - i, y));
      }
    }
    return stripe;
  }

  /** three of them in a row, getting shorter; lit, each fills from its foot
   *  up, one after the other */
  private drawCaps(x: number, w: number, h: number) {
    const part = this.part("caps", x, w);
    this.taken.push([x, x + w]);
    const low = h < 8;
    [h, Math.max(5, Math.round(h * 0.78)), Math.max(5, Math.round(h * 0.56))].forEach((high, k) => {
      const stripe = low ? this.drawCap(x + k * 6, 5, h) : this.drawCap(x + k * 8, 7, high);
      stripe.forEach((i, j) => part.lamps.push({ i, at: (k + j / stripe.length) / 3 }));
    });
  }

  /** the board's debug display: two seven-segment digits */
  private drawDisplay(x: number, h: number) {
    const { board } = this;
    this.part("display", x, 14);
    this.taken.push([x, x + 14]);
    const top = board - h;
    this.slab(x, top, 14, h - 1, P.k, P.m, P.b);
    for (let i = 2; i < 13; i += 3) this.g.put(x + i, board - 1, P.b);
    this.display = { x: x + 2, y: top + 2, code: CODES[0], wait: 160 };
  }

  /** a coil choke: wire wound round a ring */
  private drawCoil(x: number) {
    this.g.stamp(COIL, x, this.board - COIL.length);
  }

  /** a choke in its square case */
  private drawChoke(x: number) {
    this.slab(x, this.board - 5, 7, 4, P.c, P.m, P.b);
    this.fill(x + 1, this.board - 1, 2, 1, P.b);
    this.fill(x + 4, this.board - 1, 2, 1, P.b);
  }

  /** a chip, low on its legs */
  private drawChip(x: number) {
    this.fill(x, this.board - 3, 13, 2, P.e);
    this.fill(x, this.board - 3, 13, 1, P.b);
    for (let i = 0; i < 13; i += 2) this.g.put(x + i, this.board - 1, P.m);
  }

  /** a finned heatsink on the chipset */
  private drawSink(x: number) {
    const y = this.board - 7;
    for (let i = 0; i < 17; i++) this.fill(x + i, y, 1, 5, i % 2 ? P.k : i < 9 ? P.b : P.c);
    for (let i = 0; i < 17; i += 2) this.g.put(x + i, y, P.a);
    this.fill(x, this.board - 3, 17, 2, P.d);
    this.fill(x, this.board - 3, 17, 1, P.m);
    this.fill(x + 2, this.board - 1, 13, 1, P.c);
  }

  /** the clock's coin cell, in its holder */
  private drawCell(x: number) {
    const y = this.board - 4;
    this.fill(x + 1, y, 9, 1, P.a);
    this.fill(x + 1, y + 1, 9, 1, P.b);
    this.fill(x, y + 2, 11, 2, P.e);
    this.fill(x, y + 1, 1, 3, P.m);
    this.fill(x + 10, y + 1, 1, 3, P.c);
  }

  /** a header, its pins up */
  private drawPins(x: number) {
    for (let i = 0; i < 9; i += 2) this.fill(x + i, this.board - 4, 1, 3, P.m);
    this.fill(x, this.board - 2, 9, 2, P.c);
  }

  /* ── what moves ────────────────────────────────────────────────────── */

  pointer(p: Pointer | null) {
    this.p = p;
  }

  active(id: string | null) {
    const part = id ? (PART_OF[id] ?? null) : null;
    if (part === this.on) return;
    this.on = part;
    if (part) this.send(part);
  }

  /** a pulse from `id` along the board to the part next to it on each side —
   *  the power supply's coming down its cables first */
  private send(id: PartId) {
    this.again = AGAIN;
    const feed = id === "psu" ? this.feeds.find((f) => f.from === id && f.to === id) : undefined;
    if (feed) this.pulses.push({ path: feed.path, at: 0, done: () => this.spread(id) });
    else this.spread(id);
  }

  private spread(id: PartId) {
    const from = this.parts.get(id);
    if (!from) return;
    const others = [...this.parts.values()].filter((q) => q !== from);
    const left = others.filter((q) => q.x < from.x).sort((a, b) => b.x - a.x)[0];
    const right = others.filter((q) => q.x > from.x).sort((a, b) => a.x - b.x)[0];
    for (const to of [left, right]) if (to) this.run(from, to);
  }

  /** a pulse through the board from one part to another */
  private run(from: Part, to: Part) {
    const y = this.board + TRACE;
    const n = Math.abs(to.x - from.x);
    const dir = Math.sign(to.x - from.x);
    const path = Array.from({ length: n + 1 }, (_, i) => this.index(from.x + dir * i, y));
    this.pulses.push({ path, at: 0, done: () => (to.bump = 1) });
  }

  tick() {
    this.cells.set(this.still);
    this.stir();
    for (const fan of this.fans) this.paintFan(fan);
    for (const part of this.parts.values()) this.paintPart(part);
    this.blink();
    this.count();
    this.paintPulses();
  }

  /** now and then, a pulse — or another, for a link that's kept hovered */
  private stir() {
    if (this.on) {
      if (--this.again <= 0) this.send(this.on);
      return;
    }
    if (--this.quiet > 0) return;
    this.quiet = lerp(QUIET[0], QUIET[1], this.rnd());
    const feed = this.rnd() < 0.3 ? this.feeds[Math.floor(this.rnd() * this.feeds.length)] : undefined;
    if (feed) {
      const to = this.parts.get(feed.to);
      this.pulses.push({ path: feed.path, at: 0, done: () => to && (to.bump = 1) });
      return;
    }
    const all = [...this.parts.values()].sort((a, b) => a.x - b.x);
    if (all.length < 2) return;
    const i = Math.floor(this.rnd() * (all.length - 1));
    const [a, b] = this.rnd() < 0.5 ? [all[i], all[i + 1]] : [all[i + 1], all[i]];
    this.run(a, b);
  }

  private paintFan(fan: Fan) {
    const { p, cells } = this;
    const near = p ? clamp(1 - (Math.hypot(p.x - fan.cx, p.y - fan.cy) - fan.r) / NEAR, 0, 1) : 0;
    const hover = fan.part !== null && fan.part === this.on;
    const goal = Math.max(IDLE, hover ? BUSY : 0) + near * BLOWN;
    fan.speed += clamp(goal - fan.speed, -COAST, SPIN_UP);
    fan.turn = mod(fan.turn + fan.speed / HZ, 1);
    // the light hurries with the fan
    fan.head = mod(fan.head + (PACE + (fan.speed - IDLE) * 9) / HZ, LEDS);
    for (const { i, a, d } of fan.px) {
      const f = mod((a - fan.turn + d * 0.16) * fan.blades, 1);
      cells[i] = f > 0.52 ? P.k : fan.caged || f < 0.36 ? P.c : P.b;
    }
    const head = Math.floor(fan.head);
    const up = (fan.speed - IDLE) / (BUSY - IDLE);
    if (!fan.always && up < 0.12) return;
    const dim = fan.always ? fan.dim : up < 0.5 ? 2 : up < 0.9 ? 1 : 0;
    // hurried right up, the rest of the ring's lit behind the light too
    const rest = up > 0.9 ? P.y : up > 0.6 ? P.z : 0;
    for (const { i, on } of fan.leds) {
      const behind = Math.min(LEDS, ...on.map((k) => mod(head - k, LEDS)));
      const s = TRAIL[behind + dim] ?? rest;
      if (s) cells[i] = rest && s > rest ? rest : s;
    }
  }

  private paintPart(part: Part) {
    part.glow += ((part.id === this.on ? 1 : 0) - part.glow) * (part.id === this.on ? 0.09 : 0.05);
    part.bump *= 0.955;
    // the last of its lamps come on as it's most of the way up; a pulse
    // coming in only stirs it
    for (const { i, at } of part.lamps) {
      const s = lit(Math.max(part.rest, clamp(part.glow * 1.9 - at * 0.8, 0, 1), part.bump * 0.55 - at * 0.15));
      if (s) this.cells[i] = s;
    }
  }

  /** the activity lights: still for a while, then a flurry */
  private blink() {
    for (const b of this.blinkers) {
      if (--b.wait <= 0) {
        if (b.left <= 0) b.left = 2 * Math.ceil(this.rnd() * 4);
        b.on = !b.on;
        b.left--;
        b.wait = b.left > 0 ? 2 + this.rnd() * 7 : 40 + this.rnd() * 130;
      }
      if (b.on) for (const i of b.cells) this.cells[i] = P.x;
    }
  }

  /** the debug display: a code, changing now and then */
  private count() {
    const d = this.display;
    if (!d) return;
    const part = this.parts.get("display");
    const hot = this.on === "display";
    if (--d.wait <= 0) {
      d.wait = hot ? 4 : 130 + this.rnd() * 170;
      d.code = CODES[Math.floor(this.rnd() * CODES.length)];
    }
    // hovered, it runs through a few and stops on its own
    if (hot && part && part.glow > 0.75) d.code = RESUME;
    else if (hot) d.wait = Math.min(d.wait, 4);
    const s = part && part.glow > 0.35 ? P.w : P.y;
    [...d.code].forEach((ch, k) => {
      for (const seg of HEX[parseInt(ch, 16)]) {
        for (const [i, j] of SEGMENTS[+seg]) this.g.put(d.x + k * 6 + i, d.y + j, s);
      }
    });
  }

  private paintPulses() {
    this.pulses = this.pulses.filter((q) => {
      q.at += PULSE_V;
      const head = Math.floor(q.at);
      PULSE.forEach((s, k) => {
        const i = q.path[head - k];
        if (i !== undefined) this.cells[i] = s;
      });
      if (head < q.path.length + PULSE.length) return true;
      q.done();
      return false;
    });
  }
}

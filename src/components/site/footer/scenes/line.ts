/**
 * The assembly line that makes the things on the desk above. A conveyor
 * comes in at the page's left edge, dips to pass under the footer's words,
 * climbs again and goes out at the right, over the theme bar. Bare plates
 * ride in; a 3D printer in the left gutter builds a body on each, layer by
 * layer; a robot arm in the right one takes the last part off a trolley on
 * the rail overhead, fits it, and the thing comes alight.
 *
 * All of it hangs off one number, how far the belt has run (`run`): what's
 * printed, where the arm is and which trolley's due all follow from where a
 * plate is on the belt. So nothing can drift out of step, and slowing the
 * belt slows the whole line with it.
 *
 * Everything but the belt stands behind it, so what rides along passes in
 * front. What's behind the words is left black.
 */

import { bayer, Grid, lerp, P } from "../../pond/paint";
import { HZ, type Box, type Pointer, type Scene, type Stage } from "../stage";

/* ── what's made ─────────────────────────────────────────────────────── */

type Sprite = readonly string[];
/** a thing off the desk: its body as printed, what's added at the end (at
 *  `at` in the body's own cells; it may stand up above it) and the part the
 *  arm brings for it */
type Kind = {
  link?: string;
  body: Sprite;
  done: readonly { at: readonly [number, number]; art: Sprite }[];
  part: Sprite;
  /** where on the body the part's middle goes */
  fit: readonly [number, number];
};

const FAN_RING: Sprite = [".wxx.", "x...y", "x.v.y", "x...y", ".yyy."];
const KINDS: readonly Kind[] = [
  // a vase, with a flower for it
  {
    link: "projects",
    body: [
      "...aaaab...",
      "....meb....",
      "..aaeeebb..",
      ".aeeeeeecb.",
      "abbbbbbbbbb",
      "aeeeeeeeecb",
      "mbbbbbbbbbb",
      ".meeeeeecb.",
      "..bbbbbbb..",
    ],
    done: [{ at: [3, -4], art: ["..x..", ".xvx.", "..y..", "..b.."] }],
    part: ["..x..", ".xvx.", "..y..", "..b..", ".bb..", "..b.."],
    fit: [5, -2],
  },
  // the PC, its lower fan still to come
  {
    link: "experience",
    body: [
      "aaaaaaaaaam",
      "akkkkkkkkeb",
      "akkbbbkkceb",
      "akbkkkbkkeb",
      "akbkdkbkkeb",
      "akbkkkbkkeb",
      "akkbbbkkkeb",
      "akkbbbkkkeb",
      "akbkkkbkkeb",
      "akbkdkbkkeb",
      "akbkkkbkkeb",
      "akkbbbkkkeb",
      "mbbbbbbbbbb",
    ],
    done: [
      { at: [2, 2], art: FAN_RING },
      { at: [2, 7], art: FAN_RING },
      { at: [8, 2], art: ["x"] },
    ],
    part: ["..aaa..", ".aekeb.", "aekekeb", "akexekb", "aekekeb", ".mekeb.", "..bbb.."],
    fit: [4, 9],
  },
  // a keyboard
  {
    link: "skills",
    body: [
      ".aaaaaaaaaaaaaaaaa.",
      "akkkkkkkkkkkkkkkkkb",
      "akcckcckcckcckccckb",
      "akkkkkkkkkkkkkkkkkb",
      "akccckcckcckcckcckb",
      "akkkkkkkkkkkkkkkkkb",
      "akcckccccccccckcckb",
      "akkkkkkkkkkkkkkkkkb",
      ".bbbbbbbbbbbbbbbbb.",
    ],
    done: [
      { at: [2, 2], art: ["mm.xx.mm.mm.mmm"] },
      { at: [2, 4], art: ["xxx.xx.mm.mm.mm"] },
      { at: [2, 6], art: ["mm.yyyyyyyyy.mm"] },
    ],
    part: [".aaaaa.", "aeeeeeb", "aeexeeb", "meeeeeb", ".bbbbb."],
    fit: [6, 3],
  },
  // the desk lamp, wanting its bulb
  {
    link: "about",
    body: [
      ".....aaaaaaa.",
      "....am....mb.",
      "...aeeb...mb.",
      "..aeeeeb..mb.",
      ".aeeeeecb.mb.",
      "aeeeeeeecbmb.",
      "bbbbbbbbbbmb.",
      "..........mb.",
      "..........mb.",
      "..........mb.",
      "..........mb.",
      ".......aaaaab",
      ".......bbbbbb",
    ],
    done: [
      { at: [0, 6], art: ["xxxxxxxxx"] },
      { at: [2, 7], art: ["vvvvv", ".wvw."] },
    ],
    part: [".mcb.", ".mcb.", "aeeeb", "aexeb", ".mbb."],
    fit: [4, 8],
  },
  // a monitor
  {
    link: "github",
    body: [
      ".aaaaaaaaaaaaaam.",
      "aeeeeeeeeeeeeeeeb",
      "aekkkkkkkkkkkkkeb",
      "aekkkkkkkkkekkkeb",
      "aekkkkkkkkekkkkeb",
      "aekkkkkkkekkkkkeb",
      "aekkkkkkkkkkkkkeb",
      "aekkkkkkkkkkkkkeb",
      "meeeeeeeeeeeeeeeb",
      ".mbbbbbbbbbbbbbc.",
      "......meeec......",
      "......meeec......",
      "....mmmmbbbbb....",
    ],
    done: [
      {
        at: [2, 2],
        art: ["xxxxkyyykwwww", "xxxxkyyykwwww", "xxxxkkkkkwwww", "kkkkkzzzkkkkk", "yyyykzzzkxxxx", "yyyykzzzkxxxx"],
      },
    ],
    part: ["aaaaaaaaaab", "mzzzkyyykzb", "mkkkkyyykzb", "myyykkkkkkb", "bbbbbbbbbbb"],
    fit: [8, 4],
  },
  // the speaker
  {
    link: "linkedin",
    body: [
      ".aaaaaaa.",
      "aeeeeeeeb",
      "mbbbbbbbb",
      "mdkdkdkdb",
      "mkdkdkdkb",
      "mdkkkkkdb",
      "mkkkkkkkb",
      "mdkkkkkdb",
      "mkkkkkkkb",
      "mdkkkkkdb",
      "mkdkdkdkb",
      "meeeeeeeb",
      ".bbbbbbb.",
    ],
    done: [
      { at: [1, 2], art: ["yxxxxxy"] },
      { at: [3, 5], art: ["w..", "xx.", "xxx", "xx.", "y.."] },
    ],
    part: [".aaa.", "aekeb", "akxkb", "mekeb", ".bbb."],
    fit: [4, 7],
  },
  // a cactus, for the pot
  {
    body: [
      "aaaaaaaaaab",
      "meeeeeeeecb",
      ".bbbbbbbbb.",
      ".meeeeeecb.",
      ".meeeeeecb.",
      "..bbbbbbb..",
    ],
    done: [
      {
        at: [1, -7],
        art: ["...xvx...", "...mbd...", "m..mbd..m", "md.mbd.md", "mdbmbdbmd", ".dbmbdbd.", "...mbd..."],
      },
    ],
    part: ["...xvx...", "...mbd...", "m..mbd..m", "md.mbd.md", "mdbmbdbmd", ".dbmbdbd.", "...mbd..."],
    fit: [5, -4],
  },
  // a page, to be stamped
  {
    link: "resume",
    body: [
      "aaaaaaaab..",
      "aeeeeeembb.",
      "aeeeeeembbb",
      "aeeeeeeeeeb",
      "aebbbbbeeeb",
      "aeeeeeeeeeb",
      "aebbbbbbbeb",
      "aeeeeeeeeeb",
      "aebbbbbbeeb",
      "aeeeeeeeeeb",
      "aebbbbeeeeb",
      "aeeeeeeeeeb",
      "mbbbbbbbbbb",
    ],
    done: [
      { at: [2, 2], art: ["wwww"] },
      { at: [2, 6], art: ["xxx"] },
      { at: [6, 9], art: [".x.", "xvx", ".y."] },
    ],
    part: ["..aab..", "..meb..", "..meb..", ".aaaab.", "aeeeeeb", "yyyyyyy"],
    fit: [6, 6],
  },
  // a letter, to be sealed
  {
    link: "email",
    body: [
      "aaaaaaaaaaaaaaaab",
      "aaeeeeeeeeeeeeebb",
      "aeaeeeeeeeeeeebeb",
      "aeeaeeeeeeeeebeeb",
      "aeeeaeeeeeeebeeeb",
      "aeeeeaeeeeebeeeeb",
      "aeeeeeaeeebeeeeeb",
      "aeeeeeeaebeeeeeeb",
      "aeeeeeeebeeeeeeeb",
      "aeeeeeeeeeeeeeeeb",
      "mbbbbbbbbbbbbbbbb",
    ],
    done: [{ at: [6, 5], art: [".xxx.", "xwvxx", "xvxxy", "xxxyy", ".yyy."] }],
    part: [".xxx.", "xwvxx", "xvxxy", "xxxyy", ".yyy."],
    fit: [8, 7],
  },
];

/** a thing on the belt: where its middle was when the belt hadn't run, the
 *  ticks left of a hop, whether the pointer's by it, and how far its rims
 *  have come up in the light (0–8) */
type Item = { from: number; kind: Kind; hop: number; near: boolean; lit: number };
type Spark = { x: number; y: number; vx: number; vy: number; age: number };
type Pose = { x: number; y: number; turn: number };

/* ── how it runs ─────────────────────────────────────────────────────── */

/** columns a second the belt runs; its share of that with the pointer by
 *  it; and when a link's hovered whose thing isn't on the belt yet */
const PACE = 4.2;
const SLOWED = 0.3;
const HURRIED = 1.8;
/** columns from one plate to the next */
const GAP = [54, 66] as const;
/** a plate's half width */
const HALF = 9;
/** the belt, top to underside, and columns per row where it dips and climbs:
 *  gently, or steeper if that's what it takes to stay clear of the words */
const DEEP = 5;
const SLOPE = [3, 5] as const;
/** columns from one of the belt's rollers to the next, and of its cleats */
const ROLLER = 18;
const CLEAT = 12;
/** a hop: ticks, rows */
const HOP = 14;
const HOP_UP = 3;
/** the arm's two lengths */
const UPPER = 18;
const FORE = 18;
/** what the arm's doing by how far (columns) a plate is from where it's
 *  finished: reach for the part, take it, carry it over, lower it on, hold
 *  it there, and back */
const REACH = -33;
const TAKE = -22;
const CARRY = -20;
const LOWER = -5;
const HELD = 4;
const BACK = 15;

/** a thing hovered from the footer's links: its greys in the light */
const LIT: Record<number, number> = { [P.a]: P.v, [P.m]: P.w, [P.b]: P.x, [P.d]: P.y, [P.c]: P.y };
const HALF_LIT: Record<number, number> = { [P.a]: P.x, [P.m]: P.y, [P.b]: P.z, [P.d]: P.z };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const ease = (t: number) => {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
};
const code = (l: string) => (l in P ? P[l as keyof typeof P] : 0);

export class Line implements Scene {
  readonly cells: Uint8Array;
  private readonly g: Grid;
  private readonly still: Uint8Array;
  /** the belt's top, by column */
  private readonly level: Int16Array;
  private readonly low: number;
  /** the overhead rail's top row: the scene's top edge, which the lotus's
   *  bowl stands on */
  private readonly rail = 0;
  /** how far down the rail's trolleys let their parts hang, over the words */
  private readonly hang: number;
  /** the printer's frame, its middle, and how far either side it prints */
  private readonly printer: {
    x0: number;
    x1: number;
    mid: number;
    reach: number;
    top: number;
    spool: [number, number];
  };
  /** where things are finished, the arm's shoulder, the trolleys' stop */
  private readonly work: number;
  private readonly shoulder: { x: number; y: number };
  private readonly stop: number;
  /** only where a gutter has the room: a press for the plates on the left,
   *  a last check on the right */
  private readonly press: { x: number; top: number } | null;
  private readonly check: { x0: number; x1: number; top: number } | null;
  private readonly lamps: { x: number; y: number };

  private t = 0;
  private run = 0;
  private pace = PACE;
  private items: Item[] = [];
  private bag: Kind[] = [];
  private gap = 0;
  private sparks: Spark[] = [];
  private beam: number;
  private head: number;
  private p: Pointer | null = null;
  private called: Kind | null = null;
  /** how far the arm's leant from where it rests, toward the pointer */
  private lean = { x: 0, y: 0 };

  constructor(
    readonly stage: Stage,
    readonly rnd: () => number,
  ) {
    const { cols, rows, textL, textR, textTop, barTop, words } = stage;
    this.cells = new Uint8Array(cols * rows);
    this.g = new Grid(cols, rows, this.cells);

    // the © and the theme bar stand at the page's foot: the belt goes over
    // them, and down to the foot itself in between
    const foot = words.filter((b) => b.y1 > barTop);
    const span = (bs: Box[], none: Box): Box =>
      bs.length
        ? {
            x0: Math.min(...bs.map((b) => b.x0)),
            y0: Math.min(...bs.map((b) => b.y0)),
            x1: Math.max(...bs.map((b) => b.x1)),
            y1: Math.max(...bs.map((b) => b.y1)),
          }
        : none;
    const copy = span(foot.filter((b) => b.x1 < cols / 2), { x0: 6, y0: barTop + 4, x1: 42, y1: rows - 4 });
    const bar = span(foot.filter((b) => b.x0 > cols / 2), { x0: cols - 36, y0: barTop, x1: cols - 3, y1: rows - 3 });
    this.low = rows - DEEP - 2;
    const left = Math.min(this.low, copy.y0 - 8);
    const right = Math.min(this.low, bar.y0 - DEEP);

    const roomR = cols - textR;
    this.work = Math.round(textR + 3 + clamp((roomR - 22) * 0.2, 0, 16));
    this.stop = this.work - 3;
    const down = Math.max(copy.x1 + 3, textL - 2);
    const up = Math.min(bar.x0 + 2, this.work - 9);
    // a thing on the belt stands about 12 rows up from it, and 6 columns out
    const climb = words
      .filter((b) => b.y1 <= barTop && b.x0 > cols / 2 && b.x1 + 6 < up && b.y1 + 12 > right)
      .reduce((n, b) => Math.min(n, (up - b.x1 - 6) / (b.y1 + 12 - right)), SLOPE[1] as number);
    this.level = Int16Array.from({ length: cols }, (_, x) =>
      Math.round(
        x < cols / 2
          ? Math.min(this.low, left + Math.max(0, x - down) / SLOPE[1])
          : Math.min(this.low, right + Math.max(0, up - x) / Math.max(climb, SLOPE[0])),
      ),
    );

    this.hang = Math.max(2, textTop - 21);
    const wide = Math.round(clamp(textL - 4, 18, 30));
    const x0 = clamp(Math.round((textL - wide) * 0.72), 2, Math.max(2, textL - 4 - wide));
    const top = this.hang + 21;
    // the spool hangs off the frame's side, as on the desk's printer, or
    // inside it where there's no room
    const spool: [number, number] = x0 >= 10 ? [x0 - 6, top + 9] : [x0 + wide / 2, top + 9];
    this.printer = { x0, x1: x0 + wide, mid: x0 + wide / 2, reach: wide / 2 - 2, top, spool };
    this.beam = top + 18;
    this.head = this.printer.mid;
    this.shoulder = { x: this.work + 9 + Math.round(clamp((roomR - 22) * 0.1, 0, 4)), y: right - 19 };
    this.press = x0 > 46 ? { x: Math.round(x0 * 0.4), top: top + 4 } : null;
    const at = this.shoulder.x + 26;
    this.check = cols - at > 40 ? { x0: at, x1: at + 26, top: top + 6 } : null;
    this.lamps = { x: this.check ? this.check.x1 : Math.min(cols - 4, this.shoulder.x + 14), y: top - 1 };

    this.bake();
    this.still = this.cells.slice();
    this.fill();
  }

  /** the line already running: plates all along it, spaced so that when it's
   *  first shown (and for good, under reduced motion) one's being printed
   *  and another finished */
  private fill() {
    const last = this.work - 15;
    const first = this.printer.mid - 15;
    const n = Math.max(1, Math.round((last - first) / 60));
    const each = (last - first) / n;
    for (let x = last; x > -HALF; x -= each) this.add(Math.round(x));
    for (let x = last + each; x < this.stage.cols + HALF; x += each)
      this.items.unshift({ ...this.make(), from: Math.round(x) });
  }

  private make(): Item {
    if (!this.bag.length) {
      this.bag = [...KINDS];
      for (let i = this.bag.length - 1; i > 0; i--) {
        const j = Math.floor(this.rnd() * (i + 1));
        [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
      }
      // never the same thing twice running, over the join of two bags
      const prev = this.items[this.items.length - 1]?.kind;
      if (this.bag[this.bag.length - 1] === prev) this.bag.unshift(this.bag.pop()!);
    }
    return { from: 0, kind: this.bag.pop()!, hop: 0, near: false, lit: 0 };
  }

  private add(from: number) {
    this.items.push({ ...this.make(), from });
    this.gap = Math.round(lerp(GAP[0], GAP[1], this.rnd()));
  }

  pointer(p: Pointer | null) {
    this.p = p;
  }

  active(id: string | null) {
    const kind = id ? (KINDS.find((k) => k.link === id) ?? null) : null;
    if (kind === this.called) return;
    this.called = kind;
    if (kind) for (const it of this.items) if (it.kind === kind && this.made(it)) it.hop = HOP;
  }

  /** on the belt, in sight, and printed far enough to tell what it is */
  private made(it: Item) {
    return this.printed(it) >= 0.5 && this.x(it) < this.stage.cols;
  }

  /** what's called for but isn't on the belt is the next thing printed */
  private order() {
    const kind = this.called;
    if (!kind || this.items.some((it) => it.kind === kind && this.made(it))) return false;
    const next = this.items.find((it) => this.printed(it) < 0.5);
    if (next) next.kind = kind;
    return true;
  }

  private x(it: Item) {
    return it.from + this.run;
  }
  /** how much of a thing's body is printed, 0–1 */
  private printed(it: Item) {
    const { mid, reach } = this.printer;
    return clamp((this.x(it) - (mid - reach)) / (reach * 2), 0, 1);
  }
  private levelAt(x: number) {
    return this.level[clamp(Math.round(x), 0, this.stage.cols - 1)];
  }

  tick() {
    this.t++;
    const { cols } = this.stage;
    const p = this.p;
    const by = p !== null && Math.abs(p.y - (this.levelAt(p.x) - 5)) < 13;
    const waiting = this.order();
    const pace = PACE * (waiting ? HURRIED : by ? SLOWED : 1);
    this.pace += (pace - this.pace) * 0.07;
    this.run += this.pace / HZ;

    if (this.x(this.items[0]) > cols + HALF + 2) this.items.shift();
    const last = this.items[this.items.length - 1];
    if (this.x(last) > this.gap - HALF - 2) this.add(last.from - this.gap);
    for (const it of this.items) {
      const near = by && Math.abs(p!.x - this.x(it)) < HALF + 1;
      if (near && !it.near && !it.hop) it.hop = HOP;
      it.near = near;
      if (it.hop) it.hop--;
      it.lit = clamp(it.lit + (it.kind === this.called ? 1 : -1), 0, 8);
    }

    // idle, the arm leans toward the pointer
    const at = p && p.x > this.work - 20 ? p : null;
    const leanX = at ? clamp((at.x - this.work) * 0.3, -5, 4) : 0;
    const leanY = at ? clamp((at.y - this.shoulder.y + 13) * 0.2, -5, 4) : 0;
    this.lean.x += (leanX - this.lean.x) * 0.06;
    this.lean.y += (leanY - this.lean.y) * 0.06;

    this.cells.set(this.still);
    this.drawBelt();
    this.drawSpool();
    if (this.press) this.drawPress(this.press);
    for (const it of this.items) this.drawTrolley(it);
    const job = this.items.find((it) => this.x(it) > this.work + REACH && this.x(it) < this.work + BACK) ?? null;
    const pose = this.pose(job);
    this.drawArm(pose);
    this.drawBeam();
    if (waiting) this.drawOrder();
    for (const it of this.items) this.drawItem(it);
    this.drawHead();
    this.drawTool(pose, job);
    if (this.check) this.drawCheck(this.check);
    this.drawLamps(job);
    this.drawSparks();
  }

  /* ── the parts that stand still ────────────────────────────────────── */

  /** a dark box with its lit rim along the top and left */
  private box(x0: number, y0: number, x1: number, y1: number, fill: number = P.e) {
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++)
        this.g.put(x, y, y === y0 || x === x0 ? P.a : y === y1 - 1 || x === x1 - 1 ? P.b : fill);
  }

  /** an upright, three across */
  private post(x: number, y0: number, y1: number) {
    for (let y = y0; y < y1; y++) {
      this.g.put(x, y, P.m);
      this.g.put(x + 1, y, P.e);
      this.g.put(x + 2, y, P.c);
    }
  }

  private disc(cx: number, cy: number, r: number, fill: number, rim = true) {
    for (let y = Math.floor(cy - r); y <= cy + r; y++)
      for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const d = Math.hypot(dx, dy);
        if (d > r + 0.3) continue;
        this.g.put(x, y, rim && d > r - 0.8 ? (dx + dy * 1.4 < 0.5 ? P.a : P.b) : fill);
      }
  }

  private bake() {
    const { g, stage, rail, printer: pr, shoulder: s } = this;
    const { cols, rows, words } = stage;

    // the rail: an I-beam the width of the page, jointed here and there
    for (let x = 0; x < cols; x++) {
      const joint = (x - pr.x0) % 58 === 0;
      g.put(x, rail, P.m);
      g.put(x, rail + 1, joint ? P.k : P.e);
      g.put(x, rail + 2, P.c);
    }

    // the printer: two uprights holding up the rail, tied across at its
    // top, and a rod inside each for the beam to climb
    const floor = (x: number) => this.levelAt(x + 1);
    const foot = (x: number) => {
      for (let i = -1; i < 4; i++) g.put(x + i, floor(x) - 1, i < 1 ? P.m : P.b);
    };
    const frame = (x0: number, x1: number, top: number) => {
      for (const x of [x0, x1 - 3]) {
        this.post(x, rail + 3, floor(x));
        foot(x);
        for (let i = -1; i < 4; i++) g.put(x + i, rail + 3, P.b);
      }
      this.box(x0, top, x1, top + 4);
    };
    frame(pr.x0, pr.x1, pr.top);
    for (const x of [pr.x0 + 4, pr.x1 - 5])
      for (let y = pr.top + 4; y < floor(x) - 1; y++) g.put(x, y, y % 3 ? P.c : P.e);
    const [sx, sy] = pr.spool;
    if (sx < pr.x0) g.line(pr.x0, pr.top + 2, sx, sy, P.b);
    else for (const x of [sx - 1, sx]) g.line(x, pr.top + 4, x, sy, P.c);

    // the press: a heavy head on two posts of its own
    if (this.press) {
      const { x, top } = this.press;
      for (const px of [x - 12, x + 9]) {
        this.post(px, top + 8, floor(px));
        foot(px);
      }
      this.box(x - 13, top, x + 13, top + 11);
      for (let i = -9; i < 10; i += 3) g.put(x + i, top + 8, P.c);
      this.box(x - 5, top - 4, x + 5, top + 1);
      this.box(x - 3, top + 10, x + 4, top + 14, P.k);
    }

    // the arm's pedestal, behind the belt, and the turret on it
    const seat = floor(s.x);
    for (let y = s.y + 4; y < seat; y++) {
      const half = y > seat - 4 ? 7 : 5;
      for (let i = -half; i <= half; i++)
        g.put(s.x + i, y, i === -half ? P.a : i === half ? P.b : i < -half + 3 ? P.c : i > half - 3 ? P.k : P.e);
    }
    for (let i = -7; i <= 7; i++) g.put(s.x + i, seat - 4, i < 3 ? P.a : P.m);
    for (let i = -5; i <= 5; i++) g.put(s.x + i, s.y + 9, P.k);

    // the other end of the rail: the check's frame, or a post
    if (this.check) {
      const { x0, x1, top } = this.check;
      frame(x0, x1, top);
      this.box(x0 + 7, top + 3, x1 - 7, top + 9, P.k);
    } else {
      const x = this.lamps.x - 1;
      this.post(x, rail + 3, floor(x));
      for (let i = -1; i < 4; i++) g.put(x + i, rail + 3, P.b);
    }
    // the lamps on it, unlit
    for (let i = 0; i < 3; i++) {
      const y = this.lamps.y + i * 4;
      for (let j = 0; j < 3; j++) for (let k = -2; k < 3; k++) g.put(this.lamps.x + k, y + j, k < -1 || !j ? P.b : P.e);
    }

    // the belt: its side, and legs to the floor where nothing's written
    for (let x = 0; x < cols; x++) {
      const y = this.level[x];
      g.put(x, y, P.m);
      g.put(x, y + 1, P.k);
      g.put(x, y + 2, P.b);
      g.put(x, y + 3, P.e);
      g.put(x, y + 4, P.k);
    }
    for (let x = 2; x < cols - 3; x += 1) {
      const taken = words.some((b) => b.y1 > stage.barTop && x + 5 > b.x0 && x - 3 < b.x1);
      if (taken || (x !== 2 && x % 47 !== 0)) continue;
      const y = this.level[x] + DEEP;
      this.post(x, y, rows);
      for (let i = -1; i < 4; i++) g.put(x + i, rows - 1, i < 1 ? P.m : P.b);
    }
  }

  /* ── the parts that move ───────────────────────────────────────────── */

  private drawBelt() {
    const { g, stage } = this;
    const run = Math.floor(this.run);
    for (let x = ((run % CLEAT) + CLEAT) % CLEAT; x < stage.cols; x += CLEAT) g.put(x, this.level[x], P.c);
    // the rollers turn with it: a glint going round each
    const turn = Math.floor(this.run / 1.5) % 4;
    for (let x = 9; x < stage.cols; x += ROLLER) {
      const y = this.level[x] + 3;
      for (const [i, j, at] of ROUND) g.put(x + i, y + j, at === turn ? P.a : P.c);
      g.put(x, y, P.k);
    }
  }

  private drawSpool() {
    const { g, printer: pr } = this;
    const [x, y] = pr.spool;
    this.disc(x, y, 4, P.k);
    // it pays out as the printer uses it
    const used = this.items.reduce((n, it) => n + this.printed(it), 0) + this.run / 90;
    const a = used * 5;
    for (const q of [0, Math.PI]) g.line(x, y, x + Math.cos(a + q) * 2.4, y + Math.sin(a + q) * 2.4, P.b);
    g.put(x, y, P.a);
  }

  private drawPress({ x, top }: { x: number; top: number }) {
    const { g } = this;
    const bed = this.levelAt(x);
    // down as a slab comes under it, a moment there, and slowly back up
    let down = 0;
    for (const it of this.items) {
      const s = this.x(it) - x;
      if (s > -7 && s < 12) down = s < 0 ? ease((s + 7) / 7) ** 2 : 1 - ease((s - 1) / 11);
    }
    const y = Math.round(lerp(top + 18, bed - 5, down));
    for (let j = top + 14; j < y; j++) {
      g.put(x - 1, j, P.m);
      g.put(x, j, P.e);
      g.put(x + 1, j, P.b);
    }
    this.box(x - 9, y, x + 10, y + 4);
  }

  private trolleyAt(it: Item) {
    const s = this.x(it) - this.work;
    const roll = (d: number) => (d > 8 ? 2 * d - 8 : (d * d) / 8);
    return s < TAKE ? this.stop - roll(TAKE - s) : s < CARRY ? this.stop : this.stop + roll(s - CARRY);
  }

  /** how far a hanging part swings */
  private sway(it: Item) {
    const moving = Math.abs(this.trolleyAt(it) - this.stop) > 2 ? 1 : 0;
    return Math.round(Math.sin(this.t * 0.06 + it.from) * 0.9 * moving);
  }

  private drawTrolley(it: Item) {
    const x = Math.round(this.trolleyAt(it));
    if (x < -8 || x > this.stage.cols + 8) return;
    const { g, rail, hang } = this;
    for (const i of [-3, 2]) {
      g.put(x + i, rail + 1, P.a);
      g.put(x + i + 1, rail + 1, P.b);
      g.put(x + i, rail + 2, P.b);
      g.put(x + i + 1, rail + 2, P.b);
    }
    for (let i = -5; i <= 5; i++) {
      g.put(x + i, rail + 3, i === 5 ? P.b : P.a);
      g.put(x + i, rail + 4, i === -5 ? P.m : i === 5 ? P.b : P.e);
      if (Math.abs(i) < 5) g.put(x + i, rail + 5, P.b);
    }
    const sway = this.sway(it);
    for (let y = rail + 6; y < hang + 7; y++) g.put(x, y, P.b);
    g.put(x + sway, hang + 7, P.b);
    for (let i = -2; i <= 2; i++) g.put(x + sway + i, hang + 8, i < 1 ? P.m : P.b);
    if (this.x(it) - this.work < TAKE + 1) {
      const part = it.kind.part;
      g.stamp(part, x + sway - (part[0].length >> 1), hang + 9);
    }
  }

  /** where the arm's wrist is, and which way its tool points (radians: down
   *  is a quarter turn, left a half) */
  private pose(it: Item | null): Pose {
    const { work, stop, hang, shoulder: sh } = this;
    // held out over the belt, or folded in where the gutter's narrow
    const { cols, textR } = this.stage;
    const high = cols - textR < 34 ? 6 : 13;
    const rest: Pose = {
      x: work + 1 + Math.sin(this.t * 0.021) * 1.5 + this.lean.x,
      y: sh.y - high + Math.sin(this.t * 0.034) * 1.5 + this.lean.y,
      turn: Math.PI * (high > 6 ? 0.62 : 0.54),
    };
    if (!it) return rest;
    const s = this.x(it) - work;
    const part = it.kind.part;
    const pick: Pose = { x: stop + part[0].length / 2 + 6, y: hang + 9 + part.length / 2, turn: Math.PI };
    const [fx, fy] = this.fitAt(it);
    const put: Pose = { x: fx, y: fy - part.length / 2 - 6, turn: Math.PI / 2 };
    const mix = (a: Pose, b: Pose, t: number): Pose => ({
      x: lerp(a.x, b.x, ease(t)),
      y: lerp(a.y, b.y, ease(t)),
      turn: lerp(a.turn, b.turn, ease(t)),
    });
    if (s < TAKE) return mix(rest, pick, (s - REACH) / (TAKE - REACH));
    if (s < CARRY) return pick;
    const above = { ...put, y: put.y - 5 };
    if (s < LOWER) {
      // over by way of its own shoulder, tool down early, to keep the part
      // off the end of the words beside it
      const t = (s - CARRY) / (LOWER - CARRY);
      const via = { x: stop + 11, y: 30, turn: Math.PI / 2 };
      const c = mix(mix(pick, via, t), mix(via, above, t), t);
      return { ...c, turn: lerp(pick.turn, put.turn, ease(t * 1.8)) };
    }
    if (s < 0) return mix(above, put, (s - LOWER) / -LOWER);
    if (s < HELD) return put;
    return mix(put, rest, (s - HELD) / (BACK - HELD));
  }

  /** where a thing's last part goes on */
  private fitAt(it: Item): [number, number] {
    const { body, fit } = it.kind;
    const x = Math.floor(it.from + Math.floor(this.run));
    return [x - (body[0].length >> 1) + fit[0], this.levelAt(x) - 1 - body.length + fit[1]];
  }

  /** a limb: a dark bar, round at both ends, lit along its upper left */
  private limb(x0: number, y0: number, x1: number, y1: number, r: number) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len2 = dx * dx + dy * dy || 1;
    for (let y = Math.floor(Math.min(y0, y1) - r); y <= Math.max(y0, y1) + r; y++)
      for (let x = Math.floor(Math.min(x0, x1) - r); x <= Math.max(x0, x1) + r; x++) {
        const t = clamp(((x - x0) * dx + (y - y0) * dy) / len2, 0, 1);
        const ox = x - x0 - dx * t;
        const oy = y - y0 - dy * t;
        const d = Math.hypot(ox, oy);
        if (d > r) continue;
        const facing = -(ox * 0.65 + oy * 0.76) / (d || 1);
        this.g.put(x, y, d > r - 1 ? (facing > 0.1 ? P.a : P.b) : P.e);
      }
  }

  private drawArm({ x, y }: Pose) {
    const s = this.shoulder;
    let dx = x - s.x;
    let dy = y - s.y;
    let d = Math.hypot(dx, dy) || 1;
    const most = UPPER + FORE - 0.5;
    if (d > most) {
      dx *= most / d;
      dy *= most / d;
      d = most;
    }
    // the elbow, always out to the right and up
    const along = (UPPER * UPPER - FORE * FORE + d * d) / (2 * d);
    const out = Math.sqrt(Math.max(0, UPPER * UPPER - along * along));
    const ex = s.x + (dx * along - dy * out) / d;
    const ey = s.y + (dy * along + dx * out) / d;
    this.limb(s.x, s.y, ex, ey, 3);
    this.limb(ex, ey, s.x + dx, s.y + dy, 2.3);
    this.disc(s.x, s.y, 5, P.e);
    this.disc(s.x, s.y, 1.5, P.k, false);
    this.disc(Math.round(ex), Math.round(ey), 3, P.k);
    this.g.put(ex, ey, P.m);
  }

  private drawTool({ x, y, turn }: Pose, it: Item | null) {
    const { g } = this;
    const ax = Math.cos(turn);
    const ay = Math.sin(turn);
    const s = it ? this.x(it) - this.work : 99;
    // its fingers open to take the part and to let it go
    const hold = it && s > TAKE && s < 0;
    const w = hold ? 2 : 3;
    this.disc(Math.round(x), Math.round(y), 2, P.k);
    g.line(x + ax * 2, y + ay * 2, x + ax * 4, y + ay * 4, P.m);
    g.line(x + ax * 4 - ay * w, y + ay * 4 + ax * w, x + ax * 4 + ay * w, y + ay * 4 - ax * w, P.a);
    for (const q of [-w, w]) {
      const fx = x + ay * q;
      const fy = y - ax * q;
      g.line(fx + ax * 4, fy + ay * 4, fx + ax * 6, fy + ay * 6, q < 0 ? P.b : P.a);
    }
    if (!it) return;
    const part = it.kind.part;
    const half = lerp(part.length, part[0].length, Math.abs(ax)) / 2;
    if (s >= TAKE + 1 && s < 0)
      g.stamp(part, Math.round(x + ax * (6 + half) - part[0].length / 2), Math.round(y + ay * (6 + half) - part.length / 2));
    // a few sparks as it goes on
    if (s >= 0 && s < HELD - 1 && this.t % 3 === 0) {
      const [fx, fy] = this.fitAt(it);
      this.sparks.push({ x: fx, y: fy - 1, vx: (this.rnd() - 0.5) * 0.9, vy: -0.35 - this.rnd() * 0.4, age: 0 });
    }
  }

  private drawSparks() {
    this.sparks = this.sparks.filter((s) => s.age < 22);
    for (const s of this.sparks) {
      s.age++;
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.05;
      this.g.put(s.x, s.y, s.age < 6 ? P.v : s.age < 12 ? P.x : s.age < 17 ? P.y : P.z);
    }
  }

  /** the thing under the printer's nozzle, if there's one */
  private printing() {
    return this.items.find((it) => {
      const p = this.printed(it);
      return p > 0 && p < 1;
    });
  }

  private drawBeam() {
    const { g, printer: pr } = this;
    const it = this.printing();
    let y = pr.top + 19;
    let x = pr.mid + Math.sin(this.t * 0.02) * 2;
    if (it) {
      const at = this.x(it);
      const half = it.kind.body[0].length / 2 - 1;
      y = this.levelAt(at) - 2 - Math.floor(this.printed(it) * it.kind.body.length) - 7;
      x = clamp(at + Math.sin(this.t * 0.13) * half, pr.x0 + 7, pr.x1 - 8);
    }
    this.beam += (y - this.beam) * 0.12;
    this.head += (x - this.head) * 0.3;
    const by = Math.round(this.beam) + 2;
    for (let i = pr.x0 + 3; i < pr.x1 - 3; i++) {
      g.put(i, by, P.m);
      g.put(i, by + 1, P.c);
    }
    for (const i of [pr.x0 + 3, pr.x1 - 6]) this.box(i, by - 1, i + 3, by + 3);
    // the filament, from the spool to the head
    const [sx, sy] = pr.spool;
    const hx = Math.round(this.head);
    g.line(sx < pr.x0 ? sx + 3 : sx, sy + (sx < pr.x0 ? -3 : 4), hx, by - 3, P.d);
  }

  private drawHead() {
    const { g } = this;
    const x = Math.round(this.head);
    const y = Math.round(this.beam);
    g.stamp(["aaaaaab", "aeeeeeb", "aekkkeb", "meeeeeb", ".bbbbb.", "..mbb..", "...b..."], x - 3, y);
    const it = this.printing();
    if (it) g.put(x, y + 6, P.v);
    // how far along it is, on the printer's own front
    const { x0, x1, top } = this.printer;
    const n = x1 - x0 - 8;
    const done = it ? this.printed(it) * n : 0;
    for (let i = 0; i < n; i++) g.put(x0 + 4 + i, top + 2, i < done ? (i > done - 2 ? P.w : P.y) : P.k);
  }

  /** what's called for, traced over the printer's bed till there's a plate
   *  there to print it on */
  private drawOrder() {
    const it = this.printing();
    if (!this.called || it?.kind === this.called) return;
    const { body, done } = this.called;
    const h = body.length;
    const x0 = Math.round(this.printer.mid) - (body[0].length >> 1);
    const y0 = this.levelAt(this.printer.mid) - 1 - h;
    const scan = h - 1 - (Math.floor(this.t / 3) % (h + 6));
    const empty = (i: number, j: number) => !code(body[j]?.[i] ?? ".");
    for (let j = 0; j < h; j++)
      for (let i = 0; i < body[0].length; i++) {
        if (empty(i, j) || !(empty(i - 1, j) || empty(i + 1, j) || empty(i, j - 1) || empty(i, j + 1))) continue;
        this.g.put(x0 + i, y0 + j, j === scan ? P.w : j === scan + 1 ? P.x : P.y);
      }
    for (const { at, art } of done)
      art.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) if (code(row[i])) this.g.put(x0 + at[0] + i, y0 + at[1] + j, P.z);
      });
  }

  private drawItem(it: Item) {
    const { g, stage } = this;
    const mid = it.from + Math.floor(this.run);
    if (mid < -HALF * 2 || mid > stage.cols + HALF * 2) return;

    // its plate — a raw slab until the press has been at it
    const raw = this.press && this.x(it) < this.press.x;
    const wide = raw ? 6 : HALF;
    for (let i = -wide; i <= wide; i++) {
      const y = this.levelAt(mid + i) - 1;
      const rim = i === -wide ? P.a : i === wide ? P.b : 0;
      if (raw) for (let j = 1; j < 4; j++) g.put(mid + i, y - j, rim || (j === 3 ? P.a : P.e));
      g.put(mid + i, y, raw ? rim || P.b : i < 0 ? P.m : P.b);
    }

    const p = this.printed(it);
    if (!p) return;
    const { body, done } = it.kind;
    const h = body.length;
    const w = body[0].length;
    const left = mid - (w >> 1);
    const up = it.hop ? Math.round(Math.sin((1 - it.hop / HOP) * Math.PI) * HOP_UP) : 0;
    const from = p < 1 ? h - Math.floor(p * h) : 0;
    const shine = it.lit > 4 ? LIT : it.lit > 1 ? HALF_LIT : null;
    // each column stands on the belt where it is, so things lean with it
    // as it climbs
    const cell = (i: number, j: number, s: number) => {
      const x = left + i;
      g.put(x, this.levelAt(x) - 1 - h + j - up, s);
    };
    for (let j = from; j < h; j++)
      for (let i = 0; i < w; i++) {
        const s = code(body[j][i]);
        if (!s) continue;
        // the layer going down is still hot, the one under it cooling
        const deep = p < 1 ? j - from : 2;
        if (deep === 0) cell(i, j, Math.abs(left + i - this.head) < 3 ? P.w : P.y);
        else cell(i, j, deep === 1 ? P.z : (shine?.[s] ?? s));
      }

    // finished, or called for: its light comes on, with a flicker
    const s = this.x(it) - this.work;
    const on = s > 3 || (s > 0 && Math.floor(s * 4) % 3 !== 0) || (p === 1 && it.lit > 2);
    if (!on) return;
    for (const { at, art } of done)
      art.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
          const c = code(row[i]);
          if (c) cell(at[0] + i, at[1] + j, shine?.[c] ?? c);
        }
      });
  }

  /** the last check: an eye that looks each thing over with a line of light */
  private drawCheck({ x0, x1, top }: { x0: number; x1: number; top: number }) {
    const { g } = this;
    const mid = (x0 + x1) >> 1;
    const it = this.items.find((i) => Math.abs(this.x(i) - mid) < HALF + 1);
    this.disc(mid, top + 6, 2, it ? P.x : P.b, false);
    g.put(mid - 1, top + 5, it ? P.v : P.m);
    if (!it) return;
    const bed = this.levelAt(mid) - 1;
    for (let y = top + 9; y < bed; y++) if (!g.at(mid, y) && bayer(mid, y + (this.t >> 2)) > 0.45) g.put(mid, y, P.z);
  }

  /** the lamps on the post: the bottom one while it's running, the middle one
   *  as the arm brings a part over, the top one as the thing's finished */
  private drawLamps(job: Item | null) {
    const { x, y } = this.lamps;
    const s = job ? this.x(job) - this.work : -99;
    const which = s >= 0 ? 0 : s > TAKE ? 1 : 2;
    const [upper, lower] = which ? [P.y, P.z] : [P.v, P.x];
    for (let k = -1; k < 3; k++) {
      this.g.put(x + k, y + which * 4 + 1, upper);
      this.g.put(x + k, y + which * 4 + 2, lower);
    }
  }
}

/** the eight cells round a roller's middle, and which quarter each is in */
const ROUND = [
  [-1, -1, 0],
  [0, -1, 0],
  [1, -1, 1],
  [1, 0, 1],
  [1, 1, 2],
  [0, 1, 2],
  [-1, 1, 3],
  [-1, 0, 3],
] as const;

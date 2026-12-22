import { sprite } from "../objects";
import type { Candidate, FxPiece } from "../objects2";
import { noise } from "../raster";

/** the Eiffel Tower at night: the arch between its feet is the A's hole, its
 *  first deck the crossbar. X-bracing runs down both legs, dark between the
 *  pale edges; the beacon on the tip and the lamps along the two decks are in
 *  the light */
const TOWER = [
  // the beacon, and the cabin under it
  "........vw........",
  "........xy........",
  ".......HHGm.......",
  ".......SeeS.......",
  // the spire
  "........Hm........",
  "........Hm........",
  ".......HeeS.......",
  ".......HGmS.......",
  ".......HeeS.......",
  // the second deck, and the legs down from it
  ".....HHHHGGGm.....",
  ".....SxxSSxxb.....",
  "......HG..GS......",
  ".....HeG..GeS.....",
  "....HeG....GeS....",
  // the first deck
  "..HHHHHHHGGGGGGm..",
  "..SxxSxxSSxxSxxb..",
  // the arch and the braced legs
  "...HmHHHHGGGGmS...",
  "..HGeGH....GmemS..",
  ".HeGeH......GemeS.",
  ".HGeGH......GmemS.",
  "HeGeH........GemeS",
  "HGeGH........GmemS",
  // the stone footings
  "HHHHHG......HHHGGm",
  "SSSSSb......SSSSSb",
];

/** one drawing of an effect: pixels by "x,y" from the tower's top-left */
type Cells = Map<string, string>;

/** pixels as a piece, cut to the box they fill */
function piece(kind: string, cells: Cells, more: Partial<FxPiece> = {}): FxPiece {
  const at = [...cells].map(([key, ink]) => ({ x: +key.split(",")[0], y: +key.split(",")[1], ink }));
  const x0 = Math.min(...at.map((p) => p.x));
  const y0 = Math.min(...at.map((p) => p.y));
  const w = Math.max(...at.map((p) => p.x)) - x0 + 1;
  const h = Math.max(...at.map((p) => p.y)) - y0 + 1;
  const grid = Array.from({ length: h }, () => Array<string>(w).fill("."));
  for (const p of at) grid[p.y - y0][p.x - x0] = p.ink;
  return { kind, ...sprite(grid.map((r) => r.join(""))), x: x0, y: y0, ...more };
}

/** when a piece comes on, and for how long, ms */
const clock = (at: number, ms: number) => ({ vars: { "--at": `${at}ms`, "--for": `${ms}ms` } });

/** the tower's own pixels, top to bottom */
const IRON = TOWER.flatMap((row, y) => [...row].flatMap((ink, x) => (ink === "." ? [] : [{ x, y, ink }])));

/* ── Sparkle ───────────────────────────────────────────────────────────────── */

/** the tower with its lights down: each grey some shades darker, `half` for
 *  the step on the way there and back */
const DIM: Record<string, string> = { H: "m", G: "S", S: "d", m: "d", b: "c", e: "k", v: "y", w: "y", x: "z", y: "z" };
const HALF: Record<string, string> = { H: "G", G: "m", S: "b", m: "b", b: "d", e: "c", v: "x", w: "x", x: "y", y: "z" };
const shade = (to: Record<string, string>): Cells =>
  new Map(IRON.map((p) => [`${p.x},${p.y}`, to[p.ink] ?? p.ink]));

const STEP = 65;
const CLIMB = 10;
const STEPS = 25;

/** one step of the glitter. For the first `CLIMB` steps it's in a band that
 *  climbs from the feet to the tip, thinning out behind it; then it's all
 *  over, and thins out to nothing at the end. A sparkle is a plus the step
 *  it's lit, or one pixel, and a paler pixel the step after. */
function glitter(step: number): Cells {
  const cells: Cells = new Map();
  const lit = (s: number) => {
    const top = 22 - (s / (CLIMB - 1)) * 22;
    const taken: { x: number; y: number }[] = [];
    return IRON.filter(({ x, y }) => {
      const chance =
        s < CLIMB
          ? y < top - 1
            ? 0
            : y < top + 4
              ? 0.5
              : 0.06
          : s < 18
            ? 0.17
            : Math.max(0, 0.12 - (s - 18) * 0.018);
      if (noise(x, y, s) >= chance) return false;
      // never two together, so they stay points of light
      if (taken.some((p) => Math.abs(p.x - x) + Math.abs(p.y - y) < 3)) return false;
      taken.push({ x, y });
      return true;
    });
  };
  if (step > 0) for (const { x, y } of lit(step - 1)) cells.set(`${x},${y}`, "v");
  for (const { x, y } of lit(step)) {
    if (noise(x, y, step, 7) < 0.3) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (y + dy < 24) cells.set(`${x + dx},${y + dy}`, "v");
      }
    }
    cells.set(`${x},${y}`, "n");
  }
  return cells;
}

/** the beacon's beam, swinging from the left round to the right: it turns
 *  behind the tower, so its end follows a flat ellipse and it's short in the
 *  middle. A pixel wide at the tip and two further out, it darkens on the
 *  way, and grows out of the beacon on its first step and back into it on
 *  its last. It starts and ends high enough to clear the letters beside it. */
const SWEEP = [38, 38, 48, 62, 77, 90, 103, 118, 132, 142, 142];
const BEAM_AT = 1100;
const BEAM_STEP = 65;
function beam(turn: number, n: number): Cells {
  const a = (turn * Math.PI) / 180;
  const dx = Math.cos(a) * -27;
  const dy = Math.sin(a) * -8;
  const reach = n === 0 || n === SWEEP.length - 1 ? 0.45 : 1;
  const side = dx < 0 ? 8 : 9;
  const long = Math.max(Math.abs(dx), Math.abs(dy));
  const cells: Cells = new Map();
  for (let i = 1; i <= long * reach; i++) {
    const t = i / long;
    const x = Math.round(side + dx * t);
    const y = Math.max(-8, Math.round(dy * t));
    const far = t < 0.25 ? 0 : t < 0.5 ? 1 : t < 0.72 ? 2 : t < 0.88 ? 3 : 4;
    const ink = "nvxyz"[far];
    // its second pixel is on its upper side, a shade darker
    if (t > 0.35 && far < 4) {
      const [ox, oy] = Math.abs(dx) >= Math.abs(dy) ? [0, -1] : [1, 0];
      if (y + oy >= -8) cells.set(`${x + ox},${y + oy}`, "nvxyz"[far + 1]);
    }
    cells.set(`${x},${y}`, ink);
  }
  for (const [x, y] of [[8, 0], [9, 0], [8, 1], [9, 1]]) cells.set(`${x},${y}`, "n");
  return cells;
}

const sparkle: FxPiece[] = [
  piece("eif-dim", shade(HALF), clock(0, 1980)),
  piece("eif-dim", shade(DIM), clock(60, 1800)),
  ...Array.from({ length: STEPS }, (_, n) => ({ n, cells: glitter(n) }))
    .filter(({ cells }) => cells.size)
    .map(({ n, cells }) => piece("eif-glint", cells, clock(100 + n * STEP, STEP))),
  ...SWEEP.map((turn, n) => piece("eif-beam", beam(turn, n), clock(BEAM_AT + n * BEAM_STEP, BEAM_STEP))),
];

/* ── Fireworks ─────────────────────────────────────────────────────────────── */

/** the fireworks: where each goes off, how wide it opens, where its spark
 *  starts up from, when, and the columns of the tower that catch its flash,
 *  with the grey of their edges facing it */
const SHELLS = [
  { x: 3, y: 3, r: 6, from: { x: 4, y: 15 }, at: 0, sees: [0, 9], edge: "H" },
  { x: 14, y: 2, r: 6, from: { x: 13, y: 15 }, at: 420, sees: [9, 18], edge: "S" },
  { x: 8, y: -1, r: 7, from: { x: 6, y: 13 }, at: 880, sees: [0, 18], edge: "H" },
] as const;

const RISE = 5;
const RISE_MS = 45;
/** the burst, a step at a time: how far out its streaks reach (a share of
 *  the way), their inks from the head in, how far they've drooped, and how
 *  long the step lasts */
const BURST = [
  { out: 0.17, inks: "nn", fall: 0, ms: 60 },
  { out: 0.5, inks: "nn", fall: 0, ms: 60 },
  { out: 0.75, inks: "nnv", fall: 0, ms: 80 },
  { out: 1, inks: "nvx", fall: 0, ms: 110 },
  { out: 1, inks: "vxy", fall: 0, ms: 110 },
  { out: 1, inks: "xy", fall: 1, ms: 120 },
  { out: 1, inks: "z", fall: 2, ms: 130 },
] as const;
const STREAKS = 8;

function firework({ x, y, r, from, at }: (typeof SHELLS)[number]): FxPiece[] {
  const out: FxPiece[] = [];
  // the spark, with a tail under it, slowing as it gets there
  const spot = (n: number) => {
    const t = 1 - (1 - n / RISE) ** 2;
    return { x: Math.round(from.x + (x - from.x) * t), y: Math.round(from.y + (y - from.y) * t) };
  };
  for (let n = 0; n < RISE; n++) {
    const p = spot(n);
    out.push(
      piece(
        "eif-boom",
        new Map([[`${p.x},${p.y + 2}`, "y"], [`${p.x},${p.y + 1}`, "x"], [`${p.x},${p.y}`, "n"]]),
        clock(at + n * RISE_MS, RISE_MS),
      ),
    );
  }
  let when = at + RISE * RISE_MS;
  for (const { out: share, inks, fall, ms } of BURST) {
    const cells: Cells = new Map();
    const put = (turn: number, d: number, ink: string) => {
      const a = turn * 2 * Math.PI;
      const py = Math.round(y + Math.sin(a) * d) + fall;
      if (py >= -8) cells.set(`${Math.round(x + Math.cos(a) * d)},${py}`, ink);
    };
    const reach = share * r;
    for (let k = 0; k < STREAKS; k++) {
      // it starts as a plus: the slanted streaks come after
      if (k % 2 && reach < 2) continue;
      // a single spark between each two streaks, a little way in, gone at
      // the end
      if (reach > 2 && inks !== "z") put((k + 0.5) / STREAKS, reach - 0.6, inks[Math.min(1, inks.length - 1)]);
      for (let i = inks.length - 1; i >= 0; i--) put(k / STREAKS, Math.max(0, reach - i * (k % 2 ? 1.4 : 1)), inks[i]);
    }
    out.push(piece("eif-boom", cells, clock(when, ms)));
    when += ms;
  }
  return out;
}

/** the tower catching each flash: its lamps and edges on that side */
function flash({ at, sees, edge }: (typeof SHELLS)[number]): FxPiece[] {
  const burst = at + RISE * RISE_MS;
  const seen = IRON.filter((p) => p.x >= sees[0] && p.x < sees[1]);
  const catching = (inks: Record<string, string>) =>
    new Map(seen.flatMap((p) => (inks[p.ink] ? [[`${p.x},${p.y}`, inks[p.ink]] as const] : [])));
  return [
    piece("eif-boom", catching({ x: "n", w: "n", v: "n", y: "n", [edge]: "v" }), clock(burst, 120)),
    piece("eif-boom", catching({ x: "v", w: "v", v: "n", y: "x" }), clock(burst + 120, 130)),
  ];
}

export const EIFFEL_TOWER: Candidate = {
  id: "eiffel",
  name: "Sparkle",
  art: sprite(TOWER),
  // hovered, its lights go down, glitter climbs it and twinkles all over,
  // and the beacon's beam swings round
  fx: { name: "eif-sparkle", over: sparkle, ms: 1980, back: 60 },
};

/** the same, with another hover effect on trial: three fireworks go off
 *  behind it */
export const EIFFEL_TOWER_2: Candidate = {
  id: "eiffel-fireworks",
  name: "Fireworks",
  art: EIFFEL_TOWER.art,
  fx: {
    name: "eif-fireworks",
    under: SHELLS.flatMap(firework),
    over: SHELLS.flatMap(flash),
    ms: 1780,
    back: 60,
  },
};

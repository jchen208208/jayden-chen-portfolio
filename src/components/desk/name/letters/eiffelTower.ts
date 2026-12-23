import { sprite, type LetterArt, type FxPiece } from "../art";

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

/** one drawing of its effect: pixels by "x,y" from the tower's top-left */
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

export const EIFFEL_TOWER: LetterArt = {
  art: sprite(TOWER),
  // hovered, three fireworks go off behind it, the tower catching each flash
  fx: {
    name: "eif-fireworks",
    under: SHELLS.flatMap(firework),
    over: SHELLS.flatMap(flash),
    ms: 1780,
    back: 60,
  },
};

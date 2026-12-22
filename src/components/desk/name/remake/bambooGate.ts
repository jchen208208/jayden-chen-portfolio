import { sprite } from "../objects";
import type { Candidate, FxPiece } from "../objects2";

/** columns of the drawing that hang out past the letter's left edge: art
 *  column 0 is a piece's x = -HANG */
const HANG = 8;

/** a bamboo gate, after Jayden's references: two stalks, each cut on a slant
 *  at the top so its hollow shows inside a pale rim, and a cane laid across
 *  the front of them, tied on with a dark cord in an X. Every node is a pale
 *  ridge standing out round the stalk with a dark line under it, and the
 *  stalk's shine widens towards it. All grey: the sprig in the light, off
 *  the left stalk's upper node, is drawn apart (`SPRIG`), as both its hover
 *  effects take it to bits. */
const gate = sprite([
  "...........HH.............",
  "..........HkH..........HH.",
  ".........HkkH.........HkH.",
  "........HkkkG........HkkH.",
  "........HkkGS.......HkkkG.",
  "........HHGmS.......HkkGS.",
  ".......GHHHGmS......HHGmS.",
  "........ddddc......GHHHGmS",
  "........GGmSb.......ddddc.",
  "........GHGmS.......GGmSb.",
  "........cHGmc.......cHGmc.",
  ".......HHcHcHHHHHdHHHcHcHH",
  ".......GGcScGGGGHdGGGcScGG",
  ".......mmcccmmmmGdmmmcccmm",
  ".......SScScSSSSmcSSScScSS",
  "........cSSbc.......cSSbc.",
  "........GHGmS.......HHGGm.",
  "........GHGmS......GHHHGmS",
  "........HHGGm.......ddddc.",
  ".......GHHHGmS......GGmSb.",
  "........ddddc.......GHGmS.",
  "........GGmSb.......GHGmS.",
  "........GHGmS.......GHGmS.",
  "........GHGmS.......GHGmS.",
]);

/** the sprig hanging out past the letter's left edge: a thin grey twig and
 *  three leaves in the light, each off its own point on it — one to the
 *  left, one standing up, one hanging down */
const SPRIG = {
  twig: ["", "", "", "", "", ".....mm.", "......m."],
  left: ["", "", "", "..vv....", ".vvxx...", "vvxxy...", "vxxy....", "vxy.....", "v......."],
  up: ["....v...", "....vx..", "....vxy.", ".....xy.", "......y."],
  down: [
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    ".....vx.",
    "....vvxy",
    "...vvxy.",
    "...vxxy.",
    "..vvxy..",
    "..vxy...",
    "..vx....",
    ".vx.....",
    ".v......",
  ],
};
type Bit = keyof typeof SPRIG;

/** where each bit grows from, column and row */
const ROOT: Record<Bit, [number, number]> = { twig: [6, 6], left: [4, 5], up: [6, 4], down: [6, 7] };

/** rows padded out to one width */
const even = (rows: readonly string[]) => {
  const w = Math.max(...rows.map((r) => r.length));
  return rows.map((r) => r.padEnd(w, "."));
};

/** a piece showing from `at` till `until` (ms), moved by `dx`, `dy` */
const shown = (
  kind: string,
  rows: readonly string[],
  x: number,
  y: number,
  at: number,
  until: number,
  dx = 0,
  dy = 0,
): FxPiece => ({
  kind,
  ...sprite(even(rows)),
  x,
  y,
  vars: { "--at": `${at}ms`, "--for": `${until - at}ms`, "--dx": dx, "--dy": dy },
});

/** a bit of the sprig: there at rest, gone from `gone` till `back` */
const away = (name: Bit, gone: number, back: number) =>
  shown("bb-leaf", even(SPRIG[name]), -HANG, 0, gone, back);

/** the same, growing back from `grows`: its pixels nearest its root first,
 *  in two `STEP`s */
const STEP = 70;
function bit(name: Bit, gone: number, grows: number): FxPiece[] {
  const rows = even(SPRIG[name]);
  const [rx, ry] = ROOT[name];
  const far = (x: number, y: number) => Math.hypot(x - rx, y - ry);
  const reach = Math.max(...rows.flatMap((r, y) => [...r].map((c, x) => (c === "." ? 0 : far(x, y)))));
  const grown = (share: number) =>
    rows.map((r, y) => [...r].map((c, x) => (far(x, y) <= reach * share ? c : ".")).join(""));
  return [
    away(name, gone, grows + 2 * STEP),
    shown("bb-show", grown(0.4), -HANG, 0, grows, grows + STEP),
    shown("bb-show", grown(0.72), -HANG, 0, grows + STEP, grows + 2 * STEP),
  ];
}

/** a panda's head, face on: white, shaded down its right in the light's
 *  palest, small round ears set wide, big drooping eye patches with a glint
 *  in each, a small nose and mouth down low */
const PANDA = {
  look: [
    ".bbb.....bbb.",
    "bbbbnnnnnbbbb",
    "bbnnnnnnnnnbb",
    ".nnnnnnnnnnv.",
    "nnnccnnnccnnv",
    "nncncnnncncnv",
    "nncccnnncccnv",
    "nnccnkkknccnv",
    ".nnnnnknnnnv.",
    "..nnnknknvv..",
    "...vvvvvvv...",
  ],
  // its face tipped up
  up: [
    ".bbb.....bbb.",
    "bbbbnnnnnbbbb",
    "bbnnnnnnnnnbb",
    ".nncnnnnncnv.",
    "nncncnnncncnv",
    "nncccnnncccnv",
    "nnccnkkknccnv",
    "nnnnnnknnnnnv",
    ".nnnnknknnnv.",
    "..nnnnnnnvv..",
    "...vvvvvvv...",
  ],
  // and its mouth wide open
  open: [
    ".bbb.....bbb.",
    "bbbbnnnnnbbbb",
    "bbnnnnnnnnnbb",
    ".nncnnnnncnv.",
    "nncncnnncncnv",
    "nncccnnncccnv",
    "nnccnkkknccnv",
    "nnnnnnnnnnnnv",
    ".nnnkkkkknnv.",
    "..nnkyyyknv..",
    "...vvkkkvv...",
  ],
  // chewing: a cheek full, the leaf hanging out of its mouth
  munch: [
    ".bbb.....bbb.",
    "bbbbnnnnnbbbb",
    "bbnnnnnnnnnbb",
    ".nnnnnnnnnnv.",
    "nnnccnnnccnnv",
    "nncncnnncncnv",
    "nncccnnncccnv",
    "nnccnkkknccnv",
    "nnnnnnnnnnnnv",
    "nnnnkxykknnv.",
    ".vvvvxxyvvv..",
    "....vxy......",
    "....xy.......",
  ],
  chew: [
    ".............",
    ".bbb.....bbb.",
    "bbbbnnnnnbbbb",
    "bbnnnnnnnnnbb",
    "nnnccnnnccnnv",
    "nncccnnncccnv",
    "nncccnnncccnv",
    "nnccnkkknccnv",
    "nnnnnnnnnnnnv",
    ".nnnnkxkknnnv",
    "..vvvvxyvvvv.",
  ],
  // eyes shut, pleased with itself, a blush on each cheek
  happy: [
    ".bbb.....bbb.",
    "bbbbnnnnnbbbb",
    "bbnnnnnnnnnbb",
    ".nnnnnnnnnnv.",
    "nnnccnnnccnnv",
    "nncccnnncccnv",
    "nncccnnncccnv",
    "nnccnkkknccnv",
    ".xxnnnknnnxx.",
    "..nnnknknvv..",
    "...vvvvvvv...",
  ],
};

/** `rows` with a near-black line round them, so they stand clear of what
 *  they're over; a pixel bigger all round */
function outlined(rows: readonly string[]): string[] {
  const w = rows[0].length;
  const on = (x: number, y: number) => (rows[y]?.[x] ?? ".") !== ".";
  return Array.from({ length: rows.length + 2 }, (_, j) =>
    Array.from({ length: w + 2 }, (_, i) => {
      const [x, y] = [i - 1, j - 1];
      if (on(x, y)) return rows[y][x];
      return on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1) ? "k" : ".";
    }).join(""),
  );
}

/** the panda's left edge when it's out (its last column behind the stalk),
 *  and the row its head's top is at while it looks up at the leaves */
const OUT = -12;
const LOW = 13;

/** the panda's hover, a piece per beat: it leans out from behind the left
 *  stalk low down (sliding inside a clip that ends behind the stalk, so it
 *  never shows through the gate), looks up, and climbs the sprig a leaf at a
 *  time, its head over each leaf as it bites it off; then it drops back,
 *  shuts its eyes, and slides in behind the stalk again */
const BEATS: { face: keyof typeof PANDA; at: number; y: number; kind?: string }[] = [
  { face: "look", at: 80, y: LOW, kind: "bb-out" },
  { face: "up", at: 400, y: LOW },
  // the hanging leaf
  { face: "open", at: 640, y: 9 },
  { face: "open", at: 690, y: 6 },
  { face: "munch", at: 770, y: 6 },
  { face: "chew", at: 870, y: 6 },
  // the one to the left
  { face: "open", at: 970, y: 3 },
  { face: "open", at: 1020, y: 0 },
  { face: "munch", at: 1100, y: 0 },
  { face: "chew", at: 1200, y: 0 },
  // the top one, and the twig
  { face: "open", at: 1300, y: -3 },
  { face: "open", at: 1350, y: -5 },
  { face: "munch", at: 1430, y: -5 },
  { face: "chew", at: 1530, y: -3 },
  { face: "munch", at: 1620, y: 0 },
  { face: "chew", at: 1710, y: 2 },
  { face: "happy", at: 1800, y: 3 },
  { face: "happy", at: 1880, y: 2 },
  { face: "happy", at: 1960, y: 3 },
  { face: "look", at: 2060, y: 3, kind: "bb-in" },
];
const GONE = 2300;

const beats = BEATS.map((b, i) => {
  const p = shown(b.kind ?? "bb-show", outlined(PANDA[b.face]), OUT - 1, 0, b.at, BEATS[i + 1]?.at ?? GONE, 0, b.y - 1);
  return b.kind ? { ...p, clip: { x: OUT - 1, y: 0, w: 2 - (OUT - 1), h: 15 } } : p;
});

/** its paw round the front of the stalk, going up with it: there a moment
 *  before its head, and gone a moment after */
const PAW = outlined([".bb", "bbb", "bbb"]);
const paws = BEATS.map((b, i) =>
  shown("bb-show", PAW, -2, 0, i ? b.at : 0, BEATS[i + 1]?.at ?? GONE - 40, 0, b.y + 7),
);

/** crumbs falling from its mouth after each bite: when, and the mouth's row */
const crumbs = [
  [790, 17],
  [1120, 11],
  [1450, 6],
].flatMap(([at, y]) =>
  [
    { x: -9, c: "x", late: 0 },
    { x: -4, c: "y", late: 60 },
    { x: -6, c: "v", late: 130 },
  ].map(({ x, c, late }) => shown("bb-crumb", [c], x, y, at + late, at + late + 240)),
);

export const BAMBOO_GATE: Candidate = {
  id: "bamboo",
  name: "Panda",
  hang: HANG,
  art: gate,
  // hovered, a panda leans out from behind the left stalk, eats the sprig
  // and slides back; the sprig grows back a leaf at a time
  fx: {
    name: "panda",
    under: [
      ...bit("twig", 1430, 2280),
      ...bit("down", 770, 2350),
      ...bit("left", 1100, 2440),
      // out of sight behind its head from here on, till it's bitten
      ...bit("up", 1020, 2530),
      ...beats,
    ],
    over: [...paws, ...crumbs],
    ms: 2060,
    back: 640,
  },
};

/** the sprig in the wind, over the front of the stalk: half blown across,
 *  and streaming out to the right */
const BLOWN = {
  half: {
    left: ["", "", "", "", "", "...vv...", "..vvxy..", ".vvxy...", ".vxy....", ".vy....."],
    rest: [
      "......v...",
      ".....vx...",
      ".....vxy..",
      ".....vxy..",
      "......xy..",
      ".....mm...",
      "......m...",
      "......vx..",
      "......vxy.",
      ".....vvxy.",
      ".....vxxy.",
      ".....vxxy.",
      ".....vxy..",
      ".....vxy..",
      "......xy..",
      "......y...",
    ],
  },
  full: {
    left: ["", "", "", "", "", ".......vvvvvv...", ".......yxxxxxvv.", ".........yyyyy.."],
    rest: [
      "...........vvv.",
      "........vvxxxy.",
      "......vvxxyy...",
      "......yyy......",
      "",
      ".....mm........",
      "......m........",
      "......m........",
      "......vvv......",
      ".......yxxvv...",
      ".........yxxxv.",
      "...........yyyv",
    ],
  },
};

/** the leaf that comes off, turning over as it goes */
const TUMBLE = [
  ["vv...", "vxx..", ".vxxy", "..xyy"],
  ["..vvv.", "vxxxxy", "..yyy."],
  ["...vv", "..vxx", "vvxxy", "vxyy."],
  [".v.", "vx.", "vxy", "vxy", ".xy", ".y."],
];
/** where it's got to, `FLIP` ms apart: a gust carries it over the gate,
 *  dips it, lifts it, and drops it past the "!" */
const FLIP = 65;
const PATH = [
  [-5, 6],
  [-2, 4],
  [2, 3],
  [6, 4],
  [9, 6],
  [12, 9],
  [15, 11],
  [18, 12],
  [21, 12],
  [24, 10],
  [27, 8],
  [31, 6],
  [34, 6],
  [37, 7],
  [40, 9],
  [42, 11],
  [44, 14],
  [45, 17],
];
/** its last frames, going out: down through the light's shades, then only
 *  some of its pixels */
const FADE: Record<string, string>[] = [
  { v: "x", x: "y", y: "z" },
  { v: "y", x: "z", y: "z" },
  { v: ".", x: "z", y: "." },
];

/** the leaf comes off at `OFF`; till then it blows about with the rest */
const OFF = 470;
const FLUTTER: [keyof typeof BLOWN, number][] = [
  ["half", 150],
  ["full", 240],
  ["half", 350],
  ["full", OFF],
  ["half", 590],
  ["full", 680],
  ["half", 800],
];
const CALM = 890;

const flutter = FLUTTER.flatMap(([how, at], i) => {
  const until = FLUTTER[i + 1]?.[1] ?? CALM;
  const rest = shown("bb-show", BLOWN[how].rest, -HANG, 0, at, until);
  return at < OFF ? [shown("bb-show", BLOWN[how].left, -HANG, 0, at, until), rest] : [rest];
});

const tumble = PATH.map(([x, y], i) => {
  const fade = FADE[i - (PATH.length - FADE.length)];
  const rows = TUMBLE[i % TUMBLE.length].map((r) => [...r].map((c) => fade?.[c] ?? c).join(""));
  return shown("bb-show", rows, 0, 6, OFF + i * FLIP, OFF + (i + 1) * FLIP, x, y - 6);
});

/** the wind: thin streaks, fainter at the tail, broken up, each crossing at
 *  its own height and time, the first over the letters' tops */
const streaks = [
  { y: -3, at: 0, rows: ["d.bb.SSmmm"] },
  { y: 17, at: 130, rows: ["d.bbSSmm"] },
  { y: 9, at: 400, rows: ["d.bb.SSSmmm"] },
].map(({ y, at, rows }) => shown("bb-wind", rows, -HANG, y, at, at + 480));

export const BAMBOO_GATE_2: Candidate = {
  id: "bamboo-gust",
  name: "Gust",
  hang: HANG,
  art: gate,
  // hovered, a gust blows the leaves about and takes one off across the
  // word; a new one grows in its place
  fx: {
    name: "bamboo-gust",
    under: [
      away("twig", 150, CALM),
      away("up", 150, CALM),
      away("down", 150, CALM),
      ...bit("left", 150, 1760),
    ],
    over: [...streaks, ...flutter, ...tumble],
    ms: 1650,
    back: 450,
  },
};

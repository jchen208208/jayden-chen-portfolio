import type { Candidate, FxPiece } from "../objects2";
import { sprite } from "../objects";

/** a bookshelf: the E's back is its upright, its three arms the boards, each
 *  with a pale top and a thick front edge. On the bottom one, the cactus's
 *  pot */
const SHELF = [
  "HHHHHHHHHHHHHHHH",
  "HGGGGGGGGGGGGGGS",
  "HGb.............",
  "HGb.............",
  "HGb.............",
  "HGb.............",
  "HGb.............",
  "HGb.............",
  "HGb.............",
  "HGb.............",
  "HGb.............",
  "HHHHHHHHHHHHHHH.",
  "HGGGGGGGGGGGGGS.",
  "HGb.............",
  "HGb.............",
  "HGb.............",
  "HGb.............",
  "HGb.............",
  "HGb.............",
  "HGb.............",
  "HGb..HHHGS......",
  "HGb...GmS.......",
  "HHHHHHHHHHHHHHHH",
  "HGGGGGGGGGGGGGGS",
];

type Thing = { rows: string[]; x: number; y: number };

/** the books standing on the middle board: a tall one in the light with a
 *  band round its spine at each end, a dark and a pale grey one */
const BOOKS: Thing[] = [
  { rows: ["vxy", "vxy", "zzz", "vxy", "vxy", "vxy", "zzz", "vxy"], x: 3, y: 3 },
  { rows: ["Sd", "Sd", "Gm", "Sd", "Sd", "Sd", "Sd"], x: 6, y: 4 },
  { rows: ["Hm", "Hm", "Hm", "Hm", "Hm", "Hm"], x: 8, y: 5 },
];

/** one more in the light, leaning on them */
const LEANING: Thing = {
  rows: [".vx..", "vxy..", ".vzz.", ".zxy.", "..vxy", "..vxy", "...xy"],
  x: 9,
  y: 4,
};

/** the leaning book the other ways it's seen: stood up, tipped to the right,
 *  and turning over clockwise from there, an eighth of a turn at a time, till
 *  it's back to leaning left (`t315`). Lit from the upper left throughout. */
const TURN = {
  up: ["vxy", "vxy", "zzz", "vxy", "vxy", "vxy", "vxy"],
  right: ["..vx.", "..vxy", ".zzy.", ".vxz.", "vxy..", "vxy..", "vx..."],
  t45: ["....vx.", "...zzxy", "..vxzz.", ".vxxy..", "vxxy...", "xxy....", ".y....."],
  t90: ["vvvvzvv", "xxxxzxx", "yyyyzyy"],
  t135: [".xv....", "yxxv...", ".yxxv..", "..yxzz.", "...zzxv", "....yxx", ".....y."],
  t180: ["vxy", "vxy", "vxy", "vxy", "zzz", "vxy", "vxy"],
  t225: ["....vx.", "...vxxy", "..vxxy.", ".zzxy..", "vxzz...", "xxy....", ".y....."],
  t270: ["vvzvvvv", "xxzxxxx", "yyzyyyy"],
  t315: [".xv....", "yxzz...", ".zzxv..", "..yxxv.", "...yxxv", "....yxx", ".....y."],
};

/** two books lying flat on the bottom board, the lower one first */
const FLAT: Thing[] = [
  { rows: ["GGGm", "bbbd"], x: 11, y: 20 },
  { rows: ["HHGm", "SSSb"], x: 11, y: 18 },
];

/** a little cactus in the light, one arm higher than the other, in the pot */
const CACTUS: Thing = {
  rows: ["..vx...", "..vxy.v", "v.vxy.y", "x.vxyyy", "yyvxy..", "..vxy.."],
  x: 4,
  y: 14,
};

/** the cactus dancing, bent half way and all the way to each side (left,
 *  then right): its foot stays in the pot, and the arm on the outside of the
 *  bend goes up as the other goes down */
const DANCE: { half: Thing[]; far: Thing[] } = {
  half: [
    { rows: ["..vx....", "..vxy..v", "..vxy..x", "xyyvxyyy", "...vxy..", "...vxy.."], x: 3, y: 14 },
    { rows: ["...vx...", "v..vxy..", "x..vxy..", "yyvxyyxy", "..vxy...", "..vxy..."], x: 4, y: 14 },
  ],
  far: [
    { rows: [".....v", ".vx..x", ".vxy.x", "..vxyyy", "xyvxy..", "y..vxy.", "...vxy."], x: 3, y: 13 },
    { rows: ["v......", "x...vx.", "x...vxy", "yyyvxy.", "...vxyxy", "..vxy..y", "..vxy..."], x: 4, y: 13 },
  ],
};

/** a shelf with these things on it */
const stocked = (things: Thing[]) => {
  const rows = SHELF.map((r) => [...r]);
  for (const t of things)
    t.rows.forEach((r, y) => [...r].forEach((c, x) => c !== "." && (rows[t.y + y][t.x + x] = c)));
  return sprite(rows.map((r) => r.join("")));
};

const piece = (kind: string, { rows, x, y }: Thing, vars?: FxPiece["vars"], order?: number): FxPiece => ({
  kind,
  ...sprite(rows),
  x,
  y,
  vars,
  order,
});

/** the cactus's dance: it sways left and right twice, the leaning book
 *  swaying with it, while the others hop in time: the outer two and the ones
 *  lying flat as it goes left, the dark one as it goes right. `--beat` is the
 *  side it goes with, `--hop` how high it goes. */
const dance = (): FxPiece[] => [
  ...BOOKS.map((b, i) => piece("shelfhop", b, { "--beat": i % 2, "--hop": i ? -2 : -1 })),
  ...FLAT.map((b, i) => piece("shelfhop", b, { "--beat": 0, "--hop": -1 - i })),
  piece("shelfstill", LEANING),
  ...[0, 1].flatMap((beat) => [
    piece("shelfhalf", { rows: TURN.up, x: 11, y: 4 }, { "--beat": beat }),
    piece("shelffar", beat ? { rows: TURN.right, x: 11, y: 4 } : LEANING, { "--beat": beat }),
  ]),
  piece("shelfstill", CACTUS),
  ...[0, 1].flatMap((beat) => [
    piece("shelfhalf", DANCE.half[beat], { "--beat": beat }),
    piece("shelffar", DANCE.far[beat], { "--beat": beat }),
  ]),
];

export const BOOKSHELF: Candidate = {
  id: "shelf",
  name: "Dancing cactus",
  art: stocked([]),
  fx: { name: "shelfdance", over: dance(), ms: 1850, back: 0 },
};

/** landed on the books lying flat, squashing them a pixel */
const SQUASH = [...TURN.t270, "HHGm...", "SSSb...", "bbbd..."];

/** the fall, a frame at a time: how long each shows, what, and where. It
 *  teeters twice, slides off the board's end and turns over in the air past
 *  it (the board's a pixel short of the others), lands flat on the books
 *  below and bounces; then, after a beat, crouches and hops back out and up
 *  round the board's end, and in to its place. */
const FALL: [ms: number, rows: string[], x: number, y: number][] = [
  [80, TURN.up, 11, 4],
  [120, TURN.right, 11, 4],
  [80, TURN.up, 11, 4],
  [90, TURN.right, 11, 4],
  [50, TURN.right, 13, 4],
  [60, TURN.t45, 14, 4],
  [55, TURN.t90, 15, 9],
  [50, TURN.t135, 15, 9],
  [45, TURN.t180, 16, 10],
  [45, TURN.t225, 12, 11],
  [70, SQUASH, 11, 16],
  [35, TURN.t270, 11, 14],
  [70, TURN.t270, 11, 13],
  [35, TURN.t270, 11, 14],
  [365, TURN.t270, 11, 15],
  [90, SQUASH, 11, 16],
  [50, TURN.t270, 15, 12],
  [60, TURN.t315, 16, 6],
  [50, LEANING.rows, 16, 3],
  [60, LEANING.rows, 14, 2],
  [50, LEANING.rows, 12, 2],
  [40, LEANING.rows, 10, 3],
];

/** the next letter's left edge, from this one's */
const NEXT = 19;

/** a frame with a dark edge round what's over the next letter, whose light
 *  it'd run into */
function edged({ rows, x, y }: Thing): Thing {
  const at = (cx: number, cy: number) => rows[cy]?.[cx] ?? ".";
  const near = (cx: number, cy: number) =>
    [at(cx - 1, cy), at(cx + 1, cy), at(cx, cy - 1), at(cx, cy + 1)].some((c) => c !== ".");
  const out = Array.from({ length: rows.length + 2 }, (_, r) =>
    Array.from({ length: rows[0].length + 2 }, (_, c) => {
      const own = at(c - 1, r - 1);
      return own === "." && x + c - 1 >= NEXT && near(c - 1, r - 1) ? "k" : own;
    }).join(""),
  );
  return { rows: out, x: x - 1, y: y - 1 };
}

/** a frame each: `--at` is when it shows, `--for` how long */
function fall(): FxPiece[] {
  let at = 0;
  return FALL.map(([ms, rows, x, y]) => {
    const p = piece("shelffall", edged({ rows, x, y }), { "--at": `${at}ms`, "--for": `${ms}ms` });
    at += ms;
    return p;
  });
}

/** the same shelf, but it's the leaning book that moves, the cactus and the
 *  flat books staying put; the books it leans on rock as it lands back, the
 *  nearest first (`order`), and dust puffs out each side of where it fell */
export const BOOKSHELF_2: Candidate = {
  id: "shelf-book",
  name: "Falling book",
  art: stocked([CACTUS, ...FLAT]),
  fx: {
    name: "shelfbook",
    over: [
      ...BOOKS.map((b, i) => piece("shelfrock", b, undefined, BOOKS.length - 1 - i)),
      piece("shelfhome", LEANING),
      ...fall(),
      piece("shelfdust", { rows: ["m......S"], x: 9, y: 19 }, undefined, 0),
      piece("shelfdust", { rows: [".........m", "S........."], x: 9, y: 18 }, undefined, 1),
    ],
    ms: 1950,
    back: 0,
  },
};

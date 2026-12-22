import { sprite, type LetterArt, type FxPiece } from "../art";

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

/** the leaning book the other ways it's seen: stood up, and tipped to the
 *  right */
const TURN = {
  up: ["vxy", "vxy", "zzz", "vxy", "vxy", "vxy", "vxy"],
  right: ["..vx.", "..vxy", ".zzy.", ".vxz.", "vxy..", "vxy..", "vx..."],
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

const piece = (kind: string, { rows, x, y }: Thing, vars?: FxPiece["vars"]): FxPiece => ({
  kind,
  ...sprite(rows),
  x,
  y,
  vars,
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

export const BOOKSHELF: LetterArt = {
  art: sprite(SHELF),
  fx: { name: "shelfdance", over: dance(), ms: 1850, back: 0 },
};

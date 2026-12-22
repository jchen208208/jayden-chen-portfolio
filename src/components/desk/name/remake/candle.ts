import { sprite } from "../objects";
import type { Candidate, FxPiece } from "../objects2";

/** the flame, the dot: in the light, hottest low down round the wick. It's
 *  a piece of its own, so the hover can put it out */
const FLAME = [
  "...x.....",
  "...xx....",
  "..xxx....",
  "..xvxy...",
  ".xvvvx...",
  ".xvnvxy..",
  ".xvnnvy..",
  ".yvnnxy..",
  "..yxyy...",
];

/** the flame shivering: leaning left, then right */
const LEFT = ["..x......", ".xx......", "..xx.....", ...FLAME.slice(3)];
const RIGHT = [
  ".........",
  ".....x...",
  "...xxx...",
  "..xvxx...",
  ".xvvvxy..",
  ".xvnvxy..",
  ...FLAME.slice(6),
];

/** blown out to the right: bending over, stretching thin along the wind,
 *  then torn off the wick, a last flick of it flying away */
const BLOWN = [
  [
    "...........",
    "...........",
    "......xx...",
    "....xxxy...",
    "..xxvvxy...",
    "..xvnvxy...",
    ".xvnnvxy...",
    ".yvnnvy....",
    "..yxyy.....",
  ],
  [
    "............",
    "............",
    "............",
    ".........xx.",
    "......xxxy..",
    "...xvvvxy...",
    "..xvnnvxy...",
    "..xvnnxy....",
    "..yxxyy.....",
  ],
  [
    ".............",
    ".............",
    ".............",
    ".............",
    ".............",
    "..........xxy",
    ".....xvvxxxy.",
    "...xvnnvxyy..",
    "...yxxyy.....",
  ],
  [
    ".............",
    ".............",
    ".............",
    ".............",
    ".............",
    "...........x.",
    "........xxy..",
    "....vvxxy....",
    "....yy.......",
  ],
  [
    "..............",
    "..............",
    "..............",
    "..............",
    "............x.",
    "..........xy..",
    "..............",
    "....vx........",
    "....y.........",
  ],
];

/** the wick's tip glowing, then cooling */
const EMBERS = [["x", "y"], ["y"], ["z"]];

/** lit again: a spark on the wick, a small flame, a bigger one, one that
 *  flares up too big (3 rows over the resting one), and one that's sunk a
 *  row back */
const RELIT = [
  [".........", ".........", ".........", ".........", ".........", "..v...v..", "....n....", "...vnv...", "....v...."],
  [".........", ".........", ".........", ".........", ".........", "....x....", "...xvx...", "...vny...", "...yxy..."],
  [
    ".........",
    ".........",
    "...x.....",
    "...xx....",
    "...xvx...",
    "..xvvxy..",
    "..xnnvy..",
    "..vnnvy..",
    "..yxyy...",
  ],
  [
    "....x....",
    "...xx....",
    "...xxx...",
    "..xxxx...",
    "..xvvxy..",
    ".xxvvvxy.",
    ".xvvvvxy.",
    "xxvnnvvxy",
    "xvvnnnvxy",
    "xvnnnnvxy",
    ".yvnnnxy.",
    "..yxxyy..",
  ],
  [".........", "...x.....", "...xx....", ...FLAME.slice(3)],
];

/** the smoke: a wisp winding up off the wick, widening as it climbs, its
 *  top curling over; then it lets go of the wick, thins, and comes apart
 *  from the top. From a row over the wick's tip up to 7 over the letter. */
const SMOKE = [
  ["....S......", ".....G....."],
  ["....SS.....", "...SG......", "....GG.....", ".....G....."],
  [
    "....mm.....",
    "...S..S....",
    "...GS......",
    "...SGG.....",
    "....GG.....",
    ".....GG....",
    ".....G.....",
  ],
  [
    "....mm.....",
    "...S..S....",
    "..SS..m....",
    "..SGS......",
    "...GGS.....",
    "....GGS....",
    ".....GG....",
    ".....GG....",
    "....GG.....",
    ".....G.....",
  ],
  [
    "....mmm....",
    "...S...S...",
    "..SS.m.S...",
    "..SS.mm....",
    "..SGS......",
    "...SGS.....",
    "....GGS....",
    ".....GG....",
    "....SGG....",
    "....GG.....",
    "....GG.....",
    ".....G.....",
  ],
  [
    "....mmmm...",
    "...mS..Sm..",
    "..SS.mm.S..",
    "..SS.Sm.m..",
    ".SGS..mm...",
    "..SGS......",
    "...SGS.....",
    "....GGS....",
    "....SGS....",
    "....GGS....",
    "...GGS.....",
    "....GG.....",
    ".....GG....",
    ".....G.....",
  ],
  [
    "....mm..m..",
    "...m.....m.",
    "..m.m......",
    "..SS..m.m..",
    ".mSS...m...",
    "...SS......",
    "....SSS....",
    ".....SGS...",
    ".....SGS...",
    "....SGS....",
    "...SG......",
    "...SG......",
    "....GS.....",
    ".....S.....",
  ],
  [
    "....b....m.",
    "..m........",
    "..m.....b..",
    "...mm......",
    "..m..mm....",
    "......Sm...",
    "......SSm..",
    "......SS...",
    "....mSS....",
    "...SS......",
    "...Sm......",
    "....SS.....",
    ".....m.....",
    "...........",
  ],
  [
    "..b....b...",
    "...b.......",
    "......m....",
    "..b....mm..",
    "........m..",
    ".......mm..",
    "......m....",
    "...mm......",
    "...m.......",
    "....m......",
    ".....m.....",
    "...........",
    "...........",
    "...........",
  ],
  [
    "........b..",
    "........b..",
    ".......b...",
    "...........",
    "...b.......",
    "...bb......",
    "...........",
    "....b......",
    "...........",
    "...........",
    "...........",
    "...........",
    "...........",
    "...........",
  ],
];

/** the row under the flame's and the smoke's last ones */
const FLAME_FOOT = 9;
const SMOKE_FOOT = 7;

/** the hover, a drawing at a time: each frame shows from `--at` for `--for`
 *  ms. The flame's run in order, the embers and the smoke starting where
 *  it's gone out. */
function frames(): FxPiece[] {
  const pieces: FxPiece[] = [];
  const show = (rows: string[], x: number, y: number, at: number, ms: number) =>
    pieces.push({ kind: "candle-frame", ...sprite(rows), x, y, vars: { "--at": `${at}ms`, "--for": `${ms}ms` } });

  let at = 0;
  const flame = (rows: string[], ms: number) => {
    show(rows, 0, FLAME_FOOT - rows.length, at, ms);
    at += ms;
  };
  flame(LEFT, 80);
  flame(RIGHT, 80);
  flame(LEFT, 120);
  [70, 70, 120, 80, 70].forEach((ms, n) => flame(BLOWN[n], ms));

  SMOKE.forEach((rows, n) => show(rows, -1, SMOKE_FOOT - rows.length, at + n * 90, 90));
  [240, 270, 300].forEach((ms, n) => {
    show(EMBERS[n], 4, 7, at, ms);
    at += ms;
  });

  [70, 90, 90, 140, 90].forEach((ms, n) => flame(RELIT[n], ms));
  return pieces;
}

/** a candle in its holder: the wax the i's stem, molten round the wick, with
 *  a long drip down its front and a shorter one bulging out at each side, in
 *  a dish with a loop for a finger; its flame stands over the wick, hiding
 *  the wick's top */
export const CANDLE: Candidate = {
  id: "candle",
  name: "Candle",
  art: sprite([
    ".........",
    ".........",
    ".........",
    ".........",
    ".........",
    ".........",
    ".........",
    "....b....",
    "....b....",
    "...cb....",
    ".HHbHHG..",
    "HHSbSHHS.",
    "HHHHHHHS.",
    "HHmHHmHS.",
    "HHmHHmSb.",
    "SHmHHmS..",
    ".HGHHmS..",
    ".HGHSmS..",
    ".HGSGGSHG",
    ".HGGGGS.S",
    ".cccccc.S",
    "HHHHHHHHS",
    "SGGmmmmSb",
    "..SSSSb..",
  ]),
  // hovered, it's blown out, smokes, and lights again
  fx: {
    name: "snuff",
    over: [{ kind: "candle-flame", ...sprite(FLAME), x: 0, y: 0 }, ...frames()],
    ms: 1500,
    back: 600,
  },
};

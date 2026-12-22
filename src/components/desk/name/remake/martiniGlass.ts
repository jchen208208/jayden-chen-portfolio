import { sprite } from "../objects";
import type { Candidate, FxPiece } from "../objects2";

/** a martini glass with nothing in it but its olive: the bowl the Y's V,
 *  thin bright walls round a dark inside with a glint down it; the olive a
 *  dark grey, its pimento in the light, on a pick that leans out over the
 *  rim to a bead in the light; the stem, and the round foot */
const GLASS = [
  ".............vx.",
  "HHHHHHHHHHHHHxyG",
  ".HcmcccccccHccG.",
  ".HcmcccGmSHcccG.",
  "..HcmcmGSSbccS..",
  "..HcmcSvvSbccS..",
  "...HccSvxSbcS...",
  "...HcccbbbccS...",
  "....HcmccccS....",
  "....HcmccccS....",
  ".....HccccS.....",
  ".....HccccS.....",
  "......HccS......",
  "......HccS......",
  ".......HS.......",
  ".......HS.......",
  ".......HS.......",
  ".......HS.......",
  ".......HS.......",
  ".......HS.......",
  ".......HS.......",
  ".....HHGSSb.....",
  ".HHHHHGGGGGGGSS.",
  "...SSSSSSSSSb...",
];

/** the drink, all in the light: its pale surface, then paler down the side
 *  facing the light and deeper under the olive, down the right and at the
 *  bottom. Its gap is the olive */
const DRINK = [
  "...vvv.....vv...",
  "...wxx.....xx...",
  "....wx.....x....",
  "....wxx...xy....",
  ".....xyyyyy.....",
  ".....wxxxxy.....",
  "......xxxy......",
  "......xxyy......",
  ".......xy.......",
  ".......yy.......",
];

/** a bendy straw two px wide: up out of the drink leaning left, its ribbed
 *  neck kinked at the rim, its short top reaching off to the left. White,
 *  striped in the light's deep shades so it shows through the drink */
const STRAW = [
  "zy..........",
  ".zyH........",
  "...SG.......",
  "....SH......",
  ".....zy.....",
  "......SH....",
  "......SH....",
  ".......zy...",
  ".......zy...",
  "........SH..",
  "........SH..",
  ".........zy.",
  ".........zy.",
  "..........SH",
  "..........SH",
];

/** hovered, the straw drops in and the glass is drunk: the drink comes as a
 *  piece a row, top down, each with its row as the surface for when the
 *  rows over it have gone. The olive stays */
const SIP: FxPiece[] = [
  ...DRINK.map((row, order) => ({
    kind: "sip",
    rows: [],
    lit: [row],
    alt: [row.replace(/[^.]/g, "v")],
    x: 0,
    y: 4 + order,
    order,
  })),
  { kind: "straw", ...sprite(STRAW), x: -4, y: -4 },
];

export const MARTINI_GLASS: Candidate = {
  id: "martini",
  name: "Martini glass",
  art: sprite(GLASS),
  fx: { name: "sip", over: SIP, ms: 1300, back: 400 },
  // the lemon's garnish sits jammed down over the rim's right end
  perch: { x: 10, y: -1 },
};

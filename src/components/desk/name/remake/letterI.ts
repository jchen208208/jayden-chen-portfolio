import { sprite } from "../objects";
import type { Candidate } from "../objects2";

/** a candle in its holder: the wax the i's stem, molten round the wick, with
 *  a long drip down its front and a shorter one bulging out at each side, in
 *  a dish with a loop for a finger; the flame, the dot, is in the light,
 *  hottest low down round the wick */
export const CANDLE: Candidate = {
  id: "candle",
  name: "Candle",
  art: sprite([
    "...x.....",
    "...xx....",
    "..xxx....",
    "..xvxy...",
    ".xvvvx...",
    ".xvnvxy..",
    ".xvnnvy..",
    ".yvnnxy..",
    "..yxyy...",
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
};

/** a can of tennis balls with its lid off: a clear tube with a shine down
 *  its left side and a metal base, the two balls still in it showing through
 *  dimmer, the lower one sat down in the base, and the third bounced out over
 *  it — the i's dot — each with its seam curving round it, the balls in the
 *  light */
export const TENNIS_CAN: Candidate = {
  id: "tennis",
  name: "Tennis-ball can",
  art: sprite([
    "...xxn...",
    "..wxxnx..",
    ".wxxxnxy.",
    ".xxxnxxy.",
    ".nnnxxyy.",
    "..xxxyy..",
    "...yyy...",
    ".........",
    "HHHHHHHHS",
    "SbbbbbbbS",
    "HG.xyv..S",
    "HGxyyvy.S",
    "HxyyyvyzS",
    "HyyyvyyzS",
    "HvvvyyzzS",
    "HGyyyzz.S",
    "H..kkk..S",
    "HG.xyv..S",
    "HGxyyvy.S",
    "HxyyyvyzS",
    "HvvvyyzzS",
    "HGyyyzz.S",
    "HHHHHGGGS",
    "SmmmmmSSb",
  ]),
};

/** a lollipop: a round candy with a pale swirl winding out from its middle,
 *  glossy at the upper left — the i's dot, in the light — on a paper stick
 *  with a ribbon tied in a bow under it */
export const LOLLIPOP: Candidate = {
  id: "lollipop",
  name: "Lollipop",
  art: sprite([
    "..nnvvv..",
    ".nyyyyyv.",
    "nyyvvvyyw",
    "nyvyyyvyw",
    "vyvyvyvyw",
    "yyvyvvyyw",
    "zyyvyyywy",
    ".zyyvwwy.",
    "..zyyyz..",
    "...bbd...",
    "HHG.b.HGS",
    "HGGHmGGSS",
    "HGS.b.GSS",
    "..HHGSS..",
    ".HGHGSGS.",
    ".S.HGS.S.",
    "...HGS...",
    "...HGS...",
    "...HGS...",
    "...HGS...",
    "...HGS...",
    "...HGS...",
    "...HGS...",
    "...SSb...",
  ]),
};

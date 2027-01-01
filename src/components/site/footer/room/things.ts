/** what's in the bedroom, each drawn a letter a pixel (`shapes.ts`) and put where `art.ts`
 *  says */
import { Grid, type Rows } from "../shapes";

/** a curtain: how wide and long, and the row it's tied at */
export const CURTAIN = { w: 13, h: 68, waist: 44 } as const;

/** the folds in the duvet: where each starts and ends, and how far it sags on the way */
export const FOLDS: readonly (readonly [number, number, number, number, number])[] = [
  [62, 44, 90, 53, 2],
  [110, 40, 94, 50, 2],
  [148, 45, 164, 54, 1],
  [181, 42, 160, 51, 2],
  [186, 44, 204, 51, 1],
];

/* ── in the wardrobe ───────────────────────────────────────────────────────── */

export const JACKET: Rows = [
  ".....a.....",
  "....a.a....",
  "......a....",
  ".....a.....",
  "...aa.aa...",
  "..mmmkmmm..",
  ".mmmbkbmmm.",
  "ammmmkmmmmb",
  "ammmmkmmmmb",
  "ambmmkmmbmb",
  "ambmmkmmbmb",
  "ambmmkmmbmb",
  "ambmakmabmb",
  "ambmmkmmbmb",
  "ambmmkmmbmb",
  "ambmmkmmbmb",
  "ambmmkmmbmb",
  "ambmmkmmbmb",
  "abbmmkmmbbb",
  "kkbmmkmmbkk",
  "..bmmkmmb..",
  "..bmmkmmb..",
  "..bmmkmmb..",
  "..bmmkmmb..",
  "..bmmkmmb..",
  "..bmmkmmb..",
  "..bmmkmmb..",
  "..cbbbbbc..",
];
export const TEE: Rows = [
  ".....a.....",
  "....a.a....",
  "......a....",
  ".....a.....",
  "...aa.aa...",
  "..xxyyyxx..",
  ".xxxxyxxxx.",
  "xxxxxxxxxxy",
  "xxxxxxxxxxy",
  "zyyxxxxxyyz",
  "..yxxnxxy..",
  "..yxnnnxy..",
  "..yxxnxxy..",
  "..yxxxxxy..",
  "..yxxxxxy..",
  "..yxxxxxy..",
  "..yxxxxxy..",
  "..zyyyyyz..",
];
export const HOODIE: Rows = [
  ".....a.....",
  "....a.a....",
  "......a....",
  "...nnnnn...",
  "..naaaaan..",
  ".naakkkaan.",
  "nnaaakaaann",
  "nnaankaaaam",
  "namankanamm",
  "namankanamm",
  "namaaaaaamm",
  "namaaaaaamm",
  "namaaaaaamm",
  "namaaaaaamm",
  "namabbbbamm",
  "nambaaaabmm",
  "nabaaaaaabm",
  "namaaaaaamm",
  "namaaaaaamm",
  "namaaaaaamm",
  "namaaaaaamm",
  "namaaaaaamm",
  "namaaaaaamm",
  "bbmmmmmmmbb",
  "..mmmmmmm..",
];
/** a cap on the shelf */
export const CAP: Rows = ["...aaaa......", "..ammnmb.....", ".ammmmmmb....", ".ammmmmmb....", ".xxxxxxxyyyyz"];
export const SNEAKER: Rows = [
  "....aaa.......",
  "...akkaa......",
  "...abmmaa.....",
  "..aammnmmaa...",
  ".ammmmmmnmmaa.",
  "ammxxxxxxxmmma",
  "ammmmmmmmmmmmm",
  "nnnnnnnnnnnnnn",
  ".bbbbbbbbbbbb.",
];

/* ── by the racket ─────────────────────────────────────────────────────────── */

/** half the width of the racket's head, row by row: a clean oval */
const HEAD = [2, 4, 5, 6, 6, 7, 7, 7, 7, 7, 7, 7, 7, 6, 6, 6, 5, 5, 4, 3, 2];
export function racket(g: Grid, cx: number, y: number) {
  const inside = (i: number, r: number) => r >= 0 && r < HEAD.length && Math.abs(i) <= HEAD[r];
  const edge = (i: number, r: number) => inside(i, r) && !(inside(i - 1, r) && inside(i + 1, r) && inside(i, r - 1) && inside(i, r + 1));
  HEAD.forEach((half, r) => {
    for (let i = -half; i <= half; i++) {
      const framed = edge(i - 1, r) || edge(i + 1, r) || edge(i, r - 1) || edge(i, r + 1);
      g.set(cx + i, y + r, edge(i, r) ? "a" : framed ? "m" : i % 2 === 0 || r % 3 === 0 ? "b" : "k");
    }
  });
  // the throat's two arms, the shaft, the grip with its wrap, and the cap on the end
  g.put(cx - 3, y + 21, [".am.mb.", ".am.mb.", "..amb..", "..amb..", "...a...", "...a...", "...a..."]);
  for (let j = 28; j < 39; j++) g.put(cx - 1, y + j, [j % 3 === 0 ? "bkk" : j % 3 === 1 ? "xxy" : "yyz"]);
  g.put(cx - 2, y + 39, ["aammb", "abbbb"]);
}
/** a can of balls, and one out of it */
export const CAN: Rows = [
  ".aaaaaa.",
  "abbbbbbb",
  ".aaaaaa.",
  ".a....b.",
  ".axxxyb.",
  ".xnxxxy.",
  ".xxnxxy.",
  ".axxyyb.",
  ".nnnnnn.",
  ".mkkkkm.",
  ".nnnnnn.",
  ".axxxyb.",
  ".xnxxxy.",
  ".xxnxxy.",
  ".axxyyb.",
  ".a....b.",
  ".bbbbbb.",
];
export const BALL: Rows = [".xxxx.", "xnxxxx", "xxnxxx", "xxxnxy", "xxxxny", ".yyyy."];

/* ── books and the like ────────────────────────────────────────────────────── */

/** books stood in a row, and a box at the end of them */
function books(): Rows {
  const g = new Grid(19, 17);
  for (const [x, w, h, ink, band] of [[0, 4, 16, "m", "x"], [4, 3, 13, "y", "v"], [7, 5, 17, "b", "w"], [12, 3, 14, "a", "c"]] as const) {
    g.rect(x, 17 - h, w, h, ink).rect(x, 17 - h, w, 1, "a").rect(x + w - 1, 18 - h, 1, h - 1, "k");
    g.rect(x, 20 - h, w - 1, 2, band).rect(x, 14, w - 1, 1, band);
  }
  g.box(15, 11, 4, 6, "c", { lit: "a", dim: "b" });
  return g.rows();
}
export const BOOKS = books();
export const GLOBE: Rows = [
  "....aaa....",
  "..aammmaa..",
  ".ammzzmmmb.",
  ".amzzzmmmb.",
  "ammzzmmzmbb",
  "ammmmmzzzmb",
  ".ammmmmzzb.",
  ".ammmmmmbb.",
  "..bbmmmbb..",
  "....bbb....",
  ".....a.....",
  "...aaaaa...",
  "..abbbbbc..",
];
export const CACTUS: Rows = [
  "....aa....",
  "...ammb...",
  "...amkb...",
  ".a.ammb...",
  "amb.amb...",
  "amb.amb.a.",
  "ambbammamb",
  ".ammmmmmmb",
  "..bammmbb.",
  "...ammb...",
  ".xxxxxxxx.",
  ".wyyyyyyz.",
  "..xyyyyz..",
  "..xyyyyz..",
  "..zzzzzz..",
];

/* ── on the wall ───────────────────────────────────────────────────────────── */

/** the lamp's shade, lit from inside */
export const SHADE: Rows = [
  "......aaa......",
  ".....abbbb.....",
  "....ayyyyyz....",
  "...ayxxxxxyz...",
  "..ayxxxxxxxyz..",
  ".ayxxxxxxxxxyz.",
  ".yxxwwwwwwwxxz.",
  "ayxwwwwwwwwwxyz",
  "aaaaaaaaaaaaaab",
  ".....nnnnn.....",
  "......vvv......",
];
/** a framed picture of the mountains at night, as they are out of the window */
function poster(): Rows {
  const [w, h] = [27, 26];
  const g = new Grid(w, h);
  g.box(0, 0, w, h, "m", { lit: "a", dim: "b" }).box(2, 2, w - 4, h - 4, "s", { lit: "k", dim: "b" });
  g.put(16, 5, [".vnnv.", "vnnvvv", "nnvvvw", "nvvvvw", "vvvvww", ".vwww."]);
  for (const [i, j] of [[6, 6], [10, 4], [13, 9], [22, 14], [5, 11]]) g.set(i, j, "a");
  const peak = (at: number, top: number, fill: string, lit: string) => {
    for (let j = top; j < h - 3; j++)
      for (let i = Math.max(3, at - (j - top)); i <= Math.min(w - 4, at + (j - top)); i++) g.set(i, j, j - top < 3 ? "n" : i <= at ? lit : fill);
  };
  peak(19, 14, "c", "b");
  peak(10, 11, "b", "m");
  g.rect(3, h - 4, w - 6, 1, "c");
  return g.rows();
}
export const POSTER = poster();
/** a pot on the shelf, with what trails out of it down past that */
export const VINE: Rows = [
  "......aa..........",
  "...aa.amb.aa......",
  "..ammaambamm..aa..",
  "..abmmmmmmbbaamm..",
  "...abbmmmbbbammb..",
  ".aa.abbbbbbb.abb..",
  "ammm.aaaaaaaa.....",
  "abbb.xxxxxxxx.....",
  ".abm.yyyyyyyz.....",
  "..am..yyyyyz......",
  "..ab..yyyyyz......",
  ".am...zyyyzz......",
  "ammm...zzzz.......",
  "abb...............",
  ".am...............",
  ".aam..............",
  "..abm.............",
  "..am..............",
  "ammm..............",
  "abb...............",
  "..am..............",
  "..ammm............",
  "...abb............",
];
export const PHOTO: Rows = [
  "aaaaaaaaaab",
  "ammmmmmmmmb",
  "amkkkkkkkmb",
  "amkvkkkkkmb",
  "amkkkkakkmb",
  "amkkaaaakmb",
  "amkaaaaaamb",
  "ammmmmmmmmb",
  "abbbbbbbbbb",
];
export const CUP: Rows = [
  "nwwwwwwwx",
  "x.wxxxx.y",
  "x.wxxxy.y",
  ".xwxxxyx.",
  "...xxy...",
  "....y....",
  "...xyz...",
  "..aaaaa..",
  "..abbbb..",
];

/* ── on the TV stand, and in it ────────────────────────────────────────────── */

export const CONTROLLER: Rows = [
  "..aaaaaaaaaa..",
  ".ammkmmmmmxma.",
  "ammkkkmmmxmymm",
  "ammmkmmmmmxmmb",
  "ammmmmbbmmmmmb",
  "ammmb....bmmmb",
  ".bbb......bbb.",
];
export const PAD: Rows = [".aaaaaaaaaa.", "ammkmmmmmxmb", "amkkkmbmxmmb", "ammkmmmmmxmb", ".bbb....bbb."];
export const CONSOLE: Rows = [
  ".aaaaaaaaaaaaaaaaaa.",
  "ammmmmmmmmmmmmmmmmmb",
  "abbbbbbbbbbbbbbbbbbb",
  "akkkkkkkkkbbbbbbxxbb",
  "abbbbbbbbbbbbbbbbbbb",
  "ammmmmmmmmmmmmmmmmmb",
  ".cc..............cc.",
];
/** game cases stood on end */
export const GAMES: Rows = Array.from({ length: 7 }, (_, j) => ["m", "x", "b", "a", "y", "m", "z", "a", "b", "x"].map((l) => (j === 0 ? "aak" : j === 2 ? "nnk" : `${l}${l}k`)).join(""));
export const HEADPHONES: Rows = [
  "....aaaaaa....",
  "..aam....maa..",
  ".am........mb.",
  ".a..........b.",
  "amxa......axmb",
  "amxb......axmb",
  "abbb......abbb",
];
export const BASKET: Rows = [
  "aaaaaaaaaaaaaaaaaaa",
  "zqzqzqzqzqzqzqzqzqz",
  "qzqzqzqkkkkqzqzqzqz",
  "zqzqzqzqzqzqzqzqzqz",
  "qzqzqzqzqzqzqzqzqzq",
  ".qqqqqqqqqqqqqqqqq.",
];
export const PLANT: Rows = [
  ".......a..........",
  ".......am.........",
  "......amm...a.....",
  "......amb..am.....",
  "..a...amb..amb....",
  "..am..ambb.amb....",
  "..amb.amb.ammb....",
  "..amb.ammbamb..a..",
  "...amb.ambamb.am..",
  "...amb.amammb.amb.",
  "...ammbamamb.amb..",
  "....ambammmb.amb..",
  "....ambamamb.amb..",
  ".a..ambamambamb...",
  ".am..amammbamb....",
  ".amb.amammbamb....",
  "..amb.ammbamb.....",
  "..ammbammbamb.....",
  "...ambammmmb......",
  "...ammmmmmmb......",
  ".aaaaaaaaaaaaaaa..",
  ".abbbbbbbbbbbbbb..",
  "..ammmmmmmmmmmb...",
  "..amnmmmmmmmmmb...",
  "..amnmmmmmmmmmb...",
  "...ammmmmmmmmb....",
  "...ammmmmmmmmb....",
  "...ammmmmmmmmb....",
  "....ammmmmmmb.....",
  "....bbbbbbbbb.....",
];

/* ── on the bed ────────────────────────────────────────────────────────────── */

/** a cushion stood on the bed: rounded, its top sagging a little between its corners, with
 *  the light along the top of it and its weight at the bottom. `top`: the row its top's on,
 *  a column each. `side`: how far in its sides are, a row each. `crease`: the one fold in it */
function cushion(top: readonly number[], side: readonly number[], [light, mid, dark]: readonly [string, string, string], crease: readonly (readonly [number, number])[]): Rows {
  const [w, h] = [top.length, side.length];
  const g = new Grid(w, h);
  const inside = (i: number, j: number) => i >= 0 && i < w && j < h && j >= top[i] && i >= side[j] && i < w - side[j];
  g.shape(inside, mid, light, dark);
  g.tint(inside, (i, j) => {
    // (the rim keeps its own)
    if (!inside(i - 1, j) || !inside(i + 1, j) || !inside(i, j - 1) || !inside(i, j + 1)) return undefined;
    if (!inside(i + 1, j + 3) || !inside(i + 3, j + 1)) return dark;
    // a long soft shine, thinning away down the side
    const [u, v] = [i - 3, j - top[i] - 3];
    return u >= 0 && v >= 0 && (v === 0 ? u < w * 0.34 : v === 1 ? u < w * 0.22 : u < 2 && v < h * 0.3) ? light : undefined;
  });
  for (const [x, y] of crease) g.set(x, y, dark);
  return g.rows();
}
export const CUSHION = cushion(
  [2, 1, 0, 1, 1, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 2, 2, 2, 1, 1, 0, 1, 2],
  [3, 2, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 2, 3],
  ["a", "m", "b"],
  [[19, 9], [19, 10], [20, 11], [21, 12], [21, 13], [22, 14]],
);
/** a smaller one in front of that */
export const BOLSTER = cushion(
  [2, 1, 0, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 2, 2, 2, 2, 1, 1, 0, 1, 2],
  [3, 2, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 3],
  ["w", "y", "z"],
  [[11, 11], [12, 11], [13, 11], [14, 11], [15, 10], [16, 10], [17, 9]],
);
/** the one under the sleeper's head, lying on its side: full along the middle, and coming to
 *  a point at each end */
export const PILLOW: Rows = (() => {
  const [w, h] = [72, 23];
  const g = new Grid(w, h);
  const edges = (i: number) => {
    const u = ((i + 0.5) / w) * 2 - 1;
    const full = (1 - Math.abs(u) ** 5) ** 0.45;
    const tip = Math.max(0, Math.abs(u) - 0.9) * 40;
    return [Math.round(h / 2 - (h / 2) * full - tip), Math.round(h / 2 + (h / 2 - 1) * full + tip)] as const;
  };
  const inside = (i: number, j: number) => {
    if (i < 0 || i >= w) return false;
    const [top, low] = edges(i);
    return j >= Math.max(0, top) && j <= Math.min(h - 1, low);
  };
  g.shape(inside, "a", "a", "m");
  g.tint(inside, (i, j) => (edges(i)[1] - j < 5 || i > w - 8 ? "m" : undefined));
  // the creases in from its ends, and the seam round the end of it
  g.put(3, 7, ["mm....", "..mmm."]).put(3, 14, ["..mmm.", "mm...."]);
  g.put(w - 10, 7, ["....bb", ".bbb.."]).put(w - 10, 14, [".bbb..", "....bb"]);
  return g.rows();
})();

export const TEDDY: Rows = [
  "...aaa..........aaa...",
  "..ammmb........ammmb..",
  "..amzmbaaaaaaaaamzmb..",
  "..ammmmmmmmmmmmmmmmb..",
  "...ammmmmmmmmmmmmmb...",
  "...ammkkmmmmmmkkmmb...",
  "...ammkkmmmmmmkkmmb...",
  "...ammmmaaaaaammmmb...",
  "...ammmaakkkkaammmb...",
  "....amaaaakkaaaamb....",
  "....ammaakaakaammb....",
  ".....ammaaaaaammb.....",
  "......bbbbbbbbbb......",
  "....ammxxxkkxxxmmb....",
  "...ammmxxxxxxxxmmmb...",
  "..ammmmxxmmmmxxmmmmb..",
  ".ammmbmmmaaaammmbmmmb.",
  "ammmmbmmaaaaaammbmmmmb",
  "ammmbbmmaaaaaammbbmmmb",
  ".abbb.mmmaaaammm.bbbb.",
  "..aaaammmmmmmmmmaaaa..",
  ".ammmmmbbbbbbbbmmmmmb.",
  ".amaaamb......bmaaamb.",
  ".amaaamb......bmaaamb.",
  "..bbbbb........bbbbb..",
];

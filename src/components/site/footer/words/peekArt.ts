/**
 * The things hiding behind the footer's words (`Peek.tsx`), as letter grids
 * in the desk's colours (`DESK_FILL`): greys lit from the upper left, the
 * theme's light only on what's hot or lit. Each is 14 rows or under (42px),
 * so it clears the rows of words above and below.
 *
 * Each is a stack of parts, back to front. A part with a `move` is given that
 * class, and `peek.css` does its one small thing.
 */

export type Part = {
  rows: readonly string[];
  /** where its top-left pixel sits in the object */
  x?: number;
  y?: number;
  move?: string;
  /** hidden below this row, for things that come up out of a slot */
  clip?: number;
};

export type Thing = { w: number; h: number; parts: readonly Part[] };

/** the 3D printer's hot end, laying a layer on a little print */
const NOZZLE: Thing = {
  w: 17,
  h: 14,
  parts: [
    { rows: ["aaaaaaaaaaaaaaaab", "ccccccccccccccccc"], y: 12 },
    { rows: ["yzzzzzzzzzz"], x: 3, y: 11 },
    { rows: ["wxxxxxxxxxy"], x: 3, y: 10, move: "pk-layer" },
    {
      move: "pk-head",
      x: 8,
      rows: [
        "....x....",
        "....y....",
        ".aaaaaaa.",
        ".aeeeeeeb",
        ".akkkkkkb",
        ".aeeeeeeb",
        ".abbbbbbb",
        "..ammmbb.",
        "...ambb..",
        "....mb...",
      ],
    },
  ],
};

/** a toolbox: the lid goes up and the tools come out to be seen */
const TOOLBOX: Thing = {
  w: 16,
  h: 14,
  parts: [
    {
      move: "pk-shut",
      y: 4,
      rows: [
        ".....aaaaaa.....",
        ".....a....b.....",
        ".aaaaaaaaaaaaab.",
        "aeeeeeeeeeeeeeeb",
        "abbbbbbbbbbbbbbb",
      ],
    },
    {
      move: "pk-open",
      rows: [
        ".....aaaaaa.....",
        ".aaaaa....aaaab.",
        ".acccccccccccccb",
        ".acccccccccccccb",
        ".acccccccccccccb",
        ".acccccccccccccb",
        ".akkkkkkkkkkkkkb",
        ".akkkkkkkkkkkkkb",
        ".akkkkkkkkkkkkkb",
      ],
    },
    {
      // a spanner and a screwdriver
      move: "pk-tools",
      x: 3,
      y: 3,
      clip: 9,
      rows: [
        "a..a......",
        "a..a..wxy.",
        "aaaa..wxy.",
        ".am...xyz.",
        ".am....a..",
        ".am....a..",
      ],
    },
    {
      y: 9,
      rows: [
        "aaaaaaaaaaaaaaab",
        "aeeeeeewyeeeeeeb",
        "aeeeeeeyzeeeeeeb",
        "aeeeeeeeeeeeeeeb",
        "bbbbbbbbbbbbbbbb",
      ],
    },
  ],
};

/** a soldering iron on a joint, a wisp of smoke coming off it */
const IRON: Thing = {
  w: 16,
  h: 14,
  parts: [
    {
      rows: [
        "..............a.",
        ".............aeb",
        "............aeeb",
        "...........aeeb.",
        "..........aeeb..",
        ".........wxyb...",
        "........amyz....",
        ".......amb......",
        "......amb.......",
        ".....amb........",
        "....vwb.........",
        "...ammmb........",
        "aaaaaaaaaaaaaaab",
        "ccyzcccccyzccccc",
      ],
    },
    { move: "pk-smoke", x: 1, y: 6, rows: ["..m.", ".m..", ".m..", "..m."] },
    { move: "pk-smoke pk-smoke-2", x: 1, y: 1, rows: [".m..", "..m.", "..m.", ".m..", ".m..", "..b."] },
  ],
};

/** a tennis ball, bouncing */
const BALL: Thing = {
  w: 13,
  h: 14,
  parts: [
    { move: "pk-shadow", x: 3, y: 13, rows: ["ccbbbcc"] },
    {
      move: "pk-ball",
      x: 2,
      y: 4,
      rows: [
        "...wwx...",
        ".wwnxxxx.",
        ".wxnxxxx.",
        "wxnxxxxxy",
        "nnxxxxxnn",
        "xxxxxxnxy",
        ".xxxxnxx.",
        ".xxxxnyz.",
        "...yyz...",
      ],
    },
  ],
};

/** a cat, looking over and blinking */
const CAT: Thing = {
  w: 18,
  h: 14,
  parts: [
    {
      x: 1,
      y: 1,
      rows: [
        ".a............a.",
        ".aa..........ab.",
        ".ada........adb.",
        ".adda......addb.",
        ".aeeeaaaaaaeeeb.",
        "aeeeeeeeeeeeeeeb",
        "aeeeeeeeeeeeeeeb",
        "aeewxeeeeeewxeeb",
        "aeexkeeeeeexkeeb",
        "aeeeeeemmeeeeeeb",
        "aeeeeebeebeeeeeb",
        ".aeeeeeeeeeeeeb.",
        "..bbbbbbbbbbbb..",
      ],
    },
    // whiskers
    { y: 10, rows: ["mm..............mm", "..................", "mm..............mm"] },
    { move: "pk-lids", x: 4, y: 8, rows: ["ee......ee", "bb......bb"] },
  ],
};

/** a plug and its socket, coming together */
const PLUGS: Thing = {
  w: 17,
  h: 14,
  parts: [
    {
      move: "pk-plug",
      y: 4,
      rows: [
        "..aaaaa..",
        "..aeeeb..",
        "..aeeebaa",
        "mmaeeeb..",
        "bbaeeeb..",
        "..aeeebaa",
        "..aeeeb..",
        "..bbbbb..",
      ],
    },
    {
      // one pixel short of the plug, so the prongs still show between them
      move: "pk-socket",
      x: 8,
      y: 4,
      rows: [
        ".aaaaa...",
        "aeeeeeb..",
        "akeeeeb..",
        "aeeeeebmm",
        "aeeeeebbb",
        "akeeeeb..",
        "aeeeeeb..",
        ".bbbbb...",
      ],
    },
    {
      move: "pk-spark",
      x: 4,
      y: 0,
      rows: [
        "x..v..x",
        ".x.v.x.",
        "...w...",
        ".......",
        ".......",
        ".......",
        ".......",
        ".......",
        ".......",
        ".......",
        ".......",
        ".......",
        "...w...",
        ".x...x.",
      ],
    },
  ],
};

/** a little printer, feeding a page out of the top */
const PRINTER: Thing = {
  w: 16,
  h: 14,
  parts: [
    {
      move: "pk-page",
      x: 3,
      clip: 10,
      rows: [
        "vvvvvvvvvv",
        "vkkkkkvvvv",
        "vvvvvvvvvv",
        "vyyyvvvvvv",
        "vbbbbbbbbv",
        "vbbbbbbvvv",
        "vvvvvvvvvv",
        "vyyyvvvvvv",
        "vbbbbbbbbv",
        "vbbbbbvvvv",
      ],
    },
    {
      y: 9,
      rows: [
        "..kkkkkkkkkkkk..",
        "aaaaaaaaaaaaaaab",
        "aeeeeeeeeeeeexeb",
        "aeccccccccccceeb",
        "bbbbbbbbbbbbbbbb",
      ],
    },
  ],
};

/** an envelope that opens on its letter */
const ENVELOPE: Thing = {
  w: 16,
  h: 14,
  parts: [
    {
      move: "pk-open",
      y: 1,
      rows: [
        ".......aa.......",
        ".....aacccb.....",
        "...aaccccccbb...",
        ".aaccccccccccbb.",
        "aaccccccccccccbb",
      ],
    },
    { move: "pk-open", y: 6, rows: ["akkkkkkkkkkkkkkb", "akkkkkkkkkkkkkkb", "akkkkkkkkkkkkkkb"] },
    {
      move: "pk-letter",
      x: 3,
      y: 2,
      clip: 11,
      rows: [
        "vvvvvvvvvv",
        "vvxxvvxxvv",
        "vxxxxxxxxv",
        "vvxxxxxxvv",
        "vvvvxxvvvv",
        "vbbbbbbbbv",
        "vvvvvvvvvv",
        "vbbbbbbvvv",
        "vvvvvvvvvv",
      ],
    },
    {
      y: 6,
      rows: [
        "a..............b",
        "aea..........abb",
        "aeeea......abeeb",
        "aeeeeea..abeeeeb",
        "aeeeeeeaaeeeeeeb",
        "aeeeabeeeebaeeeb",
        "aeabeeeeeeeebaeb",
        "bbbbbbbbbbbbbbbb",
      ],
    },
    {
      move: "pk-shut",
      y: 6,
      rows: [
        "aaaaaaaaaaaaaaab",
        "aeabeeeeeeeebaeb",
        "aeeeabeeeebaeeeb",
        "aeeeeeabbaeeeeeb",
        "aeeeeeexyeeeeeeb",
      ],
    },
  ],
};

export const THINGS = {
  projects: NOZZLE,
  experience: TOOLBOX,
  skills: IRON,
  about: BALL,
  github: CAT,
  linkedin: PLUGS,
  resume: PRINTER,
  email: ENVELOPE,
} satisfies Record<string, Thing>;

export type ThingId = keyof typeof THINGS;

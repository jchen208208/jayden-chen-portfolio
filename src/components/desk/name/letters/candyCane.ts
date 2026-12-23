import { sprite, type LetterArt, type FxPiece } from "../art";

/** a candy cane turned upside down, its crook the J's hook: a fat glossy tube
 *  of white candy, a shine running along its lit side and on round the crook.
 *  The stripes winding round it are in the light, staying across the tube all
 *  the way round the bend; the shine runs over them too */
const CANE = [
  "...........nHG.",
  "..........HnHGy",
  "..........HnHxy",
  "..........Hvxxy",
  "..........xvxxS",
  "..........xvxGS",
  "..........xnHGS",
  "..........HnHGS",
  "..........HnHGy",
  "..........HnHxy",
  "..........Hvxxy",
  "..........xvxxS",
  ".nHG......xvxGS",
  "HnHGS.....xnHGS",
  "HnHGy.....HnHGS",
  "HnHxy.....HnHGy",
  "Hvxxy.....HnHxy",
  "xvxxS.....Hvxxy",
  "xxvHGS...Hvxxxy",
  ".xHnHxxHHnHxGS.",
  ".HHHnvvvnHHHGS.",
  "..HHHxxxHHHGS..",
  "...GHHxxxyGS...",
  ".....GSyyy.....",
];

/** the stripes come round again every 7 px along the tube */
const PERIOD = 7;
/** the rows of the stem that get eaten, and its left edge */
const EATEN = 14;
const STEM_X = 10;
/** row `y` of the stem, on past its top too */
const stem = (y: number) => CANE[y < 1 ? y + PERIOD : y].slice(STEM_X);

/** what's left of the stem after each bite: the first row left in each
 *  column, a scoop from the right, the left, then the right again. Its inside
 *  shows along the scoop, pale, 2 px deep. */
const BITES = [
  [1, 2, 4, 5, 4],
  [8, 9, 9, 8, 6],
  [9, 10, 12, 13, 12],
];
/** when each bite's taken, ms, and how long the half eaten cane waits */
const BITE_AT = [100, 380, 660];
const GROW_AT = 1200;
/** the stem's top row at each step as it grows back, a row too far at last */
const GROWN = [11, 8, 5, 2, -1];
const GROW_STEP = 85;
const WHOLE_AT = GROW_AT + GROWN.length * GROW_STEP;

/** the eaten stretch of the stem in each of its states, `--at` when and
 *  `--for` how long it shows */
function eaten(): FxPiece[] {
  const piece = (rows: string[], y: number, at: number, until: number): FxPiece => ({
    kind: "cane-left",
    ...sprite(rows),
    x: STEM_X,
    y,
    vars: { "--at": `${at}ms`, "--for": `${until - at}ms` },
  });
  const bitten = BITES.map((top, i) => {
    const rows = Array.from({ length: EATEN }, (_, y) =>
      [...stem(y)].map((c, x) => (y < top[x] ? "." : ["n", "v"][y - top[x]] ?? c)).join(""),
    );
    return piece(rows, 0, BITE_AT[i], BITE_AT[i + 1] ?? GROW_AT);
  });
  const growing = GROWN.map((top, i) => {
    const rows = Array.from({ length: EATEN - top }, (_, r) =>
      r ? stem(top + r) : `.${stem(top).slice(1, 4)}.`,
    );
    return piece(rows, top, GROW_AT + i * GROW_STEP, GROW_AT + (i + 1) * GROW_STEP);
  });
  return [...bitten, ...growing];
}

/** the crumbs each bite drops: which bite, where from, how far each hops
 *  sideways, and the row it lands on (the crook's inside, or the ground) */
const CRUMBS: readonly { bite: number; x: number; y: number; dx: number; floor: number; rows: string[] }[] = [
  { bite: 0, x: 14, y: 2, dx: 1, floor: 23, rows: ["n"] },
  { bite: 0, x: 11, y: 0, dx: -2, floor: 17, rows: ["nx", "x."] },
  { bite: 0, x: 11, y: 2, dx: -1, floor: 18, rows: ["H"] },
  { bite: 1, x: 10, y: 6, dx: -2, floor: 17, rows: [".n", "xx"] },
  { bite: 1, x: 9, y: 4, dx: -1, floor: 18, rows: ["H"] },
  { bite: 1, x: 13, y: 6, dx: 1, floor: 23, rows: ["x"] },
  { bite: 2, x: 14, y: 10, dx: 1, floor: 23, rows: ["n"] },
  { bite: 2, x: 11, y: 8, dx: -2, floor: 17, rows: ["nx", ".x"] },
  { bite: 2, x: 10, y: 8, dx: -1, floor: 18, rows: ["H"] },
];

function crumbs(): FxPiece[] {
  return CRUMBS.map(({ bite, x, y, dx, floor, rows }) => ({
    kind: "cane-crumb",
    ...sprite(rows),
    x,
    y,
    vars: { "--at": `${BITE_AT[bite]}ms`, "--dx": dx, "--drop": floor - y },
  }));
}

export const CANDY_CANE: LetterArt = {
  // the stretch of stem that gets eaten is a piece
  art: sprite(CANE.map((row, y) => (y < EATEN ? row.slice(0, STEM_X) + "....." : row))),
  // hovered, it's eaten down from the top in three bites, dropping crumbs;
  // then it grows back up, a row too tall, and settles
  fx: {
    name: "cane-bites",
    over: [
      {
        kind: "cane-whole",
        ...sprite(CANE.slice(0, EATEN).map((row) => row.slice(STEM_X))),
        x: STEM_X,
        y: 0,
        vars: { "--at": `${BITE_AT[0]}ms`, "--for": `${WHOLE_AT - BITE_AT[0]}ms` },
      },
      ...eaten(),
      ...crumbs(),
    ],
    ms: GROW_AT,
    back: WHOLE_AT - GROW_AT + 125,
  },
};

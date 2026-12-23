import { toPaths } from "@/components/desk/sections/pixelArt";
import { DESK_GREYS } from "@/components/desk/pixel/palette";

/**
 * The footer's monitor as pixel art, in the desk's greys: the desk's own
 * Projects screen (`scripts/desk-pixels.mjs`), pixel for pixel at its
 * corners, drawn wide and given a chin deep enough for a power button.
 */

/** screen px per art pixel: the size the desk's are, parked just above */
export const PX = 3;

/** the frame's rim, in art pixels, and how much deeper its chin is */
const EDGE = 5;
const CHIN = 10;

const times = (n: number, row: string) => Array.from({ length: n }, () => row);

/**
 * The frame, cut to be stretched (`border-image`): a corner of `EDGE` pixels,
 * the one row or column that repeats, a corner. `.` is the glass.
 */
const FRAME = [
  "..aaaaaaa..",
  ".aeeeeeeeaa",
  "aeeebbbeeeb",
  "aeeb...aeeb",
  "aeb.....aeb",
  "aeb.....aeb",
  "aeea...aeeb",
  "aeeeaaaeeeb",
  ...times(CHIN, "aeeeeeeeeeb"),
  ".aeeeeeeebb",
  "..abbbbbb..",
];

/** the neck and foot, as wide for the screen as the desk's are */
const NECK = 34;
const FOOT = 96;
const between = (n: number) => " ".repeat((FOOT - n) / 2);
const STAND = [
  `${between(NECK)}k${"k".repeat(NECK - 2)}k`,
  ...times(5, `${between(NECK)}a${"e".repeat(NECK - 2)}b`),
  ` ${"a".repeat(FOOT - 2)}`,
  ...times(2, `a${"e".repeat(FOOT - 2)}b`),
  `a${"b".repeat(FOOT - 1)}`,
];

/** the power button's sign */
const POWER = ["...p...", ".p.p.p.", "p..p..p", "p.....p", "p.....p", ".p...p.", "..ppp.."];

const image = (rows: readonly string[]) => {
  const [w, h] = [rows[0].length, rows.length];
  const paths = toPaths(rows, DESK_GREYS).map(({ letter, d }) => {
    const fill = DESK_GREYS[letter as keyof typeof DESK_GREYS];
    return `<path fill="${fill}" d="${d}"/>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * PX}" height="${h * PX}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${paths.join("")}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};

/** the frame as a CSS border: `EDGE` round the top and sides, and the chin */
const [side, foot] = [EDGE * PX, (EDGE - 1 + CHIN) * PX];
export const FRAME_BORDER = {
  borderStyle: "solid",
  borderColor: "transparent",
  borderWidth: `${side}px ${side}px ${foot}px`,
  borderImage: `${image(FRAME)} ${side} ${side} ${foot} / ${side}px ${side}px ${foot}px stretch`,
} as const;
/** the chin's height, in px */
export const CHIN_PX = foot;

export const STAND_ART = { w: FOOT, h: STAND.length, paths: toPaths(STAND, DESK_GREYS) };
export const POWER_ART = { w: POWER[0].length, h: POWER.length, d: toPaths(POWER, { p: "" })[0].d };

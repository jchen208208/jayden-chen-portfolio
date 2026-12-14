import { LOTUS_FRAMES, LOTUS_W } from "./lotusFrames";

/**
 * The lotus's frames (`lotusFrames`) as it stands in the footer's pond
 * (`FooterPond`): its pads and their bit of water cleared away and its stem
 * run on down to the art's foot — the pond's own surface — so the flower
 * stands up out of the pond, and the pond floats the leaves on its surface
 * itself rather than leaving them hanging over it.
 */

/** the first row of the pads: below it only the stem stays */
const PADS_TOP = 41;
/** the columns the stem comes down through */
const STEM_FROM = 90;
const STEM_TO = 97;
/** the stem's last row in the art; below it, it's run on down like this:
 *  its lit side at `STEM_COL`, its shadowed side just right of it */
const STEM_FOOT = 46;
export const STEM_COL = 92;
/** the row the art's water starts at — where the stem met it before the
 *  pads came off: the footer's pond puts its surface here */
export const WATER_ROW = STEM_FOOT + 1;
const STEM = ".".repeat(STEM_COL) + "bc" + ".".repeat(LOTUS_W - STEM_COL - 2);

export const LOTUS_AFLOAT: readonly (readonly string[])[] = LOTUS_FRAMES.map((rows) =>
  rows.map((row, y) => {
    if (y < PADS_TOP) return row;
    if (y > STEM_FOOT) return STEM;
    return ".".repeat(STEM_FROM) + row.slice(STEM_FROM, STEM_TO) + ".".repeat(LOTUS_W - STEM_TO);
  }),
);

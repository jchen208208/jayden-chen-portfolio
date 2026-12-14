import { LOTUS_FRAMES, LOTUS_W } from "./lotusFrames";

/**
 * The lotus's frames (`lotusFrames`) for when the footer's pond is seen side
 * on (`pondSide`): its pads and their bit of water cleared away and its stem
 * run on down to the art's foot — the pond's own surface — so the flower
 * stands up out of the pond, and the pond floats the pads on its surface
 * itself rather than leaving them hanging over it.
 */

/** the first row of the pads: below it only the stem stays */
const PADS_TOP = 41;
/** the columns the stem comes down through */
const STEM_FROM = 90;
const STEM_TO = 97;
/** the stem's last row in the art; below it, it's run on down like this */
const STEM_FOOT = 46;
const STEM = ".".repeat(92) + "bc" + ".".repeat(LOTUS_W - 94);

export const LOTUS_AFLOAT: readonly (readonly string[])[] = LOTUS_FRAMES.map((rows) =>
  rows.map((row, y) => {
    if (y < PADS_TOP) return row;
    if (y > STEM_FOOT) return STEM;
    return ".".repeat(STEM_FROM) + row.slice(STEM_FROM, STEM_TO) + ".".repeat(LOTUS_W - STEM_TO);
  }),
);

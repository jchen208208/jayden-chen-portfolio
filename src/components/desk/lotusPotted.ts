import { LOTUS_FRAMES, LOTUS_H, LOTUS_W } from "./lotusFrames";

/**
 * The lotus's frames (`lotusFrames`) as it stands over the footer's other
 * scenes, which have no pond for it: its pads and their bit of water cleared
 * away, and the stem coming up out of a bowl like the desk's plant pots,
 * whose foot is the art's last row — so it stands on whatever the scene's
 * top edge is, instead of its pads hanging in the air.
 */

/** the first row of the pads: below it only the stem stays */
const PADS_TOP = 41;
/** the columns the stem comes down through */
const STEM_FROM = 90;
const STEM_TO = 97;
/** the bowl's left edge, centring it on the stem */
const BOWL_LEFT = 80;

const BOWL = [
  ".aaaaaaaaaaaaaaaaaaaaaaaaaa.",
  "aecccceeeeeeeeeeeeeeeeeeeeeb",
  ".bbbbbbbbbbbbbbbbbbbbbbbbbb.",
  ".aeecccceeeeeeeeeeeeeeeeeeb.",
  ".aeecccceeeeeeeeeeeeeeeeceb.",
  "..aecccceeeeeeeeeeeeeeeceb..",
  "..aeecccceeeeeeeeeeeeeeceb..",
  "...aecccceeeeeeeeeeeeeceb...",
  "....beccceeeeeeeeeeeeceb....",
  "......bbbbbbbbbbbbbbbb......",
  "........beccceeeeeeb........",
  "........beccceeeeeeb........",
] as const;
const BOWL_TOP = LOTUS_H - BOWL.length;

export const LOTUS_POTTED: readonly (readonly string[])[] = LOTUS_FRAMES.map((rows) =>
  rows.map((row, y) => {
    if (y < PADS_TOP) return row;
    if (y >= BOWL_TOP) {
      return ".".repeat(BOWL_LEFT) + BOWL[y - BOWL_TOP].padEnd(LOTUS_W - BOWL_LEFT, ".");
    }
    return ".".repeat(STEM_FROM) + row.slice(STEM_FROM, STEM_TO) + ".".repeat(LOTUS_W - STEM_TO);
  }),
);

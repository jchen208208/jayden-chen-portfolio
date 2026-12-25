/** how tall the wall is, and how far what's stuck up goes over the top of
 *  that, px. Its foot's level with the foot of the sign-off's words, so it only
 *  ever reaches up past them (`DeskStage`). */
export const STAGE = { h: 210, over: 26 } as const;

/** how much slower than the page each thing goes (`desk/parallax`), the further
 *  back the more. The shelf's front, and the tape on it, go with the page. Its
 *  back's at `back`, so its top shows until it's come up level with you, and
 *  what's stood on it is somewhere between the two. Then there's what's up on
 *  the wall behind it. The pile's a bit in front of it all. */
export const SLOWER = {
  pile: -0.006,
  camera: 0.004,
  pads: 0.014,
  bun: 0.026,
  cup: 0.036,
  vase: 0.046,
  back: 0.055,
  note: 0.078,
  photo: 0.106,
  film: 0.128,
} as const;

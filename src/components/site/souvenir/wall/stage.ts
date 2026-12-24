/** how tall the wall is, and how far what's stuck up goes over the top of
 *  that, px. Its foot's level with the foot of the sign-off's words, so it only
 *  ever reaches up past them (`DeskStage`). */
export const STAGE = { h: 210, over: 26 } as const;

/** how near each thing is (`desk/lag`), 0 to 1, from the back of the wall to
 *  the front of the shelf. What's stood in, on or against something's as near
 *  as that is. */
export const DEPTH = {
  film: 0,
  photo: 0.08,
  note: 0.16,
  vase: 0.26,
  bun: 0.34,
  cup: 0.42,
  pads: 0.5,
  shelf: 0.56,
  camera: 0.74,
  tape: 0.88,
  pile: 1,
} as const;

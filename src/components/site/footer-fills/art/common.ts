/**
 * What the footer's gutter fills share (on trial on the dev board in
 * `FooterFill`): the gutter as a grid of art pixels, `PX` screen px each —
 * the desk's scale.
 *
 * Nothing here touches React or the DOM, so a plain script (`npx jiti`) can
 * run a fill out for a look.
 */

export type Side = "left" | "right";

/** a gutter, in whole art pixels */
export type Area = { cols: number; rows: number; side: Side };

/** art pixels every fill keeps clear beside the text: 24px, or 12px in a
 *  narrow gutter (a 1280px window, and phones, which fit that) */
export const textClear = (a: { cols: number }) => (a.cols < 40 ? 3 : 6);

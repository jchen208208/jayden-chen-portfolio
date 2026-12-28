/** Development only: how what's drawn from a scroll glides after it, so that it
 *  doesn't go in a wheel's steps. */

/** how quickly it catches up, a ms */
const CATCH_UP = 0.009;
/** the longest there can be between two frames, ms: after that it's just slow */
const LONGEST = 50;

/** how much of the way there it goes in `gap` ms */
export const caughtUp = (gap: number) => 1 - Math.exp(-Math.min(LONGEST, gap) * CATCH_UP);

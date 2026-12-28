/** Development only: what's drawn from a scroll, gliding after it, so that it
 *  doesn't go in a wheel's steps. */

/** how quickly it catches up, a ms */
const CATCH_UP = 0.009;
/** the longest there can be between two frames, ms: after that it's just slow */
const LONGEST = 50;

/** how much of the way there it goes in `gap` ms */
export const caughtUp = (gap: number) => 1 - Math.exp(-Math.min(LONGEST, gap) * CATCH_UP);

/** so near that it's there */
const THERE = 0.004;

/** calls `draw` with a number that glides to whatever it's sent `to`: it's slow to
 *  start as well as to stop, however suddenly it's sent there */
export function glide(draw: (at: number) => void) {
  let [to, half, at] = [0, 0, 0];
  let [raf, last] = [0, 0];
  const step = (now: number) => {
    const share = caughtUp(last ? now - last : 16);
    last = now;
    // (it goes after something that goes after that)
    half += (to - half) * share;
    at += (half - at) * share;
    if (Math.abs(to - half) < THERE && Math.abs(to - at) < THERE) half = at = to;
    raf = at === to ? 0 : requestAnimationFrame(step);
    if (!raf) last = 0;
    draw(at);
  };
  return {
    to(next: number) {
      to = next;
      if (at !== to || half !== to) raf ||= requestAnimationFrame(step);
    },
    /** as it is, on something that's another size, say */
    again: () => draw(at),
    stop: () => cancelAnimationFrame(raf),
  };
}

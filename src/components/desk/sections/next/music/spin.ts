/** What goes round: the cassette's reels. */

/** where a line comes onto something it's to go round, in turns from its right the
 *  way a clock goes: near enough at its left, on its way up */
export const ONTO = 0.54;
/** how far round something is from there: 0 to 1 */
export const turnOf = (dx: number, dy: number) => (Math.atan2(dy, dx) / (Math.PI * 2) + 2 - ONTO) % 1;

/** keeps something going round for as long as a song's on. `turn`'s told how far
 *  it's gone since, in turns, and that's kept once it's stopped */
export function spinner(turn: () => void) {
  let raf = 0;
  let last = 0;
  const it = { gone: 0, on: false, set, stop: () => cancelAnimationFrame(raf) };
  const tick = (now: number) => {
    // 33⅓ a minute
    it.gone += (Math.min(50, now - last) / 60000) * 33.3;
    last = now;
    turn();
    raf = it.on ? requestAnimationFrame(tick) : 0;
  };
  function set(on: boolean) {
    if (on === it.on) return;
    it.on = on;
    cancelAnimationFrame(raf);
    last = performance.now();
    if (on) raf = requestAnimationFrame(tick);
  }
  return it;
}

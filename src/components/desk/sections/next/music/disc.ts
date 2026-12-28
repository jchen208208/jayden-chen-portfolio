import { Easel } from "../easel";

/** a groove that's still being cut into it: one line, from its edge in to what's
 *  printed on it */
export type Groove = {
  /** how many times round it's got, up to `TURNS`. There's only record where it's been */
  turns: number;
  /** what the line's drawn in, till it's only a groove like the others */
  ink?: string;
  /** how much there is of what's printed on it, 0 to 1 */
  label: number;
};
export const TURNS = 6;
const LABEL = 0.36;

/** where a line comes onto something it's to go round, in turns from its right the
 *  way a clock goes: near enough at its left, on its way up */
export const ONTO = 0.54;
/** how far round something is from there: 0 to 1 */
export const turnOf = (dx: number, dy: number) => (Math.atan2(dy, dx) / (Math.PI * 2) + 2 - ONTO) % 1;

/** A record, `r` across from its middle, turned `angle`: the light on its
 *  grooves stays where it is, and what's printed on it goes round. `face`: its
 *  cover (`many` pixels each way), for what's printed on it */
export function disc(easel: Easel, cx: number, cy: number, r: number, angle: number, face: Uint32Array | undefined, many: number, groove?: Groove) {
  const label = r * LABEL;
  const printed = label * (groove?.label ?? 1);
  const gap = (r - label) / TURNS;
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  easel.shape(cx - r - 1, cy - r - 1, r * 2 + 3, r * 2 + 3, (i, j) => {
    const [x, y] = [i + 0.5 - cx, j + 0.5 - cy];
    const d = Math.hypot(x, y);
    if (d > r) return;
    if (groove && d > printed) {
      const round = turnOf(x, y);
      const laps = Math.min(TURNS, (r - d) / gap) - round;
      if (Math.max(0, Math.floor(laps)) + round > groove.turns) return;
      const nearest = Math.max(0, Math.round(laps));
      if (groove.ink && d > label && Math.abs(laps - nearest) * gap < 0.8 && nearest + round <= groove.turns) return groove.ink;
    }
    if (d > r - 1.2) return x + y < 0 ? "a" : "b";
    if (d < 1.8 && printed > 3) return "k";
    if (d < printed) {
      const [u, v] = [(x * c + y * s) / label, (-x * s + y * c) / label];
      if (d > printed - 1) return "k";
      if (face) {
        const at = Math.min(many - 1, Math.floor(((v * 0.96 + 1) / 2) * many)) * many + Math.min(many - 1, Math.floor(((u * 0.96 + 1) / 2) * many));
        easel.put(i, j, face[at]);
        return;
      }
      return u > 0 ? "x" : "y";
    }
    // two fans of light across it, from the upper left
    const fan = Math.abs(Math.cos(Math.atan2(y, x) + 2.2));
    const ridge = Math.floor(d) % 3 === 0;
    if (fan > 0.975) return ridge ? "b" : "m";
    if (fan > 0.92) return ridge ? "c" : "b";
    // where a song ends
    if (Math.abs(d - r * 0.62) < 0.6 || Math.abs(d - r * 0.82) < 0.6) return "0";
    return ridge ? "1" : Easel.dots(i, j, (fan - 0.6) * 1.2) ? "c" : "e";
  });
}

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

import { Easel } from "../easel";

/** A record, `r` across from its middle, turned `angle`: the light on its
 *  grooves stays where it is, and what's printed on it goes round. `face`: its
 *  cover (`many` pixels each way), for what's printed on it. `thin`: how much of
 *  its width's seen, 0 edge on to 1 */
export function disc(easel: Easel, cx: number, cy: number, r: number, angle: number, face: Uint32Array | undefined, many: number, thin = 1) {
  const wide = Math.max(1.5, r * thin);
  const label = r * 0.36;
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  easel.shape(cx - wide - 1, cy - r - 1, wide * 2 + 3, r * 2 + 3, (i, j) => {
    const [x, y] = [((i + 0.5 - cx) / wide) * r, j + 0.5 - cy];
    const d = Math.hypot(x, y);
    if (d > r) return;
    if (thin < 0.12) return x < 0 ? "a" : "b";
    if (d > r - 1.2) return x + y < 0 ? "a" : "b";
    if (d < 1.8) return "k";
    if (d < label) {
      const [u, v] = [(x * c + y * s) / label, (-x * s + y * c) / label];
      if (d > label - 1) return "k";
      if (face) {
        const at = Math.min(many - 1, Math.floor(((v * 0.96 + 1) / 2) * many)) * many + Math.min(many - 1, Math.floor(((u * 0.96 + 1) / 2) * many));
        easel.put(i, j, face[at]);
        return;
      }
      return u > 0 ? "x" : "y";
    }
    // two fans of light across it, from the upper left
    const fan = Math.abs(Math.cos(Math.atan2(y, x) + 2.2));
    const groove = Math.floor(d) % 3 === 0;
    if (fan > 0.975) return groove ? "b" : "m";
    if (fan > 0.92) return groove ? "c" : "b";
    // where a song ends
    if (Math.abs(d - r * 0.62) < 0.6 || Math.abs(d - r * 0.82) < 0.6) return "0";
    return groove ? "1" : Easel.dots(i, j, (fan - 0.6) * 1.2) ? "c" : "e";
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

import type { AwardObject } from "@/lib/site";
import { BACK, SHINE_MS } from "../awardShine";
import { STEPS } from "./ink";
import { frameAt } from "./moves";

/**
 * An award's clockwork: what it looks like from moment to moment. Hovering
 * starts its move (`moves.ts`), which plays to its end whatever the pointer
 * does next; the ball landing on it makes it dip and hop. Either brightens it
 * (`ink.ts`) for as long as it lasts, and the pointer for as long as it's
 * there.
 */

/** which frame of its move it's on, how far into its shine, and how high it is */
export type Look = { frame: number | null; step: number; up: number };
export const AT_REST: Look = { frame: null, step: 0, up: 0 };

/** a hit: a dip, the hop after it, and how long it stays bright, ms */
const DIP = 70;
const HOP = 360;
const GLOW = 900;

export type AwardPlayer = ReturnType<typeof playAward>;

/** `still`: reduced motion, where all it does is brighten */
export function playAward(object: AwardObject, show: (look: Look) => void, still: boolean) {
  let over = false;
  let move: number | null = null;
  let hit: number | null = null;
  let lit = 0;
  let shown = AT_REST;
  let raf = 0;
  let last = 0;

  const see = (look: Look) => {
    if (look.frame === shown.frame && look.step === shown.step && look.up === shown.up) return;
    shown = look;
    show(look);
  };
  const tick = (time: number) => {
    // a tab that's been away doesn't jump ahead
    const dt = Math.min(50, Math.max(0, time - last));
    last = time;
    if (move !== null) move += dt;
    if (hit !== null) hit += dt;
    const frame = move === null ? null : frameAt(object, move);
    if (frame === null) move = null;
    if (hit !== null && hit > GLOW) hit = null;
    const bright = over || move !== null || hit !== null;
    lit = bright ? Math.min(SHINE_MS, lit + dt) : Math.max(0, lit - dt * BACK);
    const hop = hit === null ? 0 : (hit - DIP) / HOP;
    see({ frame, step: Math.round((lit / SHINE_MS) * STEPS), up: hit !== null && hop < 0 ? -1 : hop > 0 && hop < 1 ? Math.round(4 * hop * (1 - hop) * 6) : 0 });
    raf = move !== null || hit !== null || lit !== (bright ? SHINE_MS : 0) ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };

  return {
    hover(on: boolean) {
      over = on;
      if (still) return see({ ...AT_REST, step: on ? STEPS : 0 });
      if (on) move ??= 0;
      wake();
    },
    hit() {
      if (still) return;
      hit = 0;
      wake();
    },
    stop() {
      cancelAnimationFrame(raf);
      see(AT_REST);
    },
  };
}

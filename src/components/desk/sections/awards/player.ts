import { STEPS } from "./ink";
import { frameAt, type Mover } from "./moves";

/**
 * The clockwork of an award, or a piece of gear: what it looks like from moment
 * to moment. Hovering starts its move (`moves.ts`), which plays to its end
 * whatever the pointer does next. It's brighter (`ink.ts`) for as long as that
 * lasts, and for as long as the pointer's there.
 */

/** how long the light takes to cross it, ms, and how much faster it goes back */
const SHINE_MS = 520;
const BACK = 1.7;

/** which frame of its move it's on, and how far into its shine */
export type Look = { frame: number | null; step: number };
export const AT_REST: Look = { frame: null, step: 0 };

export type MovePlayer = ReturnType<typeof playMove>;

/** `still`: reduced motion, where all it does is brighten */
export function playMove(it: Mover, show: (look: Look) => void, still: boolean) {
  let over = false;
  let move: number | null = null;
  let lit = 0;
  let shown = AT_REST;
  let raf = 0;
  let last = 0;

  const see = (look: Look) => {
    if (look.frame === shown.frame && look.step === shown.step) return;
    shown = look;
    show(look);
  };
  const tick = (time: number) => {
    // a tab that's been away doesn't jump ahead
    const dt = Math.min(50, Math.max(0, time - last));
    last = time;
    if (move !== null) move += dt;
    const frame = move === null ? null : frameAt(it, move);
    if (frame === null) move = null;
    const bright = over || move !== null;
    lit = bright ? Math.min(SHINE_MS, lit + dt) : Math.max(0, lit - dt * BACK);
    see({ frame, step: Math.round((lit / SHINE_MS) * STEPS) });
    raf = move !== null || lit !== (bright ? SHINE_MS : 0) ? requestAnimationFrame(tick) : 0;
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
    stop() {
      cancelAnimationFrame(raf);
      see(AT_REST);
    },
  };
}

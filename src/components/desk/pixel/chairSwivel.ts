/**
 * A swivel of the desk chair's top (`DeskChair`) — as if someone sitting in
 * it shifted — planned from a random recipe and played back as frames of
 * `CHAIR`'s sheet, counted from the chair as it stands (0) out to `reach`
 * frames either way. Pure, and imports nothing, so Node can load it.
 *
 * Each swivel turns one way, holds a moment, and may swing back past the
 * middle to the other side (up to three swings, often dying down), sometimes
 * overshooting the middle by a frame before it settles there. Frames step
 * at a random pace, a little slower at the start and end of each leg so the
 * turn eases in and out.
 *
 * A nudge (a hover) is the same, only slight: one frame either way, held a
 * beat, sometimes a wobble back past the middle, then home.
 */

export type Swivel = {
  /** the frame from each time on, ms from the start */
  steps: { frame: number; at: number }[];
  total: number;
};

/** a hold at the end of a swing (ms, a random wait in this range) */
const HOLD_MS: [number, number] = [150, 800];
/** a hold on an overshoot */
const OVERSHOOT_MS: [number, number] = [60, 140];
/** a frame's time on a turn (ms, a random pace in this range) */
const STEP_MS: [number, number] = [80, 110];
/** the first and last frame of a leg take this much longer */
const EASE = 1.5;

const between = (rand: () => number, [lo, hi]: [number, number]) => lo + rand() * (hi - lo);

export function planSwivel(rand: () => number, reach: number): Swivel {
  const dir = rand() < 0.5 ? -1 : 1;
  const swings = rand() < 0.45 ? 1 : rand() < 0.75 ? 2 : 3;
  const step = between(rand, STEP_MS);
  // where each leg turns to, and how long it holds there
  const legs: { to: number; hold: number }[] = [];
  let amp = rand() < 0.55 ? reach : Math.max(1, reach - 1);
  for (let s = 0; s < swings; s++) {
    legs.push({ to: (s % 2 ? -dir : dir) * amp, hold: between(rand, HOLD_MS) });
    if (amp > 1 && rand() < 0.5) amp--;
  }
  const last = legs[legs.length - 1].to;
  if (rand() < 0.35) legs.push({ to: -Math.sign(last), hold: between(rand, OVERSHOOT_MS) });
  return fromLegs(legs, step);
}

/** a nudge's hold at the end of its turn (ms, a random wait in this range) */
const NUDGE_HOLD_MS: [number, number] = [120, 280];

/** a slight swivel — a frame one way, held, maybe a wobble the other way —
 *  for a hover */
export function planNudge(rand: () => number): Swivel {
  const dir = rand() < 0.5 ? -1 : 1;
  const legs = [{ to: dir, hold: between(rand, NUDGE_HOLD_MS) }];
  if (rand() < 0.4) legs.push({ to: -dir, hold: between(rand, OVERSHOOT_MS) });
  return fromLegs(legs, between(rand, STEP_MS));
}

/** legs (each a frame to turn to, and a hold there) as frames in time,
 *  ending back at the middle */
function fromLegs(turns: { to: number; hold: number }[], step: number): Swivel {
  const legs = [...turns, { to: 0, hold: 0 }];
  const steps: Swivel["steps"] = [{ frame: 0, at: 0 }];
  let at = 0;
  let frame = 0;
  for (const { to, hold } of legs) {
    const n = Math.abs(to - frame);
    const d = Math.sign(to - frame);
    for (let i = 1; i <= n; i++) {
      at += step * (i === 1 || i === n ? EASE : 1);
      frame += d;
      steps.push({ frame, at });
    }
    at += hold;
  }
  return { steps, total: at };
}

/** the frame `t` ms into a swivel */
export function swivelAt(plan: Swivel, t: number): number {
  let frame = 0;
  for (const s of plan.steps) {
    if (s.at > t) break;
    frame = s.frame;
  }
  return frame;
}

/**
 * Whose turn it is in the footer, one at a time: everybody once, in a
 * shuffled order, before anybody's on again. It's kept here, not in a scene,
 * so it carries on when one's remade (a resize) or the page is left and come
 * back to. And getting on and off: down behind the floor line, and up again.
 */

import { shuffled } from "./actor";
import { NAMES, type Name } from "./sprites";

/** goes through a list shuffled, over and over, never the same one twice running */
export function deck<T>(all: readonly T[]) {
  let left: T[] = [];
  let on: T | undefined;
  const next = (): T => {
    if (!left.length) {
      left = shuffled(all);
      if (left[0] === on) left.push(left.shift()!);
    }
    on = left.shift()!;
    return on;
  };
  return { next, now: (): T => on ?? next() };
}

const cast = deck<Name>(NAMES);
export const onNow = cast.now;
export const nextOn = cast.next;

/** how many rows of each show, from the top, when they're only peeking: down
 *  to just under the eyes */
export const PEEK: Record<Name, number> = {
  wick: 33,
  drizzle: 32,
  tock: 36,
  crumb: 37,
  fathom: 36,
  cinder: 34,
  naruto: 36,
  edward: 37,
  mob: 34,
  kaneki: 37,
  eren: 35,
};

/** how far down behind the line somebody is, in rows, on their way to where
 *  they're going: quick to drop, and a little too high as they come up */
export class Sunk {
  private from: number;
  private to: number;
  private t = 1;
  private ms = 1;
  private then: (() => void) | null = null;
  constructor(public at: number) {
    this.from = this.to = at;
  }
  get still() {
    return this.t >= this.ms;
  }
  go(to: number, ms: number, then?: () => void) {
    [this.from, this.to, this.t, this.ms, this.then] = [this.at, to, 0, ms, then ?? null];
  }
  step(dt: number) {
    if (this.still) return;
    this.t = Math.min(this.ms, this.t + dt);
    const u = this.t / this.ms;
    const eased = this.to > this.from ? u * u : 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2;
    this.at = this.from + (this.to - this.from) * eased;
    if (!this.still) return;
    this.at = this.to;
    const { then } = this;
    this.then = null;
    then?.();
  }
}

/**
 * Holding a sign: one of the cast in the corner with a sign on a stick
 * (`Sign.tsx`, drawn behind them). Pressed, they do their move, then they're
 * down behind the floor, and the next comes up with theirs.
 */

import { Actor, perform } from "../cast/actor";
import type { Scene, Stage } from "../cast/CastStage";
import type { Name } from "../cast/sprites";
import { nextOn, onNow, Sunk } from "../cast/turns";
import { STAND } from "./Corner";

export const SIGN_ROWS = 100;
const UP = 300;
const DUCK = 190;
const EMPTY = 280;
/** how long after a move they stay for */
const AFTER = 260;
/** every so often they give the sign a couple of pumps */
const PUMP_EVERY = [5000, 9000] as const;
const PUMP = 520;

const between = ([a, b]: readonly [number, number]) => a + Math.random() * (b - a);

export type Held = {
  /** whose sign it is now */
  name: (name: Name, tall: number) => void;
  /** how far down it is from where it's held, in rows */
  at: (down: number) => void;
};

export function makeSign({ cast, floor, reduced }: Stage, sign: Held): Scene {
  let who: Actor;
  const depth = new Sunk(0);
  let going = false;
  let empty = 0;
  /** they've been asked to go, once their move's done */
  let after = 0;
  let asked = false;
  let pump = 0;
  let wait = between(PUMP_EVERY);
  const down = () => SIGN_ROWS;

  const put = () => {
    who = new Actor(cast[onNow()], STAND, 0);
    sign.name(who.sprite.name, who.sprite.h);
    going = asked = false;
    after = pump = 0;
  };
  const place = () => {
    const lift = pump > 0 ? Math.round(3 * Math.abs(Math.sin((pump / PUMP) * Math.PI * 2))) : 0;
    sign.at(Math.round(depth.at) - lift);
  };
  const come = () => {
    put();
    depth.at = reduced ? 0 : down();
    if (!reduced) depth.go(0, UP);
  };
  const leave = () => {
    going = true;
    asked = false;
    if (reduced) {
      nextOn();
      come();
      return;
    }
    depth.go(down(), DUCK, () => {
      nextOn();
      empty = EMPTY;
    });
  };
  put();
  if (!reduced) depth.at = down();
  place();

  return {
    arrive() {
      if (!reduced && !going) depth.go(0, UP);
    },
    away() {
      nextOn();
      put();
      empty = 0;
      depth.go(reduced ? 0 : down(), 0);
      depth.at = reduced ? 0 : down();
      place();
    },
    step(dt) {
      if (!reduced || who.moving) who.step(dt);
      if (asked && !who.moving && (after -= dt) <= 0) leave();
      if (reduced) return place();
      depth.step(dt);
      if (empty > 0 && (empty -= dt) <= 0) come();
      pump = Math.max(0, pump - dt);
      if (depth.still && !going && !who.moving && (wait -= dt) <= 0) {
        wait = between(PUMP_EVERY);
        pump = PUMP;
      }
      place();
    },
    draw(ctx) {
      who.y = Math.round(depth.at);
      if (who.y < who.sprite.h + 4) who.draw(ctx, floor);
    },
    hover: (x, y) => (!going && !asked && who.hit(x, y, floor) ? who : null),
    tap(x, y) {
      if (going || asked || !depth.still || !who.hit(x, y, floor)) return;
      perform(who, [who]);
      asked = true;
      after = AFTER;
      pump = 0;
    },
  };
}

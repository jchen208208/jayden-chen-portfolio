/**
 * Peeking: one of the cast behind the footer's floor line, all hair and eyes.
 * Come close and they're up to see who it is, and do their move. Pressed,
 * they're off, and somebody else comes up.
 */

import { Actor, perform } from "../cast/actor";
import type { Scene, Stage } from "../cast/CastStage";
import { nextOn, onNow, PEEK, Sunk } from "../cast/turns";
import { STAND } from "./Corner";

/** how tall the stage is: their tallest move */
export const PEEK_ROWS = 92;
const UP = 260;
const SINK = 320;
const DUCK = 130;
/** how long nobody's there, between two of them */
const EMPTY = 260;
/** from all the way up to their move */
const BEAT = 160;
/** how long they stay up once the mouse has gone, or a finger's tapped them */
const STAY = 700;
const STAY_TAPPED = 3600;
/** how often they come up somewhere else, and how far off the middle */
const MOVE_ON = [7000, 13000] as const;
const STRAY = 24;

const between = ([a, b]: readonly [number, number]) => a + Math.random() * (b - a);

export function makePeeking({ cast, floor, reduced }: Stage): Scene {
  let who = new Actor(cast[onNow()], STAND, 0);
  const all = () => who.sprite.h + 3;
  const low = () => who.sprite.h - PEEK[who.sprite.name];
  const depth = new Sunk(reduced ? low() : all());
  let here = false;
  let near = false;
  /** on their way down, for someone else (or somewhere else) */
  let going = false;
  let empty = 0;
  let up = false;
  let stay = 0;
  let beat = 0;
  let wander = between(MOVE_ON);

  const rise = () => {
    if (up || going) return;
    up = true;
    if (reduced) {
      depth.at = 0;
      return;
    }
    depth.go(0, UP, () => (beat = BEAT));
  };
  const sink = () => {
    up = false;
    beat = 0;
    if (reduced) depth.at = low();
    else depth.go(low(), SINK);
  };
  const settle = () => {
    if (near || stay > 0) rise();
    else depth.go(low(), UP + 80);
  };
  const come = (x: number) => {
    who = new Actor(cast[onNow()], x, 0);
    up = going = false;
    beat = 0;
    if (reduced) {
      depth.at = near || stay > 0 ? 0 : low();
      up = depth.at === 0;
    } else {
      depth.at = all();
      settle();
    }
  };
  const strayed = () => STAND + Math.round((Math.random() * 2 - 1) * STRAY);
  /** down out of sight, then up again as whoever's on now */
  const swap = (next: boolean) => {
    if (going) return;
    going = true;
    who.moving = false;
    const gone = () => {
      if (next) nextOn();
      empty = EMPTY;
    };
    if (reduced) {
      if (next) nextOn();
      come(who.x);
    } else depth.go(all(), DUCK, gone);
  };

  return {
    arrive() {
      here = true;
      if (!reduced) settle();
    },
    away() {
      here = near = up = going = false;
      stay = empty = beat = 0;
      nextOn();
      who = new Actor(cast[onNow()], STAND, 0);
      depth.go(reduced ? low() : all(), 0);
      depth.at = reduced ? low() : all();
    },
    near(on) {
      near = on;
      if (!here || going) return;
      if (on) rise();
      else stay = STAY;
    },
    step(dt) {
      if (!reduced || who.moving) who.step(dt);
      if (reduced) {
        if (!near && up && !who.moving && (stay -= dt) <= 0) sink();
        return;
      }
      depth.step(dt);
      if (empty > 0 && (empty -= dt) <= 0) come(near ? STAND : strayed());
      if (beat > 0 && (beat -= dt) <= 0 && up && !going) perform(who, [who]);
      if (up && !near && !going && !who.moving && (stay -= dt) <= 0) sink();
      if (!here || up || going || !depth.still) return;
      wander -= dt;
      if (wander > 0) return;
      wander = between(MOVE_ON);
      swap(false);
    },
    draw(ctx) {
      who.y = Math.round(depth.at);
      who.draw(ctx, floor);
    },
    hover: (x, y) => (who.hit(x, y, floor) ? who : null),
    tap(x, y, touch) {
      if (!touch) return void (near && swap(true));
      stay = STAY_TAPPED;
      if (up) swap(true);
      else rise();
    },
  };
}

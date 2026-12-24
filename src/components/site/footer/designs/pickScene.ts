/**
 * Random pick: turn the capsule machine's dial and somebody comes out of it
 * carrying one of Jayden's projects, walks it along the line over the
 * footer's words, sets it down and stands by it. The picture's a real link
 * (`RandomPick.tsx`), behind the canvas, told where to be from here.
 */

import { Actor, perform } from "../cast/actor";
import type { Scene, Stage } from "../cast/CastStage";
import { frameAt, drawSprite, NAMES, type Name } from "../cast/sprites";
import { nextOn, onNow } from "../cast/turns";
import { BALLS, BEHIND, DIAL, DIALS, FRONT, GLASS, LIE, OUT, R, SMALL_H, SMALL_W } from "./smallMachineArt";

/** how tall the stage is: their tallest move */
export const PICK_ROWS = 92;
/** how wide the picture is, in art pixels */
export const PICTURE_W = 78;
/** a turn of the dial, and the shudder it gives when it's pointed at */
const TURN = 460;
const NUDGE = 150;
/** how long a capsule shakes for, and one who's popped takes to be full size */
const SHAKE = 380;
const GROW = 170;
/** capsules' speeds (art px a second): out, and home; how far out they roll */
const ROLL = 140;
const HOME = 420;
const ROLL_OUT = 62;
/** how much faster than a stroll they carry it */
const PACE = 2.8;
/** the picture's edge from the middle of whoever has it: carried, a bit
 *  behind them; set down, clear of them */
const CARRY = 16;
const BESIDE = 33;
/** how high it's carried, how it's put down, and how long that takes */
const HIGH = 7;
const PUT = 220;

export type Picture = {
  /** somebody has a new one, or (null) there's none */
  show: (on: boolean) => void;
  /** its right edge, how far off the line it is, and how big, 0–1 */
  at: (right: number, up: number, size: number) => void;
  /** it's been set down, or picked up */
  down: (is: boolean) => void;
};

export type PickScene = Scene & {
  turn(): void;
  point(): void;
};

type Ball = { x: number; to: number; up: number; vy: number; turn: number; shake: number; home: boolean };
type Bit = { x: number; y: number; vx: number; vy: number; t: number; look: number | null; top: boolean };

const look = (n: Name) => NAMES.indexOf(n) % BALLS.length;

export function makePick({ cast, w, floor, reduced, art, ink }: Stage, picture: Picture): PickScene {
  const left = w - SMALL_W;
  const top = floor - SMALL_H;
  const hatch = left + OUT;
  /** where they stand by it: the picture and its words are to their left */
  const spot = Math.round(w * 0.6);

  let who: Actor | null = null;
  let ball: Ball | null = null;
  let bits: Bit[] = [];
  let grown = GROW;
  /** 0 carried, 1 set down */
  let put = 0;
  let placed = false;
  let turning = 0;
  let asked = false;
  let nudge = 0;
  let here = false;

  const place = () => {
    if (!who) return;
    const t = 1 - (1 - put) ** 2;
    const bob = who.walking ? Math.floor(who.t / 110) % 2 : 0;
    picture.at(who.x - Math.round(CARRY + (BESIDE - CARRY) * t), Math.round((HIGH + bob) * (1 - put * put)), 0.35 + 0.65 * (grown / GROW));
  };
  const stand = () => {
    who = new Actor(cast[onNow()], spot, 0);
    put = 1;
    grown = GROW;
    placed = true;
    picture.show(true);
    picture.down(true);
    place();
  };
  const clear = () => {
    who = ball = null;
    bits = [];
    turning = nudge = put = 0;
    asked = placed = false;
    picture.down(false);
    picture.show(false);
  };
  const burst = (x: number, halves: number | null) => {
    if (halves !== null) for (const isTop of [true, false]) bits.push({ x, y: floor - R, vx: isTop ? -30 : 34, vy: isTop ? -130 : -84, t: 0, look: halves, top: isTop });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      bits.push({ x, y: floor - 14, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70 - 20, t: 0, look: null, top: false });
    }
  };
  /** back in a capsule with it, and off home */
  const sendHome = () => {
    if (!who) return;
    burst(who.x, null);
    ball = { x: who.x, to: hatch, up: 18, vy: 30, turn: 0, shake: 0, home: true };
    who = null;
    put = 0;
    placed = false;
    picture.down(false);
    picture.show(false);
  };

  const roll = (b: Ball, dt: number) => {
    b.vy -= (560 * dt) / 1000;
    b.up += (b.vy * dt) / 1000;
    if (b.up < 0) {
      b.up = 0;
      b.vy = b.vy < -36 ? -b.vy * 0.42 : 0;
    }
    const to = b.to - b.x;
    if (Math.abs(to) <= 1.5) {
      b.shake += dt;
      return;
    }
    const v = b.home ? HOME : Math.max(20, Math.min(ROLL, Math.abs(to) * 2.6));
    const step = (Math.sign(to) * v * dt) / 1000;
    b.x = Math.abs(step) > Math.abs(to) ? b.to : b.x + step;
    b.turn += step / (R * 1.57);
  };

  clear();
  if (reduced) stand();
  return {
    arrive() {
      here = true;
      if (!reduced && !who && !ball) asked = true;
    },
    away() {
      here = false;
      if (reduced) return;
      clear();
      nextOn();
    },
    turn() {
      if (reduced) {
        nextOn();
        stand();
      } else if (!asked && !turning && !(ball && !ball.home)) {
        // somebody still on their way out has to get there first
        if (who && !placed) return;
        asked = true;
        if (who) {
          sendHome();
          nextOn();
        }
      }
    },
    point() {
      if (!turning && !reduced) nudge = NUDGE;
    },
    step(dt) {
      if (reduced) {
        if (who?.moving) who.step(dt);
        return;
      }
      nudge = Math.max(0, nudge - dt);
      if (asked && here && !turning) {
        asked = false;
        turning = 1;
      }
      if (turning) {
        turning += dt;
        // it waits for the last one to be home
        if (turning >= TURN && !ball && !who) {
          turning = 0;
          ball = { x: hatch, to: hatch - ROLL_OUT, up: 5, vy: 0, turn: 0, shake: 0, home: false };
        }
      }
      if (ball) {
        roll(ball, dt);
        if (ball.home && ball.shake > 0) ball = null;
        else if (!ball.home && ball.shake >= SHAKE) {
          burst(ball.x, look(onNow()));
          who = new Actor(cast[onNow()], ball.x, 0);
          ball = null;
          grown = 0;
          put = 0;
          picture.show(true);
          who.hop(96);
        }
      }
      if (who) {
        who.step(dt);
        grown = Math.min(GROW, grown + dt);
        if (!placed && !who.up && !who.walking && grown === GROW) {
          if (who.x !== spot) who.goTo(spot, PACE);
          else {
            put = Math.min(1, put + dt / PUT);
            if (put === 1) {
              placed = true;
              picture.down(true);
            }
          }
        }
        place();
      }
      for (const b of bits) {
        b.t += dt;
        b.vy += ((b.look === null ? 90 : 520) * dt) / 1000;
        b.x += (b.vx * dt) / 1000;
        b.y += (b.vy * dt) / 1000;
      }
      bits = bits.filter((b) => (b.look === null ? b.t < 380 : b.y < floor + 4 && b.t < 900));
    },
    draw(ctx) {
      const capsule = (which: number, x: number, y: number, quarter: number) => {
        ctx.save();
        ctx.translate(Math.round(x) + 0.5, Math.round(y) + 0.5);
        ctx.rotate((quarter * Math.PI) / 2);
        ctx.drawImage(art(BALLS[which]), -R - 0.5, -R - 0.5);
        ctx.restore();
      };
      const shudder = turning && turning < TURN ? turning : nudge;
      ctx.drawImage(art(BEHIND), left, top);
      LIE.forEach(([x, y], i) => {
        const jx = shudder ? Math.round(Math.sin(shudder / 26 + i * 2.1)) : 0;
        const jy = shudder ? Math.round(Math.abs(Math.cos(shudder / 40 + i))) : 0;
        capsule((i * 3) % BALLS.length, left + GLASS.x + x + jx, top + GLASS.y + y - jy, (i * 7) % 4);
      });
      if (ball) {
        const j = ball.shake ? Math.round(Math.sin(ball.shake / 22) * 1.5) : 0;
        capsule(look(onNow()), ball.x + j, floor - R - 1 - ball.up, Math.round(ball.turn) % 4);
      }
      ctx.drawImage(art(FRONT), left, top);
      const turned = turning ? Math.floor((Math.min(turning, TURN) / TURN) * 8) % 4 : nudge ? 1 : 0;
      ctx.drawImage(art(DIALS[turned]), left + DIAL.x - DIAL.r, top + DIAL.y - DIAL.r);

      if (who) {
        if (grown === GROW) who.draw(ctx, floor);
        else drawSprite(ctx, who.sprite, frameAt(who.sprite, who.anim(), who.t), who.x, floor - who.up, 0, 0.35 + 0.65 * (grown / GROW));
      }
      for (const b of bits) {
        if (b.y > floor - 2) continue;
        if (b.look === null) {
          ctx.fillStyle = ink(b.t < 190 ? "n" : "x");
          const s = b.t < 240 ? 2 : 1;
          ctx.fillRect(Math.round(b.x), Math.round(b.y), s, s);
          continue;
        }
        const h = R + (b.top ? 0 : 1);
        ctx.drawImage(art(BALLS[b.look]), 0, b.top ? 0 : R, R * 2 + 1, h, Math.round(b.x) - R, Math.round(b.y), R * 2 + 1, h);
      }
    },
    hover: (x, y) => (placed && who?.hit(x, y, floor) ? who : null),
    linger() {
      if (!reduced && placed && who) perform(who, [who]);
    },
    tap(x, y) {
      if (placed && who?.hit(x, y, floor)) perform(who, [who]);
    },
  };
}

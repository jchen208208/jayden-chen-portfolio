/**
 * The Group Photo: the cast shuffles into two rows for a camera on a tripod,
 * whose screen has them in small. The one who set the timer has to run for
 * their place. On the way back to the top it takes the picture.
 */

import type { Leaves, Stage } from "../cast/CastStage";
import { Actor, actorAt, perform, shuffled } from "../cast/actor";
import { drawDigits } from "../cast/grid";
import { lasts, NAMES } from "../cast/sprites";
import { bench, BENCH_H, CAMERA, CAMERA_H, CAMERA_W, FLASH, PRINT, PRINT_ART, SCREEN, SLOT, TALLY } from "./photoArt";

const BACK_ROW = 6;
/** a count, when it goes off, and when the page sets off (ms) */
const COUNT = 430;
const SHOT = COUNT * 3;
const LEAVE_MS = SHOT + 620;

export function makePhoto(stage: Stage): Leaves {
  const { w, floor, cast, reduced } = stage;
  const left = w - CAMERA_W;
  const top = floor - CAMERA_H;
  const room = left - 2;
  const seat = bench(room - 10);
  const step = (room - 44) / (BACK_ROW - 1);
  const backX = (i: number) => 22 + i * step;
  const frontX = (i: number, of: number) => room / 2 + (i - (of - 1) / 2) * (of === 5 ? step : step * 1.12);

  let back: Actor[] = [];
  let front: Actor[] = [];
  let late: Actor;
  /** where in the front row the late one goes */
  let gap = 2;
  let cues: { at: number; run: () => void }[] = [];
  let clock = 0;
  let live = false;
  let next = 4000;
  let count: number | null = null;
  let shot = false;
  let go: (() => void) | null = null;
  let flash: (() => void) | undefined;

  const small = (cw: number, ch: number) => Object.assign(document.createElement("canvas"), { width: cw, height: ch });
  const view = small(SCREEN.w, SCREEN.h);
  /** the last picture taken, kept by the tripod for next time */
  let print: HTMLCanvasElement | null = null;

  /** given to those finding their places, so nothing stops them on the way */
  const settled = () => {};
  const cue = (at: number, run: () => void) => cues.push({ at: clock + at, run });
  const all = () => [...back, ...front];
  const setUp = () => {
    const order = shuffled(NAMES).map((n) => new Actor(cast[n], 0, Math.random() * 3000));
    back = order.slice(0, BACK_ROW);
    front = order.slice(BACK_ROW);
    gap = 1 + Math.floor(Math.random() * 3);
    late = front[gap];
    [cues, clock, live, next, count, shot, go] = [[], 0, false, 5200, null, false, null];
    back.forEach((a, i) => {
      a.y = 1 - BENCH_H;
      a.x = backX(i) + (reduced ? 0 : (Math.random() - 0.5) * 22);
    });
    const others = front.filter((a) => a !== late);
    if (reduced) front.forEach((a, i) => (a.x = frontX(i, 5)));
    else {
      others.forEach((a, i) => (a.x = frontX(i, 4) + (Math.random() - 0.5) * 24));
      late.x = left + CAMERA_W / 2;
    }
  };

  setUp();
  return {
    arrive() {
      if (reduced || live) return;
      live = true;
      back.forEach((a, i) => cue(150 + Math.random() * 700, () => a.goTo(backX(i), 1.2, settled)));
      const others = front.filter((a) => a !== late);
      others.forEach((a, i) => cue(100 + Math.random() * 600, () => a.goTo(frontX(i, 4), 1.2, settled)));
      // the late one: out from behind the camera, and everyone budges up
      cue(900, () => late.goTo(frontX(gap, 5), late.sprite.anims.left ? 4.4 : 6, () => late.hop(80)));
      cue(1500, () =>
        front.forEach((a, i) => {
          if (a === late) return;
          a.hop(44);
          a.goTo(frontX(i, 5), 1.6, settled);
        }),
      );
    },
    away() {
      if (!reduced) setUp();
    },
    step(dt) {
      clock += dt;
      const due = cues.filter((c) => c.at <= clock);
      cues = cues.filter((c) => c.at > clock);
      due.forEach((c) => c.run());
      for (const a of all()) if (!reduced || a.moving) a.step(dt);
      if (reduced) return;
      // nobody can keep still for a photo
      if (live && count === null && clock > next) {
        next = clock + 1300 + Math.random() * 2600;
        const a = all()[Math.floor(Math.random() * NAMES.length)];
        if (!a.busy) a.hop(34 + Math.random() * 16);
      }
      if (count === null) return;
      count += dt;
      if (count >= SHOT && !shot) {
        shot = true;
        print = small(PRINT.pw, PRINT.ph);
        const c = print.getContext("2d")!;
        c.imageSmoothingQuality = "high";
        c.drawImage(view, 0, 0, SCREEN.w, SCREEN.h - 1, 0, 0, PRINT.pw, PRINT.ph);
        flash?.();
      }
      if (count > LEAVE_MS) {
        go?.();
        go = null;
      }
    },
    draw(ctx) {
      ctx.drawImage(stage.art(seat), 5, floor - BENCH_H);
      for (const a of all()) a.draw(ctx, floor);

      // what the camera sees: this canvas so far, in small
      const v = view.getContext("2d")!;
      v.imageSmoothingEnabled = true;
      v.imageSmoothingQuality = "high";
      v.fillStyle = stage.ink("k");
      v.fillRect(0, 0, SCREEN.w, SCREEN.h);
      const tall = Math.min(floor, (room * SCREEN.h) / SCREEN.w);
      const wide = (tall * SCREEN.w) / SCREEN.h;
      v.drawImage(ctx.canvas, Math.max(0, (room - wide) / 2), floor - tall, wide, tall, 0, 0, SCREEN.w, SCREEN.h - 1);
      v.fillStyle = stage.ink("c");
      v.fillRect(0, SCREEN.h - 1, SCREEN.w, 1);

      ctx.fillStyle = stage.ink("c");
      ctx.fillRect(0, 0, w, 1);
      ctx.fillRect(0, floor, w, 1);

      const paper = (x: number, y: number) => {
        ctx.drawImage(stage.art(PRINT_ART), x, y);
        ctx.drawImage(print!, x + PRINT.x, y + PRINT.y);
      };
      const out = shot ? Math.min(1, (count! - SHOT) / 520) : 0;
      if (print && out) paper(left + SLOT.x + 2 - Math.round((PRINT.w - 4) * out), top + SLOT.y);
      ctx.drawImage(stage.art(CAMERA), left, top);
      ctx.drawImage(view, left + SCREEN.x, top + SCREEN.y);
      if (print && !shot) paper(left + Math.round((CAMERA_W - PRINT.w) / 2), floor - PRINT.h);

      // counting: the figure on its screen, the lamp blinking with it
      const counting = count !== null && !shot;
      if (counting) {
        ctx.fillStyle = stage.ink("k", 0.55);
        ctx.fillRect(left + SCREEN.x, top + SCREEN.y, SCREEN.w, SCREEN.h);
        ctx.fillStyle = stage.ink("n");
        drawDigits(ctx, String(3 - Math.floor(count! / COUNT)), left + SCREEN.x + SCREEN.w / 2 - 6, top + SCREEN.y + 4, 4);
      }
      ctx.fillStyle = stage.ink(counting ? (count! % COUNT < COUNT / 2 ? "n" : "z") : "x");
      ctx.fillRect(left + TALLY.x, top + TALLY.y, 2, 2);
      if (shot && count! - SHOT < 260) {
        ctx.fillStyle = stage.ink("n");
        ctx.fillRect(left + FLASH.x - 2, top + FLASH.y, FLASH.w + 4, 6);
      }
    },
    hover: (x, y) => (count === null && x < room ? actorAt(all(), x, y, floor) : null),
    tap(x, y) {
      const a = count === null && x < room && actorAt(all(), x, y, floor);
      if (a) perform(a, front.includes(a) ? front : back);
    },
    leave(then, bang) {
      if (reduced || count !== null) return false;
      count = 0;
      go = then;
      flash = bang;
      // each starts their move so it's at its best as the shutter goes
      for (const a of all()) {
        const best = lasts(a.sprite, "move") * 0.45;
        const begin = () => {
          a.moving = false;
          a.play();
          a.t = Math.max(0, best - SHOT);
        };
        if (best >= SHOT) begin();
        else cue(SHOT - best, begin);
      }
      return true;
    },
  };
}

/**
 * The Lift: a small lobby with some of the cast waiting in it. Now and then
 * the lift comes and someone gets out, or in. On the way back to the top
 * they all pile in, and it goes up with the page.
 */

import type { Leaves, Stage } from "../cast/CastStage";
import { Actor, actorAt, perform, shuffled } from "../cast/actor";
import { NAMES, type Name } from "../cast/sprites";
import { BOARD, BOARD_W, CAR, DIAL, FLOORS, FRAME, LAMP, LEAF_L, LEAF_R, LEAF_W, LIFT_H, LIFT_W, needleAt, OPENING, PANEL, PANEL_W, PLANT, SEAT } from "./liftArt";

/** where things are, for the words laid over them */
export const BOARD_AT = { x: 0, y: 11 } as const;
export const LIFT_RIGHT = 4;
export const PANEL_GAP = 7;
export const PANEL_UP = 46;

const START = 4;
const MOST = 5;
const LEAST = 3;
const OPEN_MS = 300;
/** how long one waits for the last of them */
const HOLD = 1500;

type Phase = "elsewhere" | "coming" | "opening" | "open" | "closing" | "rising";

export interface LiftScene extends Leaves {
  crowd(): Name[];
}

export function makeLift(stage: Stage): LiftScene {
  const { w, floor, cast, reduced } = stage;
  const left = w - LIFT_W - LIFT_RIGHT;
  const top = floor - LIFT_H;
  const door = left + LIFT_W / 2;
  const panel = { x: left - PANEL_GAP - PANEL_W, y: floor - PANEL_UP };
  const [from, till] = [BOARD_W + 26, panel.x - 22];

  let crowd: Actor[] = [];
  let car: Actor[] = [];
  let pool: Name[] = [];
  let phase: Phase = "elsewhere";
  let t = 0;
  let wait = 2600;
  let needle = 3;
  let bound = 3;
  let doors = 0;
  let live = false;
  let leaving = false;
  /** ms since whoever this stop was for got in or out */
  let done: number | null = null;
  let go: (() => void) | null = null;
  const rest = new Map<Actor, number>();

  /** the roomiest place to stand; for one already standing, only if it's
   *  not squeezing in */
  const spot = (who?: Actor) => {
    const taken = crowd.filter((a) => a !== who).map((a) => a.target ?? a.x);
    let best = from;
    let most = -Infinity;
    for (let i = 0; i < 20; i++) {
      const x = from + Math.random() * (till - from);
      const space = Math.min(50, ...taken.map((o) => Math.abs(o - x))) - (who ? Math.abs(who.x - x) / 9 : 0);
      if (space > most) [best, most] = [x, space];
    }
    return who && most < 24 ? null : best;
  };
  const enter = (a: Actor) => {
    crowd = crowd.filter((o) => o !== a);
    car.push(a);
  };
  const setUp = () => {
    pool = shuffled(NAMES);
    car = [];
    crowd = pool.splice(0, START).map((n, i) => new Actor(cast[n], from + ((till - from) * i) / (START - 1), Math.random() * 3000));
    rest.clear();
    crowd.forEach((a) => rest.set(a, 2500 + Math.random() * 7000));
    [phase, t, wait, needle, bound, doors, live, leaving, done, go] = ["elsewhere", 0, 2200, 3, 3, 0, false, false, null, null];
  };
  const to = (p: Phase) => {
    phase = p;
    t = 0;
  };

  /** the doors are open: whoever this stop is for */
  const stop = () => {
    done = null;
    if (leaving) {
      const line = [...crowd].sort((a, b) => b.x - a.x);
      line.forEach((a, i) => {
        const last = i === line.length - 1;
        const place = door + ((i % 3) - 1) * 11 + (Math.random() - 0.5) * 4;
        // the last one's off the other way, and only then notices
        const dash = () => a.goTo(place, last ? 13 : 8 + (line.length - i) * 0.3, () => enter(a));
        if (last && line.length > 1) a.goTo(Math.max(from, a.x - 9), 2.2, dash);
        else dash();
      });
      return;
    }
    const out = car[0];
    if (out) {
      car = [];
      crowd.push(out);
      rest.set(out, 3000 + Math.random() * 6000);
      out.goTo(spot() ?? from, 1.6);
      done = -500;
    } else {
      const a = crowd.reduce((n, o) => (o.x > n.x ? o : n));
      a.goTo(door, 1.8, () => {
        enter(a);
        done = 0;
      });
    }
  };

  setUp();
  return {
    crowd: () => crowd.map((a) => a.sprite.name),
    arrive() {
      live = true;
    },
    away() {
      if (!reduced) setUp();
    },
    step(dt) {
      for (const a of [...crowd, ...car]) if (!reduced || a.moving) a.step(dt);
      if (reduced) return;
      t += dt;
      // the needle goes a floor at a time, quicker once it's been called
      const pace = (dt / (leaving ? 85 : 420)) * Math.sign(bound - needle);
      needle = Math.abs(bound - needle) <= Math.abs(pace) ? bound : needle + pace;
      if (phase === "elsewhere" && (leaving || (live && t > wait))) {
        bound = 0;
        to("coming");
      } else if (phase === "coming" && needle === 0) {
        const someone = !leaving && pool.length && (crowd.length <= LEAST || (crowd.length < MOST && Math.random() < 0.6));
        if (someone) car = [new Actor(cast[pool.shift()!], door, 0)];
        to("opening");
      } else if (phase === "opening") {
        doors = Math.min(1, doors + dt / OPEN_MS);
        if (doors === 1 && t > OPEN_MS + 120) {
          to("open");
          stop();
        }
      } else if (phase === "open") {
        if (done !== null) done += dt;
        if (leaving ? !crowd.length || t > HOLD : done !== null && done > 350) to("closing");
      } else if (phase === "closing") {
        if (leaving && crowd.some((a) => Math.abs(a.x - door) < 30)) doors = Math.max(0.55, doors - dt / OPEN_MS);
        else doors = Math.max(0, doors - dt / OPEN_MS);
        if (!doors) {
          bound = leaving ? FLOORS : 1 + Math.floor(Math.random() * FLOORS);
          to("rising");
          go?.();
          go = null;
        }
      } else if (phase === "rising" && needle === bound && !leaving) {
        pool.push(...car.map((a) => a.sprite.name));
        car = [];
        wait = 3200 + Math.random() * 4200;
        to("elsewhere");
      }
      if (leaving) return;
      for (const a of crowd) {
        if (a.busy) continue;
        const still = (rest.get(a) ?? 4000) - dt;
        rest.set(a, still);
        if (still > 0) continue;
        rest.set(a, 3500 + Math.random() * 7500);
        const to = spot(a);
        if (to !== null) a.goTo(to);
      }
    },
    draw(ctx) {
      ctx.fillStyle = stage.ink("c");
      ctx.fillRect(0, 0, w, 1);
      ctx.fillRect(0, floor, w, 1);
      ctx.drawImage(stage.art(BOARD), BOARD_AT.x, BOARD_AT.y);
      ctx.drawImage(stage.art(SEAT), 4, floor - SEAT.length);
      ctx.drawImage(stage.art(PLANT), 66, floor - PLANT.length);
      ctx.drawImage(stage.art(LAMP), Math.round((from + till) / 2) - 8, 1);

      // the car and who's in it, then the doors over them, inside the opening
      const [ox, oy] = [left + OPENING.x, top + OPENING.y];
      ctx.save();
      ctx.beginPath();
      ctx.rect(ox, oy, OPENING.w, OPENING.h);
      ctx.clip();
      ctx.drawImage(stage.art(CAR), ox, oy);
      for (const a of car) a.draw(ctx, floor - 2);
      const slide = Math.round(doors * (LEAF_W - 2));
      ctx.drawImage(stage.art(LEAF_L), ox - slide, oy);
      ctx.drawImage(stage.art(LEAF_R), ox + LEAF_W + slide, oy);
      ctx.restore();
      ctx.drawImage(stage.art(FRAME), left, top);
      const a = needleAt(needle);
      ctx.fillStyle = stage.ink("x");
      for (let i = 0; i <= DIAL.r - 2; i += 0.5) ctx.fillRect(left + Math.round(DIAL.x + Math.cos(a) * i), top + Math.round(DIAL.y + Math.sin(a) * i), 1, 1);
      ctx.fillStyle = stage.ink("a");
      ctx.fillRect(left + DIAL.x - 1, top + DIAL.y - 1, 3, 3);

      // the call button, lit once it's pressed or the lift's here
      ctx.drawImage(stage.art(PANEL), panel.x, panel.y);
      const lit = leaving || phase === "opening" || phase === "open";
      ctx.fillStyle = stage.ink(lit ? "n" : "y");
      ctx.fillRect(panel.x + 4, panel.y + 6, 3, 3);
      if (lit) {
        ctx.fillStyle = stage.ink("x");
        ctx.fillRect(panel.x + 3, panel.y + 5, 5, 1);
        ctx.fillRect(panel.x + 3, panel.y + 9, 5, 1);
        ctx.fillRect(panel.x + 3, panel.y + 5, 1, 5);
        ctx.fillRect(panel.x + 7, panel.y + 5, 1, 5);
      }
      for (const o of crowd) o.draw(ctx, floor);
    },
    hover: (x, y) => (leaving ? null : actorAt(crowd, x, y, floor)),
    tap(x, y) {
      const a = !leaving && actorAt(crowd, x, y, floor);
      if (a) perform(a, crowd);
    },
    leave(then) {
      if (reduced || leaving) return false;
      leaving = true;
      go = then;
      bound = 0;
      for (const a of crowd) {
        a.moving = false;
        a.stop();
        a.hop(46);
      }
      // already here, with its doors open or on their way
      if (phase === "open") {
        t = 0;
        stop();
      } else if (phase === "closing") to("opening");
      else if (phase === "rising") to("coming");
      return true;
    },
  };
}

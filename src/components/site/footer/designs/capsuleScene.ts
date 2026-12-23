/**
 * The Capsule Machine: turn its knob and a capsule rolls out, stops, and
 * pops open on whoever was in it. Whoever's out strolls about. On the way
 * back to the top they're all capsules again, rolling home.
 */

import type { Leaves, Stage } from "../cast/CastStage";
import { Actor, actorAt, perform, shuffled } from "../cast/actor";
import { drawDigits } from "../cast/grid";
import { drawSprite, frameAt, NAMES, type Name } from "../cast/sprites";
import { BACK, CAPSULES, CHUTE, COUNTER, FRONT, GLOBE, KNOB, KNOBS, LAMPS, MACHINE_H, MACHINE_W, PILE, R } from "./capsuleArt";
import { LEVER, LEVER_PULLED } from "./dropArt";

const LEAVE_MS = 950;
export const LEVER_W = 30;
/** it lets one out by itself this often (ms) until this many are out */
const ITSELF = 5200;
const BY_ITSELF = 5;
const TURN = 460;
/** how long a popped one takes to be full size, and a capsule to shake */
const GROW = 170;
const SHAKE = 380;

type Ball = { name: Name; look: number; x: number; up: number; vy: number; turn: number; to: number; speed: number; shake: number; home: boolean; wait: number };
type Bit = { x: number; y: number; vx: number; vy: number; t: number; look: number | null; top: boolean };

export interface CapsuleScene extends Leaves {
  turn(): void;
  out(): Name[];
}

export function makeCapsule(stage: Stage): CapsuleScene {
  const { w, floor, cast, reduced } = stage;
  const left = 0;
  /** the floor that's for walking on, clear of the machine and the lever */
  const [from, till] = [left + MACHINE_W + 24, w - LEVER_W - 22];
  const top = floor - MACHINE_H;
  const mouth = left + CHUTE.x + CHUTE.w / 2;
  let inside: Name[] = [];
  let actors: Actor[] = [];
  let grown = new Map<Actor, number>();
  let balls: Ball[] = [];
  let bits: Bit[] = [];
  let turning = 0;
  let asked = 0;
  let quiet = 0;
  let going: number | null = null;
  let live = false;
  let go: (() => void) | null = null;
  const rest = new Map<Actor, number>();
  const look = (n: Name) => NAMES.indexOf(n) % CAPSULES.length;

  /** the roomiest place on the floor; for one already standing somewhere,
   *  only if it's not squeezing in */
  const spot = (who?: Actor) => {
    const taken = [...actors.filter((a) => a !== who).map((a) => a.target ?? a.x), ...balls.map((b) => b.to)];
    let best = from;
    let most = -Infinity;
    for (let i = 0; i < 24; i++) {
      const x = from + Math.random() * (till - from);
      const room = Math.min(60, ...taken.map((t) => Math.abs(t - x))) - (who ? Math.abs(who.x - x) / 9 : 0);
      if (room > most) [best, most] = [x, room];
    }
    return who && most < 24 ? null : best;
  };
  const appear = (name: Name, x: number) => {
    const a = new Actor(cast[name], x, Math.random() * 3000);
    actors.push(a);
    rest.set(a, 1800 + Math.random() * 5000);
    return a;
  };
  const setUp = () => {
    inside = shuffled(NAMES);
    actors = [];
    grown = new Map();
    balls = [];
    bits = [];
    [turning, asked, quiet, going, live, go] = [0, 0, 0, null, false, null];
    // two already out — or everyone, if nothing's to move
    if (reduced) {
      const all = inside.splice(0);
      all.forEach((n, i) => appear(n, from + ((till - from) * i) / (all.length - 1)));
    } else {
      appear(inside.pop()!, from + (till - from) * 0.4);
      appear(inside.pop()!, from + (till - from) * 0.72);
    }
  };
  const letOut = () => {
    const name = inside.pop();
    if (!name) return;
    const to = spot() ?? from;
    balls.push({ name, look: look(name), x: mouth, up: 6, vy: 30, turn: 0, to, speed: to < mouth ? -92 : 92, shake: 0, home: false, wait: 0 });
  };
  const pop = (x: number, up: number, which: number | null) => {
    for (const isTop of [true, false])
      if (which !== null) bits.push({ x, y: floor - R - up, vx: isTop ? -34 : 38, vy: isTop ? -150 : -96, t: 0, look: which, top: isTop });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      bits.push({ x, y: floor - 12 - up, vx: Math.cos(a) * 74, vy: Math.sin(a) * 74 - 20, t: 0, look: null, top: false });
    }
  };

  const drawBall = (ctx: CanvasRenderingContext2D, which: number, x: number, y: number, quarter = 0) => {
    const art = stage.art(CAPSULES[which]);
    ctx.save();
    ctx.translate(Math.round(x) + 0.5, Math.round(y) + 0.5);
    ctx.rotate((quarter * Math.PI) / 2);
    ctx.drawImage(art, -R - 0.5, -R - 0.5);
    ctx.restore();
  };

  setUp();
  return {
    arrive() {
      live = true;
    },
    away() {
      if (!reduced) setUp();
    },
    out: () => actors.map((a) => a.sprite.name),
    turn() {
      if (going === null && asked < inside.length) asked++;
      quiet = 0;
    },
    step(dt) {
      if (reduced) {
        actors.forEach((a) => a.moving && a.step(dt));
        return;
      }
      if (live && going === null) {
        quiet += dt;
        if (quiet > ITSELF && actors.length + balls.length < BY_ITSELF) {
          asked++;
          quiet = 0;
        }
      }
      if (asked && !turning) turning = 1;
      if (turning) {
        turning += dt;
        if (turning > TURN) {
          turning = 0;
          asked--;
          letOut();
        }
      }
      for (const a of actors) {
        a.step(dt);
        if (grown.has(a)) {
          const t = grown.get(a)! + dt;
          if (t > GROW) grown.delete(a);
          else grown.set(a, t);
        }
        if (a.busy || going !== null) continue;
        const wait = rest.get(a)! - dt;
        rest.set(a, wait);
        if (wait < 0) {
          rest.set(a, 2600 + Math.random() * 6500);
          const to = spot(a);
          if (to !== null) a.goTo(to);
        }
      }
      for (const b of balls) {
        if (b.wait > 0) {
          b.wait -= dt;
          continue;
        }
        b.vy -= (560 * dt) / 1000;
        b.up += (b.vy * dt) / 1000;
        if (b.up < 0) {
          b.up = 0;
          b.vy = b.vy < -36 ? -b.vy * 0.45 : 0;
        }
        const to = b.to - b.x;
        if (Math.abs(to) > 1.5) {
          // slowing as it gets there, unless it's going home
          const v = b.home ? b.speed : Math.sign(to) * Math.max(16, Math.min(92, Math.abs(to) * 2.4));
          const go = (v * dt) / 1000;
          b.x = Math.abs(go) > Math.abs(to) ? b.to : b.x + go;
          b.turn += go / (R * 1.57);
        } else b.shake += dt;
      }
      balls = balls.filter((b) => {
        if (b.home && Math.abs(b.to - b.x) <= 1.5) {
          inside.push(b.name);
          return false;
        }
        if (b.home || b.shake < SHAKE) return true;
        pop(b.x, b.up, b.look);
        const a = appear(b.name, b.x);
        grown.set(a, 0);
        a.hop(118);
        return false;
      });
      for (const b of bits) {
        b.t += dt;
        b.vy += ((b.look === null ? 90 : 520) * dt) / 1000;
        b.x += (b.vx * dt) / 1000;
        b.y += (b.vy * dt) / 1000;
      }
      bits = bits.filter((b) => (b.look === null ? b.t < 380 : b.y < floor + 30 && b.t < 900));
      if (going !== null && (going += dt) > LEAVE_MS) {
        go?.();
        go = null;
      }
    },
    draw(ctx) {
      ctx.fillStyle = stage.ink("c");
      ctx.fillRect(0, 0, w, 1);
      ctx.fillRect(0, floor, w, 1);
      const lever = stage.art(going === null ? LEVER : LEVER_PULLED);
      ctx.drawImage(lever, w - lever.width - 2, floor - lever.height);

      // the machine: glass, capsules, front, counter, knob
      ctx.drawImage(stage.art(BACK), left, top);
      const rattle = turning ? 1 : 0;
      for (let i = Math.min(inside.length, PILE.length) - 1; i >= 0; i--) {
        const [x, y] = PILE[i];
        const j = rattle * Math.round(Math.sin(turning / 26 + i * 2.1));
        drawBall(ctx, look(inside[i]), left + GLOBE.x + x + j, top + GLOBE.y + y - rattle * Math.round(Math.abs(Math.cos(turning / 40 + i))), (NAMES.indexOf(inside[i]) * 7) % 4);
      }
      ctx.drawImage(stage.art(FRONT), left, top);
      // a lamp on the collar for each of them, lit once they're out
      NAMES.forEach((_, i) => {
        const on = i < actors.length;
        ctx.fillStyle = stage.ink(on ? "x" : "k");
        ctx.fillRect(left + LAMPS.x + i * LAMPS.gap, top + LAMPS.y, 2, 2);
        ctx.fillStyle = stage.ink(on ? "n" : "b");
        ctx.fillRect(left + LAMPS.x + i * LAMPS.gap, top + LAMPS.y, 1, 1);
      });
      ctx.fillStyle = stage.ink("x");
      drawDigits(ctx, String(actors.length).padStart(2, "0"), left + COUNTER.x + 3, top + COUNTER.y + 2);
      const knob = stage.art(KNOBS[turning ? Math.floor((turning / TURN) * 8) % 4 : 0]);
      ctx.drawImage(knob, left + KNOB.x - 7, top + KNOB.y - 7);

      for (const a of actors) {
        const t = grown.get(a);
        if (t === undefined) a.draw(ctx, floor);
        else drawSprite(ctx, a.sprite, frameAt(a.sprite, a.anim(), a.t), a.x, floor - a.up, 0, 0.35 + 0.65 * (t / GROW));
      }
      for (const b of balls) {
        if (b.wait > 0) continue;
        const j = b.shake ? Math.round(Math.sin(b.shake / 22) * 1.5) : 0;
        drawBall(ctx, b.look, b.x + j, floor - R - 1 - b.up, Math.round(b.turn) % 4);
      }
      for (const b of bits) {
        if (b.y > floor - 2) continue;
        if (b.look === null) {
          ctx.fillStyle = stage.ink(b.t < 190 ? "n" : "x");
          const s = b.t < 240 ? 2 : 1;
          ctx.fillRect(Math.round(b.x), Math.round(b.y), s, s);
          continue;
        }
        const art = stage.art(CAPSULES[b.look]);
        const h = R + (b.top ? 0 : 1);
        ctx.drawImage(art, 0, b.top ? 0 : R, R * 2 + 1, h, Math.round(b.x) - R, Math.round(b.y), R * 2 + 1, h);
      }
    },
    hover: (x, y) => (going === null ? actorAt(actors, x, y, floor) : null),
    tap(x, y) {
      const a = going === null && actorAt(actors, x, y, floor);
      if (a) perform(a, actors);
    },
    leave(then) {
      if (reduced || going !== null) return false;
      going = 0;
      go = then;
      asked = turning = 0;
      const order = [...actors].sort((a, b) => Math.abs(a.x - mouth) - Math.abs(b.x - mouth));
      for (const b of balls) Object.assign(b, { home: true, to: mouth, shake: 0, speed: Math.sign(mouth - b.x) * 300 });
      order.forEach((a, i) => {
        pop(a.x, 0, null);
        balls.push({ name: a.sprite.name, look: look(a.sprite.name), x: a.x, up: 26, vy: 40, turn: 0, to: mouth, speed: Math.sign(mouth - a.x) * 330, shake: 0, home: true, wait: i * 12 });
      });
      actors = [];
      grown.clear();
      return true;
    },
  };
}

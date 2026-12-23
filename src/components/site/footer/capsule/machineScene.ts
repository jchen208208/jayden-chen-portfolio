/**
 * The footer's capsule machine: turn its knob and a capsule rolls out of the
 * spout, along the tops of the footer's columns, and pops open on whoever was
 * in it. They stroll about up there, hopping from column to column, which
 * give a little under them. Never more than `MOST` at once: someone rolls
 * home before the next comes out. On the way back to the top, they all do.
 */

import { Actor, actorAt, perform, shuffled } from "../cast/actor";
import { drawDigits } from "../cast/grid";
import { drawSprite, frameAt, NAMES, type Cast, type Name } from "../cast/sprites";
import { BACK, CAPSULES, COUNTER, DECK, front, GLOBE, KNOB, KNOBS, LAMPS, MACHINE_W, PILE, PLATE, R } from "./machineArt";

/** how many are ever out of the machine at once */
const MOST = 2;
/** with nobody at the knob, it swaps someone itself this often (ms) */
const ITSELF = 14000;
/** a turn of the knob, and the shudder it gives when it's pointed at */
const TURN = 460;
const NUDGE = 150;
/** how long a popped one takes to be full size, and a capsule to shake */
const GROW = 170;
const SHAKE = 380;
/** capsules' speeds (art px a second): out, and home */
const OUT = 150;
const HOME = 330;
const HURRY = 640;
/** the least and most the goodbye holds the page up for (ms) */
const LEAVE_LEAST = 380;
const LEAVE_MOST = 1100;
/** how close two of them stand */
const APART = 56;

/** what it's drawn on; sizes in art pixels */
export type Stage = {
  cast: Cast;
  w: number;
  /** rows under the deck, down to the floor */
  below: number;
  /** the columns' tops, left to right */
  columns: readonly { l: number; r: number }[];
  reduced: boolean;
  /** a prop's letter grid as a picture, repainted with the theme */
  art: (rows: readonly string[]) => HTMLCanvasElement;
  /** a letter as a CSS colour, now */
  ink: (letter: string, alpha?: number) => string;
  /** a column's to be drawn this far down, and lit or not */
  give: (column: number, down: number, lit: boolean) => void;
};

export type MachineScene = ReturnType<typeof makeMachine>;

type Ball = { name: Name; x: number; up: number; vy: number; y: number; turn: number; to: number; shake: number; home: boolean; on: number };
type Bit = { x: number; y: number; vx: number; vy: number; t: number; look: number | null; top: boolean };
/** a column: how far down it is, and how fast it's going */
type Spring = { l: number; r: number; d: number; v: number; told: string };

const look = (n: Name) => NAMES.indexOf(n) % CAPSULES.length;

export function makeMachine(stage: Stage) {
  const { w, below, cast, reduced } = stage;
  const left = w - MACHINE_W;
  const spout = left + R + 9;
  const FRONT = front(below);
  const springs: Spring[] = stage.columns.map((c) => ({ ...c, d: 0, v: 0, told: "" }));

  /** who's still in it, next out first */
  const inside: Name[] = shuffled(NAMES);
  /** who's been out since the page was opened */
  const met = new Set<Name>();
  let actors: Actor[] = [];
  let balls: Ball[] = [];
  let bits: Bit[] = [];
  const grown = new Map<Actor, number>();
  const rest = new Map<Actor, number>();
  /** turns of the knob still to come */
  let asked = 0;
  /** the one the knob's being turned for, and how long it has been */
  let next: Name | null = null;
  let turning = 0;
  let nudge = 0;
  let quiet = 0;
  let clock = 0;
  let live = false;
  let leaving: number | null = null;
  let go: (() => void) | null = null;

  /** the column at x, or -1 over a gap */
  const at = (x: number, margin = 0) => springs.findIndex((s) => x >= s.l - margin && x <= s.r + margin);
  const strike = (x: number, hard: number) => {
    const s = springs[at(x, 4)];
    if (s) s.v = Math.min(70, s.v + hard);
  };
  const down = (x: number) => Math.round(springs[at(x, 6)]?.d ?? 0);

  /** somewhere to stand on a column, clear of the others; null if a column's
   *  asked for and somebody's there */
  const spot = (who?: Actor, column?: number) => {
    const taken = [...actors.filter((a) => a !== who).map((a) => a.target ?? a.x), ...balls.filter((b) => !b.home).map((b) => b.to)];
    let best: number | null = null;
    let most = column === undefined ? -Infinity : APART * 0.6;
    for (let i = 0; i < 24; i++) {
      const s = springs[column ?? Math.floor(Math.random() * springs.length)];
      const inset = Math.min(16, (s.r - s.l) / 3);
      const x = Math.round(s.l + inset + Math.random() * (s.r - s.l - inset * 2));
      const room = Math.min(APART * 1.6, ...taken.map((t) => Math.abs(t - x)));
      if (room > most) [best, most] = [x, room];
    }
    return best;
  };
  const appear = (name: Name, x: number) => {
    const a = new Actor(cast[name], x, Math.random() * 3000);
    actors.push(a);
    met.add(name);
    rest.set(a, 1500 + Math.random() * 3000);
    return a;
  };
  const setUp = () => {
    inside.push(...actors.map((a) => a.sprite.name), ...balls.map((b) => b.name), ...(next ? [next] : []));
    [actors, balls, bits] = [[], [], []];
    [next, turning, nudge, quiet, leaving, go, live] = [null, 0, 0, 0, null, null, false];
    grown.clear();
    asked = MOST;
    if (!reduced) return;
    asked = 0;
    [0, Math.min(2, springs.length - 1)].forEach((c) => {
      appear(inside.shift()!, (springs[c].l + springs[c].r) / 2);
      stage.give(c, 0, true);
    });
  };
  const pop = (x: number, which: number | null) => {
    for (const isTop of [true, false])
      if (which !== null) bits.push({ x, y: DECK - R, vx: isTop ? -34 : 38, vy: isTop ? -150 : -96, t: 0, look: which, top: isTop });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      bits.push({ x, y: DECK - 14, vx: Math.cos(a) * 74, vy: Math.sin(a) * 74 - 20, t: 0, look: null, top: false });
    }
  };
  /** back in a capsule, and off home */
  const sendHome = (a: Actor) => {
    actors = actors.filter((o) => o !== a);
    grown.delete(a);
    rest.delete(a);
    pop(a.x, null);
    balls.push({ name: a.sprite.name, x: a.x, up: 22 + a.up, vy: 40, y: 0, turn: 0, to: spout, shake: 0, home: true, on: -1 });
  };

  /** the knob: one out, once there's room for them */
  const run = (dt: number) => {
    if (asked && !next && inside.length) {
      asked--;
      next = inside.shift()!;
      turning = 0;
    }
    if (!next) return;
    turning += dt;
    const out = actors.length + balls.length;
    if (out >= MOST) {
      // whoever's been out longest goes — if they've popped yet
      if (!balls.length || (actors.length && !balls.some((b) => b.home))) sendHome(actors[0]);
      return;
    }
    if (turning < TURN) return;
    balls.push({ name: next, x: spout, up: 1, vy: 0, y: 0, turn: 0, to: spot() ?? springs[0].l + 20, shake: 0, home: false, on: -1 });
    next = null;
    turning = 0;
  };

  const roll = (b: Ball, dt: number) => {
    b.vy -= (560 * dt) / 1000;
    b.up += (b.vy * dt) / 1000;
    if (b.up < 0) {
      if (b.vy < -36) strike(b.x, -b.vy * 0.32);
      b.up = 0;
      b.vy = b.vy < -36 ? -b.vy * 0.42 : 0;
    }
    const to = b.to - b.x;
    if (Math.abs(to) <= 1.5) {
      b.shake += dt;
      b.y = down(b.x);
      return;
    }
    const v = b.home ? (leaving === null ? HOME : HURRY) : Math.max(20, Math.min(OUT, Math.abs(to) * 2.2));
    const step = (Math.sign(to) * v * dt) / 1000;
    b.x = Math.abs(step) > Math.abs(to) ? b.to : b.x + step;
    b.turn += step / (R * 1.57);
    const on = at(b.x);
    // off the end of one column: a bounce over the gap to the next
    if (b.on >= 0 && on < 0 && !b.up && b.x < left - 4) b.vy = 58;
    if (on >= 0 && on !== b.on && !b.up) strike(b.x, 12);
    b.on = on;
    b.y = down(b.x);
  };

  const carryOn = (a: Actor, dt: number) => {
    // a gap ahead, and somewhere to be on the other side of it
    if (a.walking && !a.up) {
      const ahead = a.x + a.dir * 5;
      if (at(ahead) < 0 && at(a.x) >= 0 && (a.target! - ahead) * a.dir > 0) a.leap();
    }
    const landed = a.step(dt);
    if (landed > 40) strike(a.x, landed * 0.42);
    a.y = down(a.x);
    if (grown.has(a)) {
      const t = grown.get(a)! + dt;
      if (t > GROW) grown.delete(a);
      else grown.set(a, t);
    }
    if (a.busy || leaving !== null) return;
    const wait = (rest.get(a) ?? 0) - dt;
    rest.set(a, wait);
    if (wait > 0) return;
    rest.set(a, 2200 + Math.random() * 4500);
    const to = spot(a);
    if (to !== null) a.goTo(to);
  };

  setUp();
  return {
    arrive() {
      live = true;
      quiet = 0;
    },
    /** gone from view: everyone's back in, ready to come out again */
    away() {
      if (!reduced) setUp();
    },
    out: () => actors.map((a) => a.sprite.name),
    count: () => actors.length + balls.length,
    met: () => met.size,
    turn() {
      if (leaving !== null) return;
      quiet = 0;
      if (reduced) {
        const { x } = actors[0];
        inside.push(actors.shift()!.sprite.name);
        appear(inside.shift()!, x);
      } else asked = Math.min(MOST, asked + 1);
    },
    /** somebody's at the machine */
    point() {
      if (!next && !reduced) nudge = NUDGE;
    },
    /** a link in this column's being pointed at: somebody comes to see */
    call(column: number) {
      if (reduced || leaving !== null || !actors.length || !springs[column]) return;
      const there = actors.find((a) => at(a.target ?? a.x) === column);
      if (there) {
        if (!there.busy) there.hop(62);
        return;
      }
      const free = actors.filter((a) => !a.moving && !a.up);
      if (!free.length) return;
      const middle = (springs[column].l + springs[column].r) / 2;
      const a = free.reduce((n, o) => (Math.abs(o.x - middle) < Math.abs(n.x - middle) ? o : n));
      const to = spot(a, column);
      if (to !== null) a.goTo(to, 2.4, () => a.hop(62));
    },
    step(dt: number) {
      clock += dt;
      if (reduced) {
        for (const a of actors) if (a.moving) a.step(dt);
        return;
      }
      if (live && leaving === null) {
        quiet += dt;
        if (quiet > ITSELF) {
          quiet = 0;
          asked = Math.max(asked, 1);
        }
        run(dt);
      }
      nudge = Math.max(0, nudge - dt);
      for (const a of actors) carryOn(a, dt);
      for (const b of balls) roll(b, dt);
      balls = balls.filter((b) => {
        if (b.home && Math.abs(b.to - b.x) <= 1.5) {
          inside.push(b.name);
          return false;
        }
        if (b.home || b.shake < SHAKE) return true;
        pop(b.x, look(b.name));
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
      bits = bits.filter((b) => (b.look === null ? b.t < 380 : b.y < DECK + 4 && b.t < 900));

      // the columns: a pixel down under anyone, sprung
      springs.forEach((s, i) => {
        const held = actors.some((a) => !a.up && at(a.x, 4) === i);
        s.v += ((held ? 1 : 0) - s.d) * 0.42 * dt - s.v * 0.011 * dt;
        s.d = Math.max(-1, Math.min(4, s.d + (s.v * dt) / 1000));
        const told = `${Math.round(s.d)}${held}`;
        if (told === s.told) return;
        s.told = told;
        stage.give(i, Math.round(s.d), held);
      });

      if (leaving === null) return;
      leaving += dt;
      if (go && leaving > LEAVE_LEAST && (!balls.length || leaving > LEAVE_MOST)) {
        go();
        go = null;
      }
    },
    draw(ctx: CanvasRenderingContext2D) {
      const ball = (name: Name, x: number, y: number, quarter: number) => {
        ctx.save();
        ctx.translate(Math.round(x) + 0.5, Math.round(y) + 0.5);
        ctx.rotate((quarter * Math.PI) / 2);
        ctx.drawImage(stage.art(CAPSULES[look(name)]), -R - 0.5, -R - 0.5);
        ctx.restore();
      };
      // the machine: the glass, the capsules in it and in its spout, then the
      // rest of it over them
      const shudder = turning && turning < TURN ? turning : nudge;
      ctx.drawImage(stage.art(BACK), left, 0);
      for (let i = Math.min(inside.length, PILE.length) - 1; i >= 0; i--) {
        const [x, y] = PILE[i];
        const jx = shudder ? Math.round(Math.sin(shudder / 26 + i * 2.1)) : 0;
        const jy = shudder ? Math.round(Math.abs(Math.cos(shudder / 40 + i))) : 0;
        ball(inside[i], left + GLOBE.x + x + jx, GLOBE.y + y - jy, (NAMES.indexOf(inside[i]) * 7) % 4);
      }
      for (const b of balls) {
        const j = b.shake ? Math.round(Math.sin(b.shake / 22) * 1.5) : 0;
        ball(b.name, b.x + j, DECK - R - 1 + b.y - b.up, Math.round(b.turn) % 4);
      }
      ctx.drawImage(stage.art(FRONT), left, 0);

      // a lamp on the collar for each of them, lit once they've been out —
      // and all of them twinkling once everybody has
      const all = met.size === NAMES.length;
      NAMES.forEach((_, i) => {
        const on = i < met.size && !(all && Math.floor(clock / 160) % NAMES.length === i);
        const x = left + LAMPS.x + i * LAMPS.gap;
        ctx.fillStyle = stage.ink(on ? "x" : "c");
        ctx.fillRect(x, LAMPS.y, 3, 2);
        ctx.fillStyle = stage.ink(on ? "n" : "b");
        ctx.fillRect(x, LAMPS.y, 1, 1);
      });
      ctx.fillStyle = stage.ink("x");
      drawDigits(ctx, String(met.size).padStart(2, "0"), left + COUNTER.x + 4, COUNTER.y + 2);
      const knob = next ? Math.floor((turning / TURN) * 8) % 4 : nudge ? 1 : 0;
      ctx.drawImage(stage.art(KNOBS[knob]), left + KNOB.x - KNOB.r, KNOB.y - KNOB.r);
      if (leaving !== null) {
        // the way back's been pressed: its arrow lit
        const y = DECK + below - PLATE.up;
        ctx.globalCompositeOperation = "source-atop";
        ctx.fillStyle = stage.ink("x", 0.55);
        ctx.fillRect(left + PLATE.x + 4, y + 4, 16, 16);
        ctx.globalCompositeOperation = "source-over";
      }

      for (const a of actors) {
        const t = grown.get(a);
        if (t === undefined) a.draw(ctx, DECK);
        else drawSprite(ctx, a.sprite, frameAt(a.sprite, a.anim(), a.t), a.x, DECK - a.up, 0, 0.35 + 0.65 * (t / GROW));
      }
      for (const b of bits) {
        if (b.y > DECK - 2) continue;
        if (b.look === null) {
          ctx.fillStyle = stage.ink(b.t < 190 ? "n" : "x");
          const s = b.t < 240 ? 2 : 1;
          ctx.fillRect(Math.round(b.x), Math.round(b.y), s, s);
          continue;
        }
        const h = R + (b.top ? 0 : 1);
        ctx.drawImage(stage.art(CAPSULES[b.look]), 0, b.top ? 0 : R, R * 2 + 1, h, Math.round(b.x) - R, Math.round(b.y), R * 2 + 1, h);
      }
    },
    hover: (x: number, y: number) => (leaving === null ? actorAt(actors, x, y, DECK) : null),
    tap(x: number, y: number) {
      const a = leaving === null && actorAt(actors, x, y, DECK);
      if (!a) return;
      perform(a, actors);
      strike(a.x, 26);
    },
    /** everyone home, then `then`. False if there's nothing to wait for, or
     *  it's been asked twice: whoever did would rather just go */
    leave(then: () => void) {
      if (reduced || leaving !== null) return false;
      leaving = 0;
      go = then;
      asked = 0;
      if (next) inside.push(next);
      next = null;
      turning = 0;
      for (const b of balls) Object.assign(b, { home: true, to: spout, shake: 0 });
      for (const a of [...actors]) sendHome(a);
      return true;
    },
  };
}

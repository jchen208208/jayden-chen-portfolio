/**
 * The Drop: a hatch in the line under the footer's words swings open and the
 * whole cast tumbles out of it, piles up, and gets to its feet. They can be
 * picked up and thrown; a move shoves whoever's next to it. On the way back
 * to the top the floor goes from under them.
 */

import type { Body, Constraint, Engine } from "matter-js";
import type { Leaves, Stage } from "../cast/CastStage";
import { breathe, shuffled } from "../cast/actor";
import { drawSprite, frameAt, hits, lasts, NAMES, type AnimName, type Sprite } from "../cast/sprites";
import { HATCH, HATCH_MOUTH, LEVER, LEVER_PULLED } from "./dropArt";

/** the physics runs at this many ms a step */
const STEP = 1000 / 60;
/** one comes through the hatch every this often (ms) */
const EVERY = 150;
/** who's lying down starts getting up after this long (ms) without a knock */
const REST = 450;
/** how wide the lever's corner is, at the right */
export const LEVER_W = 30;
/** how long the floor takes to open, and until the page sets off (ms) */
const OPEN = 260;
const LEAVE_MS = 520;

/** collision sets: the ceiling only stops those already through the hatch */
const [CAST, WALL, CEILING] = [1, 2, 4];

type Doll = {
  sprite: Sprite;
  body: Body;
  /** half its height, middle to feet */
  half: number;
  anim: AnimName;
  t: number;
  /** ms since it was last knocked about */
  calm: number;
  /** a move to play once it's on its feet; one already given its shove */
  wants: boolean;
  shoved: boolean;
  inside: boolean;
};

/** an angle within half a turn either way of upright */
const lean = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export interface DropScene extends Leaves {
  /** where everyone is, for checking */
  where(): { name: string; x: number; y: number; angle: number }[];
}

export async function makeDrop(stage: Stage): Promise<DropScene> {
  const { default: M } = await import("matter-js");
  const { w, h, floor, cast, reduced } = stage;
  const right = w - LEVER_W;
  /** the walls stand in a little, so hair and tails have room */
  const inset = 9;
  const hatchX = Math.round(right / 2);

  let engine: Engine;
  let dolls: Doll[] = [];
  let queue: Sprite[] = [];
  let ground: Body;
  let since = 0;
  /** how far open the hatch's doors are, 0–1, and which way they're going */
  let doors = 0;
  let pouring = false;
  let idleFor = 0;
  /** ms since the lever was pulled, or null */
  let left: number | null = null;
  let grip: Constraint | null = null;
  let gripped: Doll | null = null;
  let spare = 0;
  let go: (() => void) | null = null;

  const setUp = () => {
    engine = M.Engine.create({ enableSleeping: false });
    engine.gravity.scale = 0.00085;
    engine.positionIterations = 10;
    const wall = (x: number, y: number, ww: number, hh: number, category = WALL) =>
      M.Bodies.rectangle(x, y, ww, hh, { isStatic: true, friction: 0.7, collisionFilter: { category, mask: CAST } });
    ground = wall(w / 2, floor + 30, w * 3, 60);
    M.Composite.add(engine.world, [
      ground,
      wall(inset - 30, floor / 2 - 200, 60, floor + 800),
      wall(right - inset + 36, floor / 2 - 200, 60, floor + 800),
      wall(w / 2, -30, w * 3, 60, CEILING),
    ]);
    dolls = [];
    queue = shuffled(NAMES).map((n) => cast[n]);
    [since, doors, idleFor, left, pouring, go] = [0, 0, 0, null, false, null];
    grip = gripped = null;
  };

  const add = (sprite: Sprite, x: number, y: number, angle: number, inside: boolean) => {
    // a soft-cornered block about its head's width; hair and tails may overlap
    const [bw, bh] = [Math.min(31, sprite.w * 0.66), sprite.h - 3];
    const body = M.Bodies.rectangle(x, y, bw, bh, {
      angle,
      chamfer: { radius: Math.min(15, bw / 2 - 1) },
      restitution: 0.32,
      friction: 0.12,
      frictionStatic: 0.3,
      frictionAir: 0.008,
      density: 0.001,
      collisionFilter: { category: CAST, mask: CAST | WALL | (inside ? CEILING : 0) },
    });
    M.Composite.add(engine.world, body);
    const doll: Doll = { sprite, body, half: bh / 2 + 1, anim: "idle", t: Math.random() * 3000, calm: 0, wants: false, shoved: false, inside };
    dolls.push(doll);
    return doll;
  };

  const pour = (dt: number) => {
    doors = Math.min(1, doors + dt / 130);
    since += dt;
    if (doors < 1 || since < EVERY || !queue.length) return;
    since = 0;
    const doll = add(queue.shift()!, hatchX + (Math.random() - 0.5) * 6, -34, (Math.random() - 0.5) * 2.4, false);
    const side = dolls.length % 2 ? 1 : -1;
    M.Body.setVelocity(doll.body, { x: side * (1.2 + Math.random() * 3.4), y: 3 });
    M.Body.setAngularVelocity(doll.body, side * (0.04 + Math.random() * 0.12));
  };

  const upright = (d: Doll) => Math.abs(lean(d.body.angle)) < 0.16;

  /** everyone near a move is thrown a little up and away from it */
  const shove = (from: Doll) => {
    for (const d of dolls) {
      if (d === from || d === gripped) continue;
      const [dx, dy] = [d.body.position.x - from.body.position.x, d.body.position.y - from.body.position.y];
      const far = Math.hypot(dx, dy);
      if (far > 74) continue;
      const push = 1 - far / 100;
      M.Body.setVelocity(d.body, { x: Math.sign(dx || 1) * 4.2 * push, y: -4.4 * push });
      M.Body.setAngularVelocity(d.body, Math.sign(dx || 1) * 0.07 * push);
      d.calm = 0;
    }
  };

  const think = (d: Doll, dt: number) => {
    const { body } = d;
    d.t += dt;
    if (!d.inside && body.position.y > d.half + 2) {
      d.inside = true;
      body.collisionFilter.mask = CAST | WALL | CEILING;
    }
    const quick = body.speed > 1.1 || Math.abs(body.angularVelocity) > 0.05;
    d.calm = quick && d.anim !== "move" ? Math.min(d.calm, REST * 0.6) + dt * 0.25 : d.calm + dt;
    if (left !== null || d === gripped) {
      d.anim = d.sprite.anims.fall ? "fall" : "idle";
      return;
    }
    // on its way up: turned towards standing, harder the longer it's lain there
    if (d.calm > REST || d.anim === "move" || d.wants) {
      const a = lean(body.angle);
      const pull = Math.min(1, 0.35 + (d.calm - REST) / 1600);
      M.Body.setAngularVelocity(body, body.angularVelocity * 0.82 - a * 0.045 * Math.max(0.35, pull));
      if (Math.abs(a) > 0.9 && d.calm > REST && body.speed < 0.5 && Math.random() < dt / 260) M.Body.setVelocity(body, { x: body.velocity.x, y: -3.4 });
    }
    if (d.anim === "move") {
      const all = lasts(d.sprite, "move");
      if (!d.shoved && d.t > all * 0.45) {
        d.shoved = true;
        shove(d);
      }
      if (d.t < all) return;
      d.t = 0;
      d.anim = "idle";
    }
    if (d.wants && upright(d) && body.speed < 1.2) {
      d.wants = d.shoved = false;
      d.anim = "move";
      d.t = 0;
      return;
    }
    const tumbling = body.speed > 2.2 || (!upright(d) && d.calm < REST);
    const next: AnimName = tumbling && d.sprite.anims.fall ? "fall" : "idle";
    if (next !== d.anim) d.t = next === "idle" ? Math.random() * 600 : 0;
    d.anim = next;
  };

  /** the drawing it's on, and where its feet are */
  const pose = (d: Doll) => {
    const { x, y } = d.body.position;
    const a = lean(d.body.angle);
    // close to upright is drawn upright, so a standing one's pixels are square
    const angle = Math.abs(a) < 0.1 ? 0 : Math.round(a / (Math.PI / 24)) * (Math.PI / 24);
    return { frame: frameAt(d.sprite, d.anim, d.t, d.anim !== "move"), x, y: y + d.half, angle };
  };
  const under = (px: number, py: number) => {
    for (let i = dolls.length - 1; i >= 0; i--) {
      const p = pose(dolls[i]);
      if (hits(dolls[i].sprite, p.frame, p.x, p.y, px, py, p.angle)) return dolls[i];
    }
    return null;
  };

  /** already down and standing, for anyone who'd rather nothing moved */
  const settle = () => {
    pouring = false;
    const all = queue.splice(0);
    const gap = (right - 52) / (all.length - 1);
    all.forEach((s, i) => add(s, 28 + gap * i, 0, 0, true));
    dolls.forEach((d) => M.Body.setPosition(d.body, { x: d.body.position.x, y: floor - d.half }));
  };

  /** a door `long` px from its hinge at (x, y), swung `angle` down from flat */
  const door = (ctx: CanvasRenderingContext2D, x: number, y: number, long: number, dir: 1 | -1, angle: number) => {
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    for (let t = 2; t >= 0; t--) {
      ctx.fillStyle = stage.ink(t === 0 ? "a" : t === 1 ? "e" : "b");
      for (let i = 0; i <= long; i += 0.5) ctx.fillRect(Math.round(x + dir * (i * c - t * s * 0.9)), Math.round(y + i * s + t * c), 1, 1);
    }
  };

  setUp();
  if (reduced) settle();

  const scene: DropScene = {
    arrive() {
      if (!reduced && queue.length) pouring = true;
    },
    away() {
      if (reduced) return;
      M.Engine.clear(engine);
      setUp();
    },
    step(dt) {
      if (reduced) return;
      if (pouring && queue.length) pour(dt);
      else if (pouring) {
        // the last one's through: a beat, and it shuts
        idleFor += dt;
        if (idleFor > 420) doors = Math.max(0, doors - dt / 220);
        if (!doors) pouring = false;
      }
      if (left !== null && (left += dt) > LEAVE_MS) {
        go?.();
        go = null;
      }
      spare += dt;
      while (spare >= STEP) {
        spare -= STEP;
        M.Engine.update(engine, STEP);
        for (const d of dolls) think(d, STEP);
      }
    },
    draw(ctx) {
      const open = left === null ? 0 : Math.min(1, left / OPEN);
      // the hatch, behind whoever's coming out of it
      const top = stage.art(HATCH);
      const mouth = stage.art(HATCH_MOUTH);
      const hx = hatchX - Math.floor(top.width / 2);
      ctx.fillStyle = stage.ink("c");
      ctx.fillRect(0, 0, w, 1);
      if (doors > 0) ctx.drawImage(mouth, hatchX - Math.floor(mouth.width / 2), 0);
      const swing = doors * 1.6;
      const reach = Math.floor(mouth.width / 2) - 1;
      const lamp = pouring ? "x" : "z";
      door(ctx, hatchX - reach - 1, 4, reach, 1, swing);
      door(ctx, hatchX + reach + 1, 4, reach, -1, swing);
      ctx.drawImage(top, hx, 0);
      // a lamp on each hinge block, lit while they're coming
      ctx.fillStyle = stage.ink(lamp);
      ctx.fillRect(hx + 4, 4, 3, 3);
      ctx.fillRect(hx + top.width - 7, 4, 3, 3);
      if (pouring) {
        ctx.fillStyle = stage.ink("n");
        ctx.fillRect(hx + 4, 4, 1, 1);
        ctx.fillRect(hx + top.width - 7, 4, 1, 1);
      }

      // the floor: one line, or four pairs of doors swung down
      ctx.fillStyle = stage.ink("c");
      if (!open) ctx.fillRect(0, floor, w, 1);
      else {
        const pairs = 4;
        const half = right / pairs / 2;
        for (let i = 0; i < pairs; i++) {
          door(ctx, Math.round(i * half * 2), floor, half, 1, open * 1.6);
          door(ctx, Math.round((i + 1) * half * 2) - 1, floor, half, -1, open * 1.6);
        }
        ctx.fillRect(right, floor, w - right, 1);
      }
      const lever = stage.art(left === null ? LEVER : LEVER_PULLED);
      ctx.drawImage(lever, w - lever.width - 2, floor - lever.height);

      // tails and hats stop at the floor, until it opens
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, left === null ? floor : h);
      ctx.clip();
      for (const d of dolls) {
        const p = pose(d);
        if (!p.angle && d.anim === "idle" && d.sprite.anims.idle!.length === 1 && d.t % 1700 > 850) breathe(ctx, d.sprite, p.frame, p.x, p.y);
        else drawSprite(ctx, d.sprite, p.frame, p.x, p.y, p.angle);
      }
      ctx.restore();
    },
    hover: (x, y) => (left === null ? under(x, y) : null),
    press(x, y) {
      if (reduced || left !== null) return false;
      const d = under(x, y);
      if (!d) return false;
      gripped = d;
      d.wants = false;
      dolls = [...dolls.filter((o) => o !== d), d];
      const [dx, dy] = [x - d.body.position.x, y - d.body.position.y];
      const [c, s] = [Math.cos(-d.body.angle), Math.sin(-d.body.angle)];
      grip = M.Constraint.create({
        pointA: { x, y },
        bodyB: d.body,
        pointB: { x: dx * c - dy * s, y: dx * s + dy * c },
        length: 0,
        stiffness: 0.16,
        damping: 0.12,
      });
      M.Composite.add(engine.world, grip);
      return true;
    },
    drag(x, y) {
      if (grip) grip.pointA = { x: Math.max(4, Math.min(right - 4, x)), y: Math.max(6, Math.min(floor - 4, y)) };
    },
    release() {
      if (!grip || !gripped) return;
      M.Composite.remove(engine.world, grip);
      const { velocity: v } = gripped.body;
      const most = 13;
      const k = Math.min(1, most / (Math.hypot(v.x, v.y) || 1));
      M.Body.setVelocity(gripped.body, { x: v.x * k, y: v.y * k });
      gripped.calm = 0;
      gripped.t = 0;
      grip = gripped = null;
    },
    tap(x, y) {
      const d = left === null && under(x, y);
      if (!d || d.anim === "move") return;
      d.wants = true;
      d.calm = REST;
      if (!upright(d)) M.Body.setVelocity(d.body, { x: d.body.velocity.x, y: -4.5 });
    },
    leave(then) {
      if (reduced || left !== null) return false;
      left = 0;
      go = then;
      pouring = false;
      queue = [];
      if (gripped) scene.release?.();
      M.Composite.remove(engine.world, ground);
      for (const d of dolls) {
        d.t = Math.random() * 90;
        d.wants = false;
        M.Body.setVelocity(d.body, { x: (Math.random() - 0.5) * 1.5, y: 0.5 });
        M.Body.setAngularVelocity(d.body, (Math.random() - 0.5) * 0.12);
      }
      return true;
    },
    where: () => dolls.map((d) => ({ name: d.sprite.name, x: d.body.position.x, y: d.body.position.y, angle: lean(d.body.angle) })),
    destroy: () => M.Engine.clear(engine),
  };
  return scene;
}

/**
 * One of the cast on its feet: stands, strolls to a spot, hops, plays its
 * move. All in art pixels.
 */

import { drawSprite, frameAt, hits, lasts, type AnimName, type Sprite } from "./sprites";

const GRAVITY = 520;
/** how fast they go (art px a second): the profile walks at the stride they
 *  were drawn for, the waddle slower */
const WALK = 25;
const WADDLE = 17;
/** …and over a gap: how fast, and how hard they push off */
const LEAP = 80;
const LEAP_UP = 104;
/** a drop at least this fast ends in a crouch */
const HARD = 90;

export class Actor {
  /** down from the floor it's on, as that gives under it */
  y = 0;
  dir: 1 | -1 = 1;
  /** height off the floor, and how fast it's rising */
  up = 0;
  vy = 0;
  target: number | null = null;
  moving = false;
  t: number;
  private pace = 1;
  private leaping = false;
  private crouch = 0;
  private then: (() => void) | null = null;

  constructor(
    readonly sprite: Sprite,
    public x: number,
    phase = 0,
  ) {
    this.t = phase;
  }

  get walking() {
    return this.target !== null;
  }
  get busy() {
    return this.moving || this.walking || this.up > 0;
  }

  goTo(x: number, pace = 1, then?: () => void) {
    this.target = x;
    this.pace = pace;
    this.dir = x < this.x ? -1 : 1;
    this.then = then ?? null;
    this.moving = false;
  }
  stop() {
    this.target = null;
    this.then = null;
  }
  hop(v = 70) {
    if (this.up > 0) return;
    this.vy = v;
    this.up = 0.01;
  }
  /** a hop long enough for a gap, on its way across one */
  leap() {
    this.leaping = true;
    this.hop(LEAP_UP);
  }
  play() {
    if (this.moving || this.up > 0) return false;
    this.stop();
    this.moving = true;
    this.t = 0;
    return true;
  }

  /** moves on by `dt` ms; back comes how hard it landed, if it just did */
  step(dt: number) {
    // in a hurry the legs go faster, but only so fast
    this.t += dt * (this.walking ? Math.min(this.pace, 2.6) : 1);
    this.crouch = Math.max(0, this.crouch - dt);
    let landed = 0;
    if (this.moving && this.t >= lasts(this.sprite, "move")) {
      this.moving = false;
      this.t = 0;
    }
    if (this.up > 0 || this.vy > 0) {
      this.vy -= (GRAVITY * dt) / 1000;
      this.up += (this.vy * dt) / 1000;
      if (this.up <= 0) {
        landed = -this.vy;
        if (landed > HARD && !this.leaping) this.crouch = 170;
        this.up = this.vy = 0;
        this.leaping = false;
      }
    }
    if (this.target === null) return landed;
    const speed = this.leaping ? LEAP : (this.sprite.anims.left ? WALK : WADDLE) * this.pace;
    const left = this.target - this.x;
    const go = (speed * dt) / 1000;
    if (Math.abs(left) <= go) {
      this.x = this.target;
      const { then } = this;
      this.stop();
      this.t = 0;
      then?.();
    } else this.x += Math.sign(left) * go;
    return landed;
  }

  anim(): AnimName {
    const { anims } = this.sprite;
    if (this.moving) return "move";
    if (this.up > 14 && anims.fall) return "fall";
    if (this.crouch && anims.land) return "land";
    if (this.walking) return anims.left ? (this.dir < 0 ? "left" : "right") : "walk";
    return "idle";
  }
  frame() {
    return frameAt(this.sprite, this.anim(), this.t, !this.moving);
  }

  draw(ctx: CanvasRenderingContext2D, floor: number) {
    const y = floor + this.y - this.up;
    // one drawing is all some have for standing still: their top half breathes
    if (this.anim() === "idle" && this.sprite.anims.idle!.length === 1 && this.t % 1700 > 850) breathe(ctx, this.sprite, this.frame(), this.x, y);
    else drawSprite(ctx, this.sprite, this.frame(), this.x, y);
  }
  hit(px: number, py: number, floor: number) {
    return hits(this.sprite, this.frame(), Math.round(this.x), floor + this.y - Math.round(this.up), px, py);
  }
}

/** the one at a point, front first */
export function actorAt(actors: readonly Actor[], x: number, y: number, floor: number) {
  for (let i = actors.length - 1; i >= 0; i--) if (actors[i].hit(x, y, floor)) return actors[i];
  return null;
}

/** plays one's move, and anyone beside it jumps */
export function perform(actor: Actor, actors: readonly Actor[]) {
  if (!actor.play()) return;
  for (const a of actors) if (a !== actor && Math.abs(a.x - actor.x) < 70 && !a.moving) a.hop(38 + Math.random() * 20);
}

export const shuffled = <T,>(list: readonly T[]) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** how much of a standing one is legs, which stay put as the rest sinks */
const LEGS = 9;

/** a drawing with everything above the legs a pixel lower */
function breathe(ctx: CanvasRenderingContext2D, s: Sprite, frame: number, x: number, y: number) {
  const [sx, sy, w, h, dx, dy] = s.frames[frame];
  const [left, top] = [Math.round(x) + dx, Math.round(y) + dy];
  ctx.drawImage(s.sheet, sx, sy + h - LEGS, w, LEGS, left, top + h - LEGS, w, LEGS);
  ctx.drawImage(s.sheet, sx, sy, w, h - LEGS, left, top + 1, w, h - LEGS);
}

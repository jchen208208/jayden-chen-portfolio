import type { Body, Engine } from "matter-js";
import { mulberry32 } from "@/lib/svg";
import type { Spot, Stage } from "./show";

/**
 * Stickers that fall, bounce and pile up (`matter-js`). It's worked out all at
 * once and written down, a frame at a time, before any of it's shown: that's
 * what lets it be scrolled through, and it comes out the same every time.
 */

export type M = typeof import("matter-js");
export const matter = async (): Promise<M> => (await import("matter-js")).default;

/** frames written down a second, and steps worked out for each */
export const FPS = 60;
const STEPS = 3;
/** px/ms²: things this size fall this fast */
const GRAVITY = 0.0026;

export type World = {
  engine: Engine;
  /** the stickers, as they are in the pile: `size` of what they end up */
  bodies: Body[];
  rnd: () => number;
  /** goes on one frame, `each` step of it doing whatever it does */
  frame(each?: (ms: number) => void): void;
  /** out of it, for good */
  lift(i: number): Spot;
  spot(i: number): Spot;
};

export function makeWorld(m: M, { stickers }: Stage, size: number, seed = 7): World {
  const engine = m.Engine.create({ positionIterations: 10, velocityIterations: 8 });
  engine.gravity.scale = GRAVITY;
  const rnd = mulberry32(seed);
  const bodies = stickers.map(({ w, h }) => {
    // (its white edge is part of it)
    const [bw, bh] = [(w + 7) * size, (h + 7) * size];
    return m.Bodies.rectangle(0, 0, bw, bh, {
      chamfer: { radius: Math.min(bw, bh) * 0.28 },
      restitution: 0.18,
      friction: 0.75,
      frictionStatic: 1.2,
      frictionAir: 0.004,
      density: 0.0012,
    });
  });
  const ms = 1000 / FPS / STEPS;
  const spot = (i: number): Spot => ({ x: bodies[i].position.x, y: bodies[i].position.y, turn: (bodies[i].angle * 180) / Math.PI, size });
  return {
    engine,
    bodies,
    rnd,
    spot,
    frame(each) {
      for (let s = 0; s < STEPS; s++) {
        each?.(ms);
        m.Engine.update(engine, ms);
      }
    },
    lift(i) {
      m.Composite.remove(engine.world, bodies[i]);
      return spot(i);
    },
  };
}

/** what happened, a frame after another */
export class Film {
  private readonly frames: Spot[][] = [];
  get lasts() {
    return ((this.frames.length - 1) * 1000) / FPS;
  }
  add(spots: Spot[]) {
    this.frames.push(spots);
  }
  at(t: number): Spot[] {
    const at = Math.min(this.frames.length - 1, Math.max(0, (t * FPS) / 1000));
    const [a, b] = [this.frames[Math.floor(at)], this.frames[Math.ceil(at)]];
    const part = at - Math.floor(at);
    if (!part) return a;
    return a.map((spot, i) => ({
      x: spot.x + (b[i].x - spot.x) * part,
      y: spot.y + (b[i].y - spot.y) * part,
      turn: spot.turn + (b[i].turn - spot.turn) * part,
      size: spot.size + (b[i].size - spot.size) * part,
      over: spot.over,
      seen: spot.seen,
      peel: spot.peel,
    }));
  }
}

/** a breath, so that working it out doesn't hold the page up */
export const breathe = () => new Promise<void>((on) => setTimeout(on));

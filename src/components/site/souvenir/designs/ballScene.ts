/**
 * The tennis balls: everyone's in a basket, and a new one waits on the floor
 * at the other end to be thrown in. In the air it's a ball that bounces;
 * once it's in the basket it's one more in a pile that settles. Wherever a
 * throw ends up, it hops in by itself in the end.
 */

import { mulberry32 } from "@/lib/svg";
import type { Souvenir } from "@/lib/souvenirs/types";
import type { Scene, Stage } from "../PixelCanvas";
import { STAGE } from "../Spots";
import { BALLS, BASKET, BASKET_AT, BASKET_BACK, BASKET_FRONT, FLOOR, initials, R } from "./ballArt";

/** art px a second, a second */
const FALL = 300;
/** a step of the physics, s: small, so nothing goes through anything */
const H = 1 / 240;
const BOUNCE = 0.64;
/** the hardest it can be thrown */
const HARDEST = 330;
/** where it waits, and how long (ms) before it goes by itself */
const HAND = { x: 16, y: FLOOR - R } as const;
const PATIENCE = 9000;
/** how far (art px) it can be carried before it has to be let go */
const REACH = 60;
/** how long (ms) a stopped ball sits outside the basket, and the pile's given
 *  to settle */
const SIT = 350;
/** how long (ms) it's let bounce about before it hops in from the floor */
const PLAY = 2000;
const SETTLE = 1100;

type Ball = { s: Souvenir; x: number; y: number; vx: number; vy: number; marks: ReturnType<typeof initials> };
type Phase = "waiting" | "held" | "flying" | "settling";

export type BallScene = ReturnType<typeof makeBalls>;

export function makeBalls(stage: Stage, rest: (at: Map<string, readonly [number, number]>) => void) {
  /** in the basket, oldest first */
  let pile: Ball[] = [];
  let mine: Ball | null = null;
  let phase: Phase = "waiting";
  let done: (() => void) | null = null;
  let clock = 0;
  let still = 0;
  /** it's hopping in by itself: in front of the basket's side, not into it */
  let sure = false;
  let aloft = 0;
  let spare = 0;
  let turn = 0;
  let trail: { x: number; y: number; t: number }[] = [];

  /** the pile a step on: each falls, then they're all pushed apart until
   *  nothing overlaps, and how far they really got is how fast they're going */
  const settle = () => {
    const was = pile.map((b) => [b.x, b.y]);
    for (const b of pile) {
      b.vy += FALL * H;
      b.x += b.vx * H;
      b.y += b.vy * H;
    }
    for (let k = 0; k < 5; k++) {
      for (let i = 0; i < pile.length; i++)
        for (let j = i + 1; j < pile.length; j++) {
          const [a, b] = [pile[i], pile[j]];
          const [dx, dy] = [b.x - a.x, b.y - a.y];
          const far = Math.hypot(dx, dy) || 0.01;
          const push = (R * 2 + 0.8 - far) / 2;
          if (push <= 0) continue;
          a.x -= (dx / far) * push;
          a.y -= (dy / far) * push;
          b.x += (dx / far) * push;
          b.y += (dy / far) * push;
        }
      for (const b of pile) {
        b.x = Math.max(BASKET.l + R, Math.min(BASKET.r - R, b.x));
        b.y = Math.min(BASKET.bottom - R, b.y);
      }
    }
    pile.forEach((b, i) => {
      b.vx = ((b.x - was[i][0]) / H) * 0.985;
      b.vy = ((b.y - was[i][1]) / H) * 0.985;
    });
  };
  const freeze = () => pile.forEach((b) => (b.vx = b.vy = 0));
  const tellRest = () => rest(new Map(pile.map((b) => [b.s.id, [b.x, b.y] as const])));

  /** up and over the rim from wherever it is, into the middle */
  const lob = () => {
    if (!mine) return;
    const peak = R + 1;
    const up = Math.sqrt((2 * Math.max(8, mine.y - peak)) / FALL);
    const down = Math.sqrt((2 * (BASKET.top - peak)) / FALL);
    mine.vy = -up * FALL;
    mine.vx = ((BASKET.l + BASKET.r) / 2 - mine.x) / (up + down);
    phase = "flying";
    still = 0;
    sure = true;
  };

  const fly = (b: Ball) => {
    b.vy += FALL * H;
    b.x += b.vx * H;
    b.y += b.vy * H;
    if (b.y > FLOOR - R) {
      b.y = FLOOR - R;
      b.vy = b.vy > 26 ? -b.vy * BOUNCE : 0;
      b.vx *= b.vy ? 0.86 : 0.988;
    }
    if (b.x < R) [b.x, b.vx] = [R, Math.abs(b.vx) * BOUNCE];
    if (b.x > BASKET.r - R) [b.x, b.vx] = [BASKET.r - R, -Math.abs(b.vx) * 0.35];
    if (sure) return;
    // the basket's near side, and the rim along the top of it
    const near = Math.max(BASKET.top, b.y);
    const [dx, dy] = [b.x - (BASKET.l - 2), b.y - near];
    const far = Math.hypot(dx, dy);
    if (far < R && far > 0) {
      const [nx, ny] = [dx / far, dy / far];
      const into = b.vx * nx + b.vy * ny;
      b.x += nx * (R - far);
      b.y += ny * (R - far);
      if (into < 0) {
        b.vx -= (1 + BOUNCE) * into * nx;
        b.vy -= (1 + BOUNCE) * into * ny;
      }
    }
  };

  return {
    show(all: Souvenir[], fresh: string | null, played: () => void) {
      if (fresh && mine?.s.id === fresh) return;
      const old = new Map(pile.map((b) => [b.s.id, b]));
      const rnd = mulberry32(7);
      const marks = (s: Souvenir) => initials(s.name);
      const before = pile.length;
      pile = [];
      // each new to the basket's dropped in on the ones before it
      for (const s of [...all].reverse()) {
        if (s.id === fresh) continue;
        const had = old.get(s.id);
        if (had) {
          pile.push(had);
          continue;
        }
        pile.push({ s, x: BASKET.l + R + rnd() * (BASKET.r - BASKET.l - R * 2), y: BASKET.top - 10, vx: 0, vy: 0, marks: marks(s) });
        for (let k = 0; k < 150; k++) settle();
      }
      if (pile.length !== before || pile.some((b) => !old.has(b.s.id))) for (let k = 0; k < 240; k++) settle();
      freeze();
      tellRest();
      const s = all.find((o) => o.id === fresh);
      mine = s ? { s, ...HAND, vx: 0, vy: 0, marks: marks(s) } : null;
      [phase, done, clock, still, spare, turn, sure] = ["waiting", s ? played : null, 0, 0, 0, 0, false];
      stage.wake();
    },
    /** picked up, or carried, to here */
    carry(x: number, y: number, now: number) {
      if (!mine || phase === "flying" || phase === "settling") return;
      phase = "held";
      mine.x = Math.max(R, Math.min(REACH, x));
      mine.y = Math.max(R - 20, Math.min(FLOOR - R, y));
      trail = [...trail.filter((p) => now - p.t < 90), { x: mine.x, y: mine.y, t: now }];
    },
    /** let go: off it goes as fast as it was moving, or, if it was only
     *  pressed, a good throw's done for them */
    letGo(now: number) {
      if (!mine || phase !== "held") return;
      const from = trail.find((p) => now - p.t < 90);
      const dt = from ? Math.max(16, now - from.t) / 1000 : 1;
      const [vx, vy] = from ? [(mine.x - from.x) / dt, (mine.y - from.y) / dt] : [0, 0];
      const fast = Math.hypot(vx, vy);
      trail = [];
      if (fast < 40) return lob();
      const k = Math.min(1, HARDEST / fast);
      [mine.vx, mine.vy] = [vx * k, vy * k];
      [phase, still, aloft] = ["flying", 0, 0];
    },
    throwIt: lob,
    step(dt: number) {
      clock += dt;
      if (phase === "waiting" && mine && clock > PATIENCE) lob();
      if (phase === "flying" || phase === "settling") {
        spare += dt / 1000;
        for (; spare >= H; spare -= H) {
          if (phase === "flying" && mine) {
            fly(mine);
            turn += Math.hypot(mine.vx, mine.vy) * H * Math.sign(mine.vx || 1);
            const inside = mine.x > BASKET.l + R - 2 && mine.y > BASKET.top + 2;
            const landing = pile.some((b) => Math.hypot(b.x - mine!.x, b.y - mine!.y) < R * 2) && mine.x > BASKET.l + 2;
            if ((inside || landing) && (!sure || mine.vy > 0)) {
              pile.push(mine);
              [mine, phase, still] = [null, "settling", 0];
            }
          }
          if (phase === "settling") settle();
        }
        if (phase === "flying" && mine) {
          aloft += dt;
          const down = mine.y > FLOOR - R - 1;
          still = down && Math.hypot(mine.vx, mine.vy) < 14 ? still + dt : 0;
          if (still > SIT || (down && !sure && aloft > PLAY)) lob();
        }
        if (phase === "settling" && (still += dt) > SETTLE) {
          phase = "waiting";
          freeze();
          tellRest();
          const tell = done;
          done = null;
          tell?.();
        }
      }
      return mine !== null || phase === "settling";
    },
    draw(ctx: CanvasRenderingContext2D) {
      ctx.fillStyle = stage.ink("c");
      ctx.fillRect(0, FLOOR, STAGE.w, 1);
      ctx.drawImage(stage.art(BASKET_BACK), BASKET_AT.x, BASKET_AT.y);
      const put = (b: Ball, age: number, spin: number, y = b.y) => {
        const [cx, cy] = [Math.round(b.x), Math.round(y)];
        ctx.drawImage(stage.art(BALLS[Math.min(BALLS.length - 1, age)][spin]), cx - R, cy - R);
        if (spin) return;
        ctx.fillStyle = stage.ink("o");
        for (const [x, py] of b.marks) ctx.fillRect(cx + x, cy + py, 1, 1);
      };
      pile.forEach((b, i) => put(b, Math.floor((pile.length - 1 - i) / 5), 0));
      if (mine && phase === "flying") put(mine, 0, ((Math.floor(turn / 7) % 4) + 4) % 4);
      else if (mine) {
        // waiting, it bounces on the spot
        const u = (clock % 900) / 900;
        put(mine, 0, 0, phase === "held" ? mine.y : HAND.y - Math.sin(u * Math.PI) * 9);
      }
      ctx.drawImage(stage.art(BASKET_FRONT), BASKET_AT.x, BASKET_AT.y);
    },
  } satisfies Scene & Record<string, unknown>;
}

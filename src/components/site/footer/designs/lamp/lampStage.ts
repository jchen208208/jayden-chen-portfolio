/**
 * The lamp, working: it swings over to whichever of its spots it's sent to,
 * its shade hanging back as it sets off and swinging on as it stops, and its
 * light goes with it, on the wall behind and over what's on it. Its canvas is only drawn while something's moving.
 */

import { css, onThemeChange, readColours } from "../../cast/colours";
import { BOARD, CHAIN, drawLamp, FLOOR, lightAt, OVER, pose, PX, rimAt, SPILL } from "./lampArt";

/** the swing: a spring that goes a little past and comes back */
const PULL = 118;
const DRAG = 15;
/** …which leans into it rather than starting at a jump (ms) */
const EASE_IN = 110;
/** the shade on its joint: how hard it swings, and how far it can (degrees) */
const HANG = 340;
const HANG_DRAG = 15;
const SWAY = 0.0011;
const MOST_LEAN = 13;
/** this near a spot (art px), its light's on what's there */
const NEAR = 42;
/** a pull of its chain (ms): the way down, when the light goes, and in all */
const DOWN = 90;
const PULLED = 260;
/** how far the chain gives */
const GIVE = 3;
/** where a figure's middle is, in rows over the shelf */
const MIDDLE = 30;

/** how it is for a figure: in the light, or which side of it that's on, or
 *  nowhere, with the lamp off */
export type Side = "lit" | "left" | "right" | "off";

/** how long the dark's there to be seen before the page moves */
const DARK = 230;

export type LampHandle = {
  /** where its post is, its spots, and the middles of whoever stands there, in
   *  art pixels, and how wide the shelf is */
  lay(post: number, spots: readonly number[], stands: readonly number[], shelf: number): void;
  /** swings over to a spot. `wake`: whoever's there does their move */
  aim(spot: number, wake: boolean): void;
  pull(): void;
  /** lights off, then `go`. False if there's no waiting for it */
  leave(go: () => void): boolean;
  /** as it was to begin with */
  reset(): void;
  stop(): void;
};

export function makeLamp(
  canvas: HTMLCanvasElement,
  /** the button over its chain, kept there */
  chain: HTMLElement,
  /** what's in the light, cut to its shape; their top's the words' */
  bright: readonly HTMLElement[],
  {
    home,
    reduced,
    onLight,
    onOff,
    onArrive,
    onSide,
  }: {
    home: number;
    reduced: boolean;
    /** what its light's on now, if anything */
    onLight: (spot: number | null) => void;
    onOff: (on: boolean) => void;
    /** it's got to a spot it was sent to to wake someone */
    onArrive: (spot: number) => void;
    /** the light's come onto a figure, left it, or gone round it */
    onSide: (stand: number, side: Side) => void;
  },
): LampHandle {
  const ctx = canvas.getContext("2d")!;
  let colours = readColours();
  let post = 0;
  let shelf = 0;
  let spots: readonly number[] = [];
  let stands: readonly number[] = [];
  let sides: Side[] = [];
  let target = home;
  let wake = false;
  /** ms since it set off */
  let since = 0;
  let x = 0;
  let speed = 0;
  let lean = 0;
  let swing = 0;
  let on = true;
  let lit: number | null = home;
  let pulling: { t: number; done: boolean } | null = null;
  let leaving: { t: number; go: () => void } | null = null;
  let raf = 0;
  let last = 0;

  const ink = (letter: string, alpha?: number) => css(colours[letter], alpha);

  const look = () => {
    if (!spots.length) return;
    const i = on ? spots.findIndex((s) => Math.abs(s - x) < NEAR) : -1;
    const now = i < 0 ? null : i;
    if (now !== lit) onLight((lit = now));

    const rim = rimAt(pose(post, x).head, lean);
    const l = lightAt(lean, FLOOR - MIDDLE - rim.y);
    stands.forEach((at, n) => {
      const off = rim.x + l.x - at;
      const side = !on ? "off" : Math.abs(off) <= l.half ? "lit" : off < 0 ? "left" : "right";
      if (side !== sides[n]) onSide(n, (sides[n] = side));
    });
  };
  const flip = () => {
    on = !on;
    onOff(on);
    look();
  };

  const paint = () => {
    if (!spots.length) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.translate(0, SPILL);
    const p = pose(post, x);
    const rim = rimAt(p.head, lean);
    let shape = "";
    if (on) {
      ctx.fillStyle = ink("x", 0.1);
      // its sides, down and up again, a step at a time
      const right: string[] = [];
      const left: string[] = [];
      for (let y = Math.round(rim.y) + 2; y < FLOOR; y++) {
        const l = lightAt(lean, y - rim.y);
        const [a, w] = [Math.round(rim.x + l.x) - l.half, l.half * 2 + 1];
        ctx.fillRect(a, y, w, 1);
        const [t, b] = [(y - OVER) * PX, (y + 1 - OVER) * PX];
        right.push(`${(a + w) * PX}px ${t}px`, `${(a + w) * PX}px ${b}px`);
        left.push(`${a * PX}px ${t}px`, `${a * PX}px ${b}px`);
      }
      shape = `polygon(${[...right, ...left.reverse()].join()})`;
      // where it lands, along the shelf's edge: brightest in the middle
      const l = lightAt(lean, FLOOR - rim.y);
      const mid = Math.round(rim.x + l.x);
      for (const [less, letter] of [[0, "y"], [16, "x"], [42, "v"]] as const) {
        const [a, b] = [Math.max(0, mid - l.half + less), Math.min(shelf, mid + l.half - less + 1)];
        ctx.fillStyle = ink(letter);
        if (b > a) ctx.fillRect(a, FLOOR, b - a, 1);
      }
    }
    for (const el of bright) el.style.clipPath = shape;
    drawLamp(
      (cx, cy, letter) => {
        ctx.fillStyle = ink(letter);
        ctx.fillRect(cx, cy, 1, 1);
      },
      p,
      lean,
      on,
    );
    // the chain, off the rim; it hangs back a little too
    const down = pulling && pulling.t < DOWN * 1.6 ? GIVE : 0;
    const r = (lean * Math.PI) / 180;
    const top = { x: rim.x + Math.cos(r) * CHAIN.x, y: Math.round(rim.y + Math.sin(r) * CHAIN.x) + 1 };
    for (let i = 0; i < CHAIN.long; i++) {
      const end = CHAIN.long - 1 - i;
      ctx.fillStyle = ink(end === 0 ? (on ? "y" : "b") : end === 1 ? (on ? "x" : "m") : i % 2 ? "b" : "c");
      ctx.fillRect(Math.round(top.x - (lean * i) / 60), top.y + i + Math.round((down * i) / CHAIN.long), 1, 1);
    }
    chain.style.transform = `translate(${(Math.round(top.x) - 7) * PX}px, ${(top.y - 1) * PX}px)`;
  };

  const step = (dt: number) => {
    since += dt;
    const s = dt / 1000;
    const goal = spots[target];
    const push = PULL * (goal - x) * Math.min(1, since / EASE_IN) - DRAG * speed;
    speed += push * s;
    x += speed * s;
    const hang = Math.max(-MOST_LEAN, Math.min(MOST_LEAN, push * SWAY));
    swing += (HANG * (hang - lean) - HANG_DRAG * swing) * s;
    lean += swing * s;
    if (Math.abs(goal - x) < 0.3 && Math.abs(speed) < 3 && Math.abs(lean) < 0.4 && Math.abs(swing) < 6) {
      x = goal;
      speed = lean = swing = 0;
    }
    if (wake && Math.abs(goal - x) < 8) {
      wake = false;
      onArrive(target);
    }
  };
  const still = () => x === spots[target] && !speed && !lean && !pulling && !leaving;

  const tick = (now: number) => {
    // no more than this for a frame, so a hidden tab doesn't jump on return
    const dt = Math.min(40, now - (last || now));
    last = now;
    // in small steps, so a slow frame doesn't throw the spring about
    for (let left = dt; left > 0; left -= 4) step(Math.min(4, left));
    if (pulling) {
      pulling.t += dt;
      if (!pulling.done && pulling.t >= DOWN) {
        pulling.done = true;
        flip();
      }
      if (pulling.t >= PULLED) pulling = null;
    }
    look();
    if (leaving && !on) {
      leaving.t += dt;
      if (leaving.t >= DARK) {
        const { go } = leaving;
        leaving = null;
        go();
      }
    }
    paint();
    raf = still() ? 0 : requestAnimationFrame(tick);
  };
  const start = () => {
    if (raf || !spots.length) return;
    last = 0;
    raf = requestAnimationFrame(tick);
  };
  const unwatch = onThemeChange(() => {
    colours = readColours();
    paint();
  });

  const put = (spot: number) => {
    target = spot;
    x = spots[spot] ?? 0;
    speed = lean = swing = 0;
  };

  return {
    lay(at, to, who, wide) {
      post = at;
      spots = to;
      stands = who;
      sides = [];
      shelf = wide;
      put(target);
      look();
      paint();
    },
    aim(spot, wakes) {
      if (!on) return;
      if (reduced) {
        put(spot);
        look();
        return paint();
      }
      if (spot !== target) since = 0;
      target = spot;
      wake = wakes;
      start();
    },
    pull() {
      if (pulling) return;
      if (reduced) {
        flip();
        return paint();
      }
      pulling = { t: 0, done: false };
      start();
    },
    leave(go) {
      if (reduced || !on || leaving) return false;
      leaving = { t: 0, go };
      pulling ??= { t: 0, done: false };
      start();
      return true;
    },
    reset() {
      cancelAnimationFrame(raf);
      raf = 0;
      pulling = leaving = null;
      wake = false;
      put(home);
      if (!on) flip();
      look();
      paint();
    },
    stop() {
      cancelAnimationFrame(raf);
      unwatch();
    },
  };
}

/** rows of canvas in all */
export const ROWS = SPILL + FLOOR + BOARD;

import { clamp } from "@/lib/svg";
import { drawGhost, GHOST, type Pose } from "./ghostArt";
import { canvas } from "./picture";
import "./ghost.css";

/**
 * The ghost itself, drawn on a canvas and put wherever it's told to be. Only what
 * it does with its tail, its eyes and its arm is by itself.
 */

/** the top of its head's middle, px */
export type At = { x: number; y: number };

/** ms to each thing it does by itself */
const TICK_MS = 170;
/** how many of its canvas's pixels one of its own is */
const FINE = 8;
/** ms its tail takes to follow it, and how far that goes for a pixel of the window's
 *  to each ms */
const TRAILS = { after: 150, far: 5.5 } as const;
/** how its arm goes, a tick each */
const WAVE = [1, 2, 1, 2, 1, 2, 0] as const;

/** in `frame`, over everything in it; and, if it ever goes behind something, another
 *  of it that comes right after `back` */
export function ghostSprite(frame: HTMLElement, back?: Element) {
  const made = () => {
    const { el, ctx } = canvas(GHOST.w * FINE, GHOST.h * FINE);
    el.className = "mv-ghost";
    el.setAttribute("aria-hidden", "true");
    el.style.visibility = "hidden";
    return { el, ctx };
  };
  const over = made();
  frame.append(over.el);
  const behind = back && made();
  if (behind) back.after(behind.el);
  const [small, image] = [canvas(GHOST.w, GHOST.h), new ImageData(GHOST.w, GHOST.h)];
  let inks: Record<string, readonly number[]> = {};
  const relight = () => {
    const root = getComputedStyle(document.documentElement);
    const rgb = (token: string) => {
      small.ctx.fillStyle = root.getPropertyValue(token).trim();
      small.ctx.fillRect(0, 0, 1, 1);
      return [...small.ctx.getImageData(0, 0, 1, 1).data];
    };
    inks = { w: [255, 255, 255, 255], p: rgb("--glow-pale"), k: rgb("--card") };
  };
  relight();

  let pose: Pose = { lean: 0, look: 0 };
  let drawn = "";
  /** which of its pixels there are to see, and where it is */
  let seen: ((x: number, y: number) => boolean) | null = null;
  /** it's got hold of something over it */
  let holds = false;
  /** the way it's looking, if it's not where it's going */
  let faces: number | undefined;
  let on: typeof over | null = null;
  const draw = () => {
    if (!on) return;
    // (the same as it was, more often than not)
    const now = seen ? "" : JSON.stringify([pose, on === over]);
    if (now && now === drawn) return;
    drawn = now;
    image.data.fill(0);
    drawGhost(pose, (x, y, ink) => {
      if (x >= 0 && y >= 0 && x < GHOST.w && y < GHOST.h && (!seen || seen(x, y))) image.data.set(inks[ink], (y * GHOST.w + x) * 4);
    });
    small.ctx.putImageData(image, 0, 0);
    on.ctx.imageSmoothingEnabled = false;
    on.ctx.clearRect(0, 0, on.el.width, on.el.height);
    on.ctx.drawImage(small.el, 0, 0, on.el.width, on.el.height);
  };

  /* ── what it does by itself ── */
  let ticks = 0;
  let blinks = 0;
  let waving = -1;
  let last: (At & { when: number }) | null = null;
  /** how fast it's going across, evened out, px to a ms */
  let speed = 0;
  let settling = 0;
  const tick = () => {
    if (!on || document.hidden) return;
    ticks++;
    if (blinks > 0) blinks--;
    else if (Math.random() < 0.05) blinks = 1;
    if (waving >= 0) waving = waving < WAVE.length - 1 ? waving + 1 : -1;
    pose = { ...pose, curl: ((ticks >> 2) & 1) as 0 | 1, blink: blinks > 0, wave: waving < 0 ? (holds ? 1 : 0) : WAVE[waving] };
    draw();
  };
  const timer = window.setInterval(tick, TICK_MS);
  /** which way its tail's trailing, and it's looking, for how fast it's going: neither
   *  changes for a speed that's just about there */
  const trail = () => {
    const sway = clamp(-speed * TRAILS.far, -5, 5);
    const lean = Math.abs(sway - pose.lean) > 0.75 ? Math.round(sway) : pose.lean;
    const look = Math.abs(speed) > 0.12 ? Math.sign(speed) : Math.abs(speed) < 0.03 ? 0 : pose.look;
    if (lean !== pose.lean || look !== pose.look) pose = { ...pose, lean, look };
  };
  /** its tail comes back under it once it's stopped */
  const settle = (now: number) => {
    settling = 0;
    if (!last) return;
    if (now - last.when > 60) {
      speed *= 0.9;
      if (Math.abs(speed) < 0.01) speed = 0;
      trail();
      if (!speed) pose = { ...pose, lean: 0, look: faces ?? 0 };
      draw();
    }
    if (speed) settling = requestAnimationFrame(settle);
  };

  return {
    /** at `at` in the frame, px, the top of its head's middle: `px` to one of its
     *  pixels */
    put(at: At, px: number, how: { behind?: { x: number; y: number; scale: number }; seen?: typeof seen; holds?: boolean; reach?: Pose["reach"]; looks?: number }) {
      const to = (how.behind && behind) || over;
      if (to !== on) {
        if (on) on.el.style.visibility = "hidden";
        to.el.style.visibility = "";
        on = to;
        drawn = "";
      }
      const corner = { x: at.x - (GHOST.x + GHOST.head / 2) * px, y: at.y - GHOST.y * px };
      const { x, y, scale } = how.behind ?? { x: 0, y: 0, scale: 1 };
      to.el.style.transform = `translate(${((corner.x - x) / scale).toFixed(3)}px, ${((corner.y - y) / scale).toFixed(3)}px) scale(${(px / scale / FINE).toFixed(5)})`;
      // which way it's going, for its tail to trail after it
      const when = performance.now();
      const since = last ? when - last.when : 0;
      if (last && since > 0) speed += ((at.x - last.x) / since - speed) * (1 - Math.exp(-since / TRAILS.after));
      if (!last || since > 0) last = { ...at, when };
      trail();
      holds = !!how.holds;
      faces = how.looks;
      pose = { ...pose, ...(faces !== undefined && { look: faces }), reach: how.reach ?? 0, ...(waving < 0 && { wave: holds ? 1 : 0 }) };
      seen = how.seen ?? null;
      draw();
      if (speed && !settling) settling = requestAnimationFrame(settle);
    },
    /** back in the pipes */
    gone() {
      if (on) on.el.style.visibility = "hidden";
      on = last = null;
      speed = 0;
      holds = false;
    },
    wave() {
      if (waving < 0) waving = 0;
    },
    over: over.el,
    relight() {
      relight();
      drawn = "";
      draw();
    },
    remove() {
      window.clearInterval(timer);
      cancelAnimationFrame(settling);
      over.el.remove();
      behind?.el.remove();
    },
  };
}

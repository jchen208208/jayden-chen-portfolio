import { clamp } from "@/lib/svg";
import { STAGE } from "@/components/site/souvenir/wall/stage";
import { WORDS_H } from "../SignOffWords";
import { CAP } from "../name/art";
import { onRelight, placeIn } from "../sections/passage/stage";
import { drawGhost, GHOST, type Pose } from "./ghostArt";
import { lampSway } from "./lampSway";
import { AWAY } from "./camera";
import { along, easeInOut, lerp, type Move } from "./move";
import { DESK_POSE, deskWidth } from "./now";
import { GLASS } from "./picture";
import { canvas, COLS, ROOM_OF, ROWS, roomSheet } from "./room";
import { chairAlone } from "./solid";
import { solidModels } from "./standing";
import { POST } from "./things";
import { besides, EYE, inTo, PASSING, viewer } from "./view";
import "./ghost.css";

/**
 * The page scrolls away and the ghost in the name's pipes doesn't: they lift off
 * it, and it goes on down round the desk. It pulls the lamp's chain, and goes down
 * behind the desk to the chair: it gets hold of that by its arm, swings it round and
 * lets go of it. From there it only goes down, past the PC, whose fans start, and
 * through the floor, with the view going after it, to wave by the "Hi!".
 *
 * It's where the scroll puts it. Only what it does with its tail, its eyes and
 * its arm is by itself, and how the lamp goes on swaying.
 */

type At = { x: number; y: number };

/* ── its way round the desk ────────────────────────────────────────────────── */

type Way = readonly (readonly [p: number, x: number, y: number])[];
/** when it's got hold of the chair, and lets go of it, and that's stopped; */
const SWINGS = [0.54, 0.77, 0.985] as const;
/** how far round the chair goes with it, and altogether, in degrees; how fast it sets
 *  off, to the whole of the way in; */
const TURNS = { held: 180, all: 360, off: 640 } as const;
/** and how fast it's going when it lets go, to the whole of the way in: as much as there
 *  is for it to only get slower from there */
const FLUNG = (1.5 * (TURNS.all - TURNS.held)) / (SWINGS[2] - SWINGS[1]);
/** how far from the chair's post it is while it's holding on to it, where the top of its
 *  head is, and how much further down that is by when it lets go */
const HOLD = { r: 29, y: 121, sinks: 6 } as const;
/** when it's where, `p` of the way in: the top of its head, in the room's art pixels.
 *  Down to the chair, */
const COMES: Way = [
  // up to the lamp's chain, and down with it
  [0.297, 244, 44],
  [0.32, 244, 47],
  [0.347, 244, 51],
  // looking over the experience laptop, down behind it
  [0.392, 238, 64],
  [0.45, 232, 88],
  // and out from under the desk, to the chair's arm
  [0.504, 231, 112],
  [SWINGS[0], POST.x + HOLD.r, HOLD.y],
];
/** where it's got to by the end of the way in, on its way down from the chair, and how
 *  fast it's still going then, to how fast it's been going */
const DOWN = { x: 157, y: 149, still: 1.25 } as const;
/** and when it's down by the "Hi!", of the way out: it goes along with that from there;
 *  and when it waves */
const LANDS = 0.62;
const WAVES = 0.8;
/** when it goes behind the desk, and comes out from under it */
const BEHIND = [0.36, 0.513] as const;
/** when it leaves the pipes behind, and gets to the lamp */
const LEAVES = [0, 0.297] as const;
/** when it's got hold of the chain, and the lamp comes on, and the chain's up again; */
const PULLS = [0.306, 0.347, 0.36] as const;
/** the part of the room the chair has to turn in, how sharp that is, a dot of its canvas
 *  to an art pixel, and how far round it is once it has all of its depth, in degrees */
const SPUN = { x: 156, y: 94, w: 88, h: 78, dots: 8, fills: 60 } as const;
/** when the fans start: it's going down past them */
const FANS_AT = 0.88;
/** art pixels from the foot of the desk to the top of what's under it, by the end */
const CLEAR = 9;

/** a smooth way through places, each with when it's there, that sets off and stops
 *  gently */
function through(at: Way) {
  const speed = at.map((_, i) => {
    if (!i || i === at.length - 1) return [0, 0];
    const [a, b] = [at[Math.max(0, i - 1)], at[Math.min(at.length - 1, i + 1)]];
    return [1, 2].map((k) => (b[k] - a[k]) / (b[0] - a[0]));
  });
  return (p: number): At => {
    let i = 0;
    while (i < at.length - 2 && p > at[i + 1][0]) i++;
    const [a, b] = [at[i], at[i + 1]];
    const long = b[0] - a[0];
    const t = clamp((p - a[0]) / long, 0, 1);
    const [x, y] = [0, 1].map((k) => a[k + 1] + along(t, b[k + 1] - a[k + 1], speed[i][k] * long, speed[i + 1][k] * long));
    return { x, y };
  };
}

const comesBy = through(COMES);
/** how far round the chair is, in degrees: swung, and then slower and slower */
const turnedBy = (p: number) => {
  const [from, off, still] = SWINGS;
  if (p <= from || p >= still) return p <= from ? 0 : TURNS.all;
  const long = p < off ? off - from : still - off;
  return p < off ? along((p - from) / long, TURNS.held, TURNS.off * long, FLUNG * long) : TURNS.held + along((p - off) / long, TURNS.all - TURNS.held, FLUNG * long, 0);
};
/** where it is, how much nearer than the chair's post, and how much it goes by where the
 *  chair is rather than the desk, 0 to 1 */
const roundAt = (p: number): At & { near: number; by: number } => {
  const [from, off] = SWINGS;
  if (p < from) return { ...comesBy(p), near: 0, by: easeInOut(clamp((p - from + 0.09) / 0.09, 0, 1)) };
  const sunk = HOLD.y + HOLD.sinks * clamp((p - from) / (off - from), 0, 1) ** 2;
  if (p > off) {
    const t = clamp((p - off) / (1 - off), 0, 1);
    return { x: lerp(POST.x - HOLD.r, DOWN.x, easeInOut(t)), y: sunk + along(t, DOWN.y - sunk, (2 * HOLD.sinks * (1 - off)) / (off - from), (DOWN.y - sunk) * DOWN.still), near: 0, by: 1 - easeInOut(t) };
  }
  // round the front of the chair with its arm
  const a = (turnedBy(p) * Math.PI) / 180;
  return { x: POST.x + HOLD.r * Math.cos(a), y: sunk, near: HOLD.r * Math.sin(a), by: 1 };
};

/* ── itself ────────────────────────────────────────────────────────────────── */

/** ms to each thing it does by itself */
const TICK_MS = 170;
/** how many of its canvas's pixels one of its own is */
const FINE = 8;
/** ms its tail takes to follow it, and how far that goes for a pixel of the window's
 *  to each ms */
const TRAILS = { after: 150, far: 5.5 } as const;
/** how its arm goes, a tick each */
const WAVE = [1, 2, 1, 2, 1, 2, 0] as const;

function ghost(frame: HTMLElement, desk: HTMLElement) {
  const back = desk.querySelector('svg[data-off="back"]')!;
  // one over everything, and one behind the desk
  const [over, behind] = [frame, back].map((home) => {
    const { el, ctx } = canvas(GHOST.w * FINE, GHOST.h * FINE);
    el.className = "mv-ghost";
    el.setAttribute("aria-hidden", "true");
    el.style.visibility = "hidden";
    if (home === frame) frame.append(el);
    else back.after(el);
    return { el, ctx };
  });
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
      const to = how.behind ? behind : over;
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
      behind.el.remove();
    },
  };
}

/** what it does with the chair: gets hold of it on whichever side it's on, and watches it
 *  once it's let go */
const swings = (p: number, turned: number): { reach?: Pose["reach"]; looks?: number } => {
  const [from, off, still] = SWINGS;
  if (p < from - 0.02 || p > still) return {};
  if (p > off) return { looks: 1 };
  const side = Math.cos((turned * Math.PI) / 180);
  const to = Math.abs(side) < 0.45 ? 0 : side > 0 ? -1 : 1;
  return { reach: to, looks: to };
};

/* ── what it sets going ────────────────────────────────────────────────────── */

/** ms by when the lamp's chain is up again (`DeskScene`) */
const PULLED = 420;

/** a thing on the desk that's on or off (`DeskScene`), which it switches on as it
 *  goes by, and off again on its way back if it was the one that did */
function wakes(desk: HTMLElement, says: string) {
  const button = desk.querySelector<HTMLElement>(`button[aria-pressed][aria-label*="${says}"]`);
  let been = false;
  let mine = false;
  let check = 0;
  const on = () => button?.getAttribute("aria-pressed") === "true";
  const settle = () => {
    if (mine && on() !== been) button?.click();
  };
  return (by: boolean) => {
    if (by === been) return;
    been = by;
    if (by) mine ||= !on();
    settle();
    // (the chain takes a moment to go down, and it can't be pulled again till it's up)
    window.clearTimeout(check);
    check = window.setTimeout(() => {
      settle();
      if (!been) mine = false;
    }, PULLED);
  };
}

/* ── the move ──────────────────────────────────────────────────────────────── */

export const GHOSTLY: Move = {
  id: "ghost",
  into: 1.5,
  out: 1.5,
  alone: true,
  begin(parts) {
    const { frame, hero, desk, next } = parts;
    const box = desk.querySelector<HTMLElement>("[data-desk]")!;
    // the chair going round, over the chair
    const spins = document.createElement("div");
    spins.dataset.off = "front";
    spins.className = "mv-spin";
    box.append(spins);
    let chairs: ReturnType<typeof chairAlone> = null;
    let gone = false;
    void solidModels().then((models) => {
      if (gone || !models) return;
      chairs = chairAlone(models, SPUN);
      if (!chairs) return;
      const { el } = chairs;
      el.setAttribute("aria-hidden", "true");
      [el.width, el.height] = [SPUN.w * SPUN.dots, SPUN.h * SPUN.dots];
      Object.assign(el.style, { left: `${(SPUN.x / COLS) * 100}%`, top: `${(SPUN.y / ROWS) * 100}%`, width: `${(SPUN.w / COLS) * 100}%`, height: `${(SPUN.h / ROWS) * 100}%` });
      spins.append(el);
    });
    let shade: ReturnType<typeof lampSway> | null = null;

    const view = viewer(parts);
    const it = ghost(frame, desk);
    const own = [...hero.querySelectorAll<SVGElement>(".nm-head, .nm-paws")];
    const pipes = own[0].closest<HTMLElement>(".nm-slot")!;
    const hi = next.querySelector<HTMLElement>("#after-desk .nm-name")!;
    const chair = desk.querySelector<SVGSVGElement>('svg[data-off="front"] svg')!;
    const [lamp, fans] = [wakes(desk, "lamp"), wakes(desk, "PC")];
    const stop = onRelight(it.relight);
    it.over.addEventListener("pointerenter", it.wave);

    void roomSheet().then((sheet) => {
      if (!gone) shade = lampSway(desk, box, sheet);
    });

    let [w, h, px, page] = [0, 0, 0, 0];
    /** the pipes: where it looks out of them, their rim, their foot, and px to a
     *  pixel of theirs */
    let pipe = { x: 0, rim: 0, foot: 0, px: 4 };
    /** the framed desk, how far it goes up from there, and where the ghost ends up */
    let framed = { size: 1, drop: 0 };
    let far = 0;
    /** and how far the sign-off does */
    let rises = 0;
    let end: At = { x: 0, y: 0 };
    let waved = false;
    let lit = false;
    let spun = 0;

    type View = { size: number; drop: number };
    /** where in the frame something in the room is, */
    const place = ({ x, y }: At, { size, drop }: View): At => ({ x: w / 2 + (x - COLS / 2) * px * size, y: h / 2 + drop + (y - ROWS / 2) * px * size });
    /** and where in the room one of the ghost's pixels is, when it's at `spot` */
    const over = (spot: At, its: number, view: View) => {
      const corner = place({ x: 0, y: 0 }, view);
      const [from, scale] = [{ x: spot.x - corner.x, y: spot.y - corner.y }, px * view.size];
      return (x: number, y: number) => [Math.floor((from.x + (x - GHOST.x - GHOST.head / 2 + 0.5) * its) / scale), Math.floor((from.y + (y - GHOST.y + 0.5) * its) / scale)] as const;
    };

    const goIn = (p: number) => {
      const at = view.look(inTo(p));
      framed = at;
      const up = p * page * GHOSTLY.into;
      hero.style.transform = `translate3d(0, ${(-up).toFixed(1)}px, 0)`;
      hero.style.visibility = up > page * 0.7 ? "hidden" : "";
      hero.style.pointerEvents = p > 0.12 ? "none" : "";
      for (const el of own) el.style.visibility = p ? "hidden" : "";

      // the lamp's chain
      shade?.pull(p < PULLS[1] ? Math.round(3 * clamp((p - PULLS[0]) / (PULLS[1] - PULLS[0]), 0, 1)) : Math.round(3 * (1 - clamp((p - PULLS[1]) / (PULLS[2] - PULLS[1]), 0, 1))));
      const now = p >= PULLS[1];
      lamp(now);
      if (now !== lit && p > 0.15 && p < 0.6) shade?.sway();
      lit = now;
      fans(p >= FANS_AT);
      const turned = turnedBy(p);
      const turning = turned > 0 && turned < TURNS.all && !!chairs;
      spins.style.visibility = turning ? "visible" : "hidden";
      chair.style.visibility = turning ? "hidden" : "";
      if (turning && spun !== turned) chairs!.turn((turned * Math.PI) / 180, easeInOut(clamp(Math.min(turned, TURNS.all - turned) / SPUN.fills, 0, 1)));
      spun = turned;
      if (!p) return it.gone();

      const t = clamp((p - LEAVES[0]) / (LEAVES[1] - LEAVES[0]), 0, 1);
      const { x, y, near, by } = roundAt(p);
      // (the chair's nearer than the desk is, and it's nearer still in front of it)
      const k = lerp(1, besides(inTo(p).near, "front"), by) * (1 + near / AWAY);
      const its = lerp(pipe.px, px * at.size * k, t);
      const to = place({ x: COLS / 2 + (x - COLS / 2) * k, y: EYE + (y - EYE) * k }, at);
      // (across, and then down, at much the same speed all the way)
      const goes = lerp(t, easeInOut(t), 0.55);
      const spot = { x: lerp(pipe.x, to.x, Math.sin((Math.PI / 2) * goes)), y: lerp(pipe.rim - 5 * pipe.px, to.y, goes) };
      if (p > BEHIND[0] && p < BEHIND[1]) {
        // (not through the screens: there are gaps between what's on them)
        const where = over(spot, its, at);
        const seen = (x: number, y: number) => {
          const [col, row] = where(x, y);
          return !GLASS.some((g) => col >= g.x - 1 && col <= g.x + g.w && row >= g.y - 1 && row <= g.y + g.h);
        };
        return it.put(spot, its, { seen, behind: { ...place({ x: 0, y: 0 }, at), scale: at.size } });
      }
      // in the pipes, till they're off it
      const [rim, foot] = [pipe.rim - up, pipe.foot - up];
      const inside = (_: number, y: number) => (y - GHOST.y + 1) * its + spot.y <= rim + 0.5 || (y - GHOST.y) * its + spot.y >= foot - 0.5;
      it.put(spot, its, { ...swings(p, turned), seen: foot > spot.y - its * 2 ? inside : undefined, holds: p > PULLS[0] - 0.015 && p < PULLS[1] + 0.004 });
    };

    const goOut = (p: number, left: number) => {
      const { size, drop } = framed;
      // up, till the foot of it's over the sign-off
      const gone = p ? along(p, far, PASSING * size * GHOSTLY.out, page * GHOSTLY.out * 0.6) : 0;
      const at = { size, drop: drop - gone };
      if (p) {
        desk.style.transform = `translate3d(0, ${at.drop.toFixed(2)}px, 0) scale(${size.toFixed(5)})`;
        // (what's nearer than the desk comes back to stand on the one floor)
        view.layers(inTo(1).near, easeInOut(clamp(p / 0.6, 0, 1)));
      }
      next.style.opacity = p ? "1" : "0";
      next.style.visibility = p ? "" : "hidden";
      // (from under the window, so it's further to come than the desk goes)
      const less = p < 1 ? rises - along(p, rises, PASSING * size * GHOSTLY.out * (rises / far), page * GHOSTLY.out * 0.6) : far - gone;
      next.style.transform = `translate3d(0, ${less.toFixed(2)}px, 0)`;
      next.style.pointerEvents = p > 0.7 ? "auto" : "none";
      // (the same till it's well in sight: every change of it's a lot of work)
      next.style.setProperty("--to-go", `${Math.round(clamp(left, 0, 380) + Math.min(less, 300) * 0.6)}px`);
      if (!p) return;

      // on down as fast as it was going, and over to the sign-off, that's come up by then
      const its = lerp(px * size, 4, easeInOut(p));
      const from = place(DOWN, framed);
      const t = clamp(p / LANDS, 0, 1);
      const going = ((DOWN.y - HOLD.y - HOLD.sinks) * DOWN.still * px * size * GHOSTLY.out * LANDS) / (GHOSTLY.into * (1 - SWINGS[1]));
      const spot = { x: lerp(from.x, end.x, easeInOut(clamp((t - 0.25) / 0.75, 0, 1))), y: from.y - gone + along(t, end.y + less - from.y + gone, going, 0) };
      it.put(spot, its, { looks: p > LANDS ? 0 : undefined });
      it.over.style.pointerEvents = p > WAVES ? "auto" : "";
      if (p > WAVES && !waved) it.wave();
      waved = p > WAVES;
    };

    return {
      size() {
        const fit = frame.getBoundingClientRect().width / frame.offsetWidth;
        [w, h, page] = [frame.clientWidth, frame.clientHeight, window.innerHeight / fit];
        px = deskWidth(frame) / COLS;
        const slot = placeIn(frame, pipes);
        const its = slot.h / CAP;
        pipe = { x: slot.x + 15 * its, rim: slot.y, foot: slot.y + slot.h, px: its };
        const says = placeIn(frame, hi);
        end = { x: says.x + says.w + 48, y: says.y + says.h - 19 * 4 };
        // where the floor's to be by then: just over the sign-off
        const { near, down } = inTo(1);
        const size = 1 / (1 - near);
        const each = px * size;
        const drop = (DESK_POSE.restY - down) * size;
        const top = next.offsetTop - (STAGE.h + STAGE.over - WORDS_H);
        far = h / 2 + drop + (ROOM_OF.floor.y - ROWS / 2) * each - (top - CLEAR * each);
        rises = Math.max(far, page - top + 8);
      },
      play({ into, out, left }) {
        goIn(into);
        goOut(out, left);
      },
      moving: view.moving,
      remove() {
        gone = true;
        lamp(false);
        fans(false);
        chair.style.visibility = "";
        chairs?.remove();
        spins.remove();
        shade?.remove();
        stop();
        view.remove();
        it.remove();
        for (const el of own) el.style.visibility = "";
      },
    };
  },
};

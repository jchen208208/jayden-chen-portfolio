import { GHOST } from "@/components/desk/moves/ghostArt";
import { ghostSprite, type At } from "@/components/desk/moves/ghostSprite";
import { easeInOut, lerp } from "@/components/desk/moves/move";
import { deskLength, FOOTER_TUCK, SIGN_OFF, SIGN_OFF_RISE, signOffRise } from "@/lib/deskScroll";
import { clamp } from "@/lib/svg";
import { MID, MOON } from "./camp/land";
import { SITS } from "./camp/things";
import { load, show } from "./cast/shared";
import { onThemeChange } from "./cast/colours";
import { layout, PX, type Layout, type Place } from "./layout";
import { AHEAD, FPS, picture, type Look } from "./picture";
import { PANE, SAT, solid } from "./room/art";

/**
 * The last of the page's scroll. The ghost's been brought to the "Hi!" by the desk's
 * (`moves/ghost`); that one's taken off as this one's put on, in the very same place.
 * It goes down through the bed of the room that's under that to the beanbag, and watches
 * some TV. Then it's up and out of the window, with us after it, over by the moon, and
 * down to the camp. The "Hi!" and the souvenirs are on the same wall as the window, so
 * they go by with that as we get close to it.
 *
 * All of it's drawn from where the scroll is and runs backwards; but it never goes faster
 * than a ghost would, so after a flick it's still on its way when the page has stopped.
 */

/** how long each of it is, in windows' heights of scroll (`JOURNEY`): down to the beanbag
 *  at the least, some TV, out through the window, down to the camp, and a bit to spare */
const LENGTH = { in: 0.32, tv: 0.24, out: 0.95, down: 0.75, rest: 0.12 } as const;
/** the last of the page, as CSS: its stage is as tall as the window, and starts as far up
 *  as puts it in place just as the sign-off stops going up */
export const JOURNEY = {
  marginTop: `calc(${SIGN_OFF_RISE} + ${FOOTER_TUCK} - 100vh)`,
  height: `calc(${100 * (1 + LENGTH.tv + LENGTH.out + LENGTH.down + LENGTH.rest)}vh + max(0px, ${100 * LENGTH.in}vh - ${SIGN_OFF_RISE}))`,
};

/** px before it sets off */
const FIRST = 6;
/** ms each part of it takes at its fastest, and how much quicker it is going back */
const FULL_MS = { in: 1500, on: 3400 } as const;
const BACK = 1.9;
/** ms it takes to get up to that, and to slow down */
const EASES = 110;
/** screen px to one of its pixels by the "Hi!", and in the room and at the camp */
const BIG = { from: 4, to: 6 } as const;
/** how far down the way it's by the bed, and when whoever's in that notices */
const WAKES = [0.36, 0.8] as const;
/** how the beanbag gives under it, px at a time, and as it gets up; ms to each */
const GIVES = { down: [5, 6, 3, 1, 2, 0], up: [2, 0, 1, 0], ms: 70 } as const;
/** how far on it has hold of its stick, which lay this many rows down, and is sat there */
const TAKES = 0.9;
const LAY = 32;
/** ms till what's on the end of that is done */
const TOASTS = 4500;
/** the most pixels there are to draw on */
const MOST = 8.5e6;

/** where it is at `u` on a way through some points, still at either end */
function through(points: readonly (At & { u: number; px: number })[], u: number) {
  const i = clamp(points.findIndex((p) => p.u >= u) - 1, 0, points.length - 2);
  const [a, b] = [points[i], points[i + 1]];
  const [before, after] = [points[i - 1], points[i + 2]];
  const long = b.u - a.u;
  const t = clamp((u - a.u) / long, 0, 1);
  const of = (k: "x" | "y" | "px") => {
    const from = before ? (b[k] - before[k]) / (b.u - before.u) : 0;
    const to = after ? (after[k] - a[k]) / (after.u - a.u) : 0;
    const [t2, t3] = [t * t, t * t * t];
    return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * long * from + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * long * to;
  };
  return { x: of("x"), y: of("y"), px: Math.max(1.8, of("px")) };
}

type Parts = {
  /** the window's size, pinned over the rest of the page's scroll */
  stage: HTMLElement;
  canvas: HTMLCanvasElement;
  /** what's to read at the camp, the sleeper's letters, and the © */
  words: HTMLElement;
  snores: HTMLElement;
  mark: HTMLElement;
};

export function journey({ stage, canvas, words, snores, mark }: Parts) {
  const root = document.documentElement;
  const ctx = canvas.getContext("2d")!;
  const it = ghostSprite(stage);
  const drawn = picture();

  let [w, h, k] = [1, 1, 1];
  let where: Layout = layout(1, 1);
  /** px of scroll from the desk's last, to each thing: it's landed, it's off, we're
   *  out, and it's sat down at the camp */
  let marks = { lands: 1, leaves: 2, out: 3, there: 4 };

  const size = () => {
    [w, h] = [stage.clientWidth, stage.clientHeight];
    k = Math.min(window.devicePixelRatio || 1, Math.sqrt(MOST / (w * h)));
    [canvas.width, canvas.height] = [Math.round(w * k), Math.round(h * k)];
    where = layout(w, h, k);
    const lands = Math.max(signOffRise(h), LENGTH.in * h);
    const leaves = lands + LENGTH.tv * h;
    const out = leaves + LENGTH.out * h;
    marks = { lands, leaves, out, there: out + LENGTH.down * h };
  };
  /** the scroll the desk's ends at */
  const starts = () => {
    const { into, out } = deskLength.get();
    return h * (into + out);
  };

  /** how far it is, px, as the marks are */
  let s = 0;
  let [raf, last, painted] = [0, 0, 0];
  let [seen, dirty] = [false, true];
  /** when it sat down, got up, and got to the camp */
  let [satAt, upAt, thereAt] = [0, -1e9, 0];
  const look: Look = { out: 0, down: 0, tv: null, gives: 0, sat: false, woken: false, stick: { x: 0, y: LAY }, done: false, now: 0 };

  /** the point of something that's at `at`, as its middle's */
  const on = ({ x, y, px }: Place, X: number, Y: number): At => ({ x: x + X * px, y: y + Y * px });
  /** where the other one is, on the stage: it goes on being there, only it can't be seen */
  const home = (): At | null => {
    const other = document.querySelector<HTMLElement>(".desk-frame > .mv-ghost");
    if (!other) return null;
    const [a, b] = [other.getBoundingClientRect(), stage.getBoundingClientRect()];
    const px = a.width / GHOST.w;
    return { x: a.left + (GHOST.x + GHOST.head / 2) * px - b.left, y: a.top + GHOST.y * px - b.top };
  };
  /** the middle of its head's top, from the head's top left and px to a pixel of it */
  const head = (at: At, px: number): At => ({ x: at.x + (GHOST.head / 2) * px, y: at.y });

  /** puts the ghost where it is by now. False if there's none here yet */
  function ghost(now: number) {
    const { room } = where;
    const big = (BIG.to * room.px) / PX;
    const rest = head(on(room, SAT.x, SAT.y), big);
    if (s < marks.lands) {
      const from = home();
      const t = clamp((s - FIRST) / (marks.lands - FIRST), 0, 1);
      if (!t || !from) return false;
      const px = lerp(BIG.from, big, easeInOut(clamp(t / 0.45, 0, 1)));
      // over to the middle of the bed first, a bit past it, and then down
      const at = { x: lerp(from.x, rest.x, easeInOut(clamp(t / 0.55, 0, 1))) + Math.sin(t * Math.PI * 2) * 16 * (1 - t), y: lerp(from.y, rest.y, t) };
      look.woken = t > WAKES[0] && t < WAKES[1];
      it.put(at, px, { seen: (x, y) => !solid((at.x + (x - GHOST.x - GHOST.head / 2 + 0.5) * px - room.x) / room.px, (at.y + (y - GHOST.y + 0.5) * px - room.y) / room.px) });
      return true;
    }
    look.woken = false;
    const u = clamp((s - marks.leaves) / (marks.there - marks.leaves), 0, 1);
    if (!u) {
      it.put({ x: rest.x, y: rest.y + (look.gives * room.px) / 2 }, big, { reach: 1, looks: 1 });
      return true;
    }
    // up and over to the window, out of that and off, past the moon, round, and down to
    // where its stick is, which it comes up with
    const inside = where.nearer(look.out);
    const sky = where.land("sky", look.out, look.down);
    const camp = where.land("camp", 1, look.down);
    const sits = (BIG.to * camp.px) / PX;
    const seat = head(on(camp, SITS.x, SITS.y), sits);
    const grows = inside.px / room.px;
    const pane = on(inside, PANE.x + PANE.w / 2, PANE.y + PANE.h * 0.42);
    const at = through(
      [
        { u: 0, ...rest, px: big },
        { u: 0.11, ...on(inside, PANE.x - 62, PANE.y + PANE.h * 0.62), px: big },
        { u: 0.25, ...pane, px: big * Math.min(1.35, grows) },
        { u: 0.42, ...on(sky, MOON.x + 44, MOON.y - 4), px: 3 },
        { u: 0.58, ...on(sky, MOON.x - 52, MOON.y - 34), px: 2.4 },
        { u: 0.76, ...on(camp, MID - 158, SITS.y - 74), px: sits * 0.72 },
        { u: TAKES, x: seat.x, y: seat.y + LAY * camp.px, px: sits },
        { u: 1, ...seat, px: sits },
      ],
      u,
    );
    const holds = u >= TAKES;
    look.stick = holds ? { x: (at.x - seat.x) / camp.px, y: (at.y - seat.y) / camp.px } : { x: 0, y: LAY };
    if (u === 1) thereAt ||= now;
    else thereAt = 0;
    it.put(at, at.px, holds ? { reach: 1, looks: 1 } : {});
    return true;
  }

  const gave = (how: readonly number[], since: number) => how[Math.floor(since / GIVES.ms)] ?? 0;
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = clamp(now - last, 1, 40);
    last = now;
    const to = clamp(window.scrollY - starts(), 0, marks.there);
    if (s !== to) {
      const most = s < marks.leaves ? marks.leaves / FULL_MS.in : (marks.there - marks.leaves) / FULL_MS.on;
      const gap = to - s;
      s += clamp(gap * (1 - Math.exp(-dt / EASES)), -most * dt * BACK, most * dt);
      if (Math.abs(to - s) < 0.3) s = to;
      // (the page's gone off without it, a good way up)
      if (window.scrollY < starts() - h * 0.4) s = 0;
      dirty = true;
    }
    const sat = s >= marks.lands && s <= marks.leaves;
    if (sat !== look.sat) {
      look.sat = sat;
      if (sat) satAt = now;
      else upAt = now;
    }
    const gives = sat ? gave(GIVES.down, now - satAt) : gave(GIVES.up, now - upAt);
    // the TV's on from when it first sits down, until there's nothing of it to see
    const on = s >= marks.lands;
    if (!on) tvAt = 0;
    else tvAt ||= now;
    const done = !!thereAt && now - thereAt > TOASTS;
    // (what goes on by itself only does so often, and not behind a section that's open)
    const fps = look.out === 1 ? FPS.fire : FPS.room;
    const covered = location.pathname !== "/";
    if (gives !== look.gives || done !== look.done || (!covered && now - painted > 1000 / fps - 4)) dirty = true;
    if (!dirty) return;
    Object.assign(look, {
      out: clamp((s - marks.leaves) / (marks.out - marks.leaves), 0, 1),
      down: clamp((s - marks.out) / (marks.there - marks.out), 0, 1),
      gives,
      done,
      tv: on ? now - tvAt : null,
      now,
    });
    root.toggleAttribute("data-ghost-down-here", ghost(now) || (it.gone(), false));
    paint(now);
  }
  let tvAt = 0;
  function paint(now: number) {
    painted = now;
    dirty = false;
    drawn.draw(ctx, k, where, look);
    passWall();
    const camp = where.land("camp", 1, look.down);
    words.style.transform = `translate(${camp.x}px, ${look.out < 1 ? h + 40 : camp.y}px) scale(${camp.px / PX})`;
    const { room } = where;
    snores.style.transform = `translate(${room.x}px, ${room.y}px) scale(${room.px / PX})`;
    snores.hidden = look.woken || look.out > 0;
    // (it isn't left over the room as that goes by)
    mark.style.opacity = String(Math.max(1 - look.out * 8, look.down * 4, 0));
  }

  /* ── the "Hi!" and the souvenirs, over the room on the same wall ── */
  const wall = document.querySelector<HTMLElement>(".desk-runway > *");
  let [near, settles] = [0, 0];
  function passWall() {
    if (!wall || look.out === near) return;
    near = look.out;
    window.clearTimeout(settles);
    if (!near) {
      wall.style.cssText = "";
      delete wall.dataset.passing;
      return;
    }
    const by = where.grown(near);
    // (where its foot's got to: with that off the top there's nothing left of it)
    const foot = where.about.y + (h / 2 + SIGN_OFF.foot + 24 - signOffRise(h) - where.about.y) * by;
    wall.style.transformOrigin = `${where.about.x}px ${where.about.y + signOffRise(h)}px`;
    wall.style.scale = String(by);
    wall.style.opacity = foot > 0 ? "1" : "0";
    wall.style.pointerEvents = "none";
    // it's drawn afresh, sharp, whenever it stops
    wall.dataset.passing = "";
    settles = window.setTimeout(() => (wall.dataset.passing = "stopped"), 150);
  }
  // got to with the keyboard, it's back in view
  const back = () => {
    if (look.out) window.scrollTo({ top: starts() + signOffRise(h), behavior: "instant" });
  };
  wall?.addEventListener("focusin", back);

  const redraw = () => {
    dirty = true;
  };
  const resize = () => {
    const at = s / (marks.there || 1);
    size();
    s = at * marks.there;
    dirty = true;
  };
  const go = () => {
    if (!seen || raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const inView = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen) return go();
    cancelAnimationFrame(raf);
    raf = 0;
    // it's all out of sight: back to how it starts
    if (window.scrollY > starts()) return;
    s = 0;
    it.gone();
    root.removeAttribute("data-ghost-down-here");
    look.sat = false;
    dirty = true;
  });

  size();
  // (on a page that's opened part of the way down, it's there already)
  s = clamp(window.scrollY - starts(), 0, marks.there);
  inView.observe(stage);
  const grows = new ResizeObserver(resize);
  grows.observe(stage);
  window.addEventListener("resize", resize);
  const unwatch = onThemeChange(() => {
    drawn.relight();
    it.relight();
    dirty = true;
  });
  const leave = show(redraw);
  // the rest's drawn while there's nothing else to do, so there's no wait for it then
  const ahead = [...AHEAD];
  let idle = 0;
  const later = window.requestIdleCallback ?? ((fn: () => void) => window.setTimeout(fn, 60));
  const never = window.cancelIdleCallback ?? window.clearTimeout;
  const next = () => {
    const name = ahead.shift();
    if (!name) return void load().catch(() => {});
    drawn.all.get(name);
    idle = later(next);
  };
  idle = later(next);

  return () => {
    cancelAnimationFrame(raf);
    never(idle);
    inView.disconnect();
    window.clearTimeout(settles);
    wall?.removeEventListener("focusin", back);
    if (wall) {
      wall.style.cssText = "";
      delete wall.dataset.passing;
    }
    grows.disconnect();
    window.removeEventListener("resize", resize);
    unwatch();
    leave();
    root.removeAttribute("data-ghost-down-here");
    it.remove();
  };
}

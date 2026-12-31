import { CHAIR } from "../pixel/deskArt";
import { onRelight, placeIn } from "../sections/passage/stage";
import { AWAY, EYE, FRONT, MIDDLE, put, seen, small, type Eye } from "./camera";
import { models, type Model } from "./cubes";
import { begin, type How } from "./gl";
import type { Parts } from "./move";
import { DESK_POSE, deskWidth } from "./now";
import { chairFrame } from "./picture";
import { COLS, ROWS } from "./room";
import { PANES, solidRoom, spotOf } from "./solid";
import { THINGS, type Thing } from "./things";
import { inTo } from "./view";
import "./solid.css";

/**
 * The solid room (`solid.ts`) in the desk's place on the page, and what there is on
 * the page that goes with it: the screens, seen through the holes it has for them,
 * and whatever else there is to press.
 */

let there: Model[] | null = null;
/** the models, or nothing if there's no drawing them here */
export const solidModels = async () => {
  if (there) return there;
  const tried = begin(document.createElement("canvas"));
  tried?.lose();
  return tried && (there = await models());
};
/** gets them ready: whether it can be done */
export const solidReady = async () => !!(await solidModels());

/** dots to each px of what it's drawn on, at the most, dots across it, and of it
 *  altogether */
const MOST = { each: 2, wide: 2880, dots: 8.4e6 } as const;
/** ms between looks at what's lit and moving */
const LOOK = 66;

export type Stood = {
  /** the frame, what's seen of it, and px to an art pixel at the top of the page */
  w: number;
  h: number;
  sees: { x: number; y: number; w: number; h: number };
  px: number;
  /** px the browser moves the desk by there to start it on a whole one of the screen's */
  snaps: { x: number; y: number };
};

/** where you are `p` of the way in to the framed desk, square on */
export function walkIn({ w, h, px, snaps }: Stood, p: number): Eye {
  const { near, down: gone } = inTo(p);
  const size = 1 / (1 - near);
  return { x: MIDDLE, z: FRONT + AWAY * (1 - near), yaw: 0, at: { x: w / 2 + snaps.x * (1 - p), y: h / 2 + (DESK_POSE.restY - gone + (EYE - ROWS / 2) * px) * size + snaps.y * (1 - p) }, lens: px * AWAY };
}

export function standing({ stage, frame, desk }: Pick<Parts, "stage" | "frame" | "desk">) {
  const box = desk.querySelector<HTMLElement>("[data-desk]")!;
  const art = [...box.querySelectorAll<SVGElement>(":scope > svg")];
  const room = there && solidRoom(there);
  if (room) box.append(room.el);
  const is: Stood = { w: 0, h: 0, sees: { x: 0, y: 0, w: 0, h: 0 }, px: 1, snaps: { x: 0, y: 0 } };
  /** where the desk's box is in the frame, when nothing's moved it */
  let laid = { x: 0, y: 0 };

  /* ── what goes with it ── */
  type Hit = { el: HTMLElement; x: number; y: number; w: number; h: number; of: Thing; z: number; screen: number };
  let hits: Hit[] = [];
  /** what's there to press is on, by what's in its name, and how far out */
  const ON: readonly (readonly [says: string, of: string, z: number])[] = [["lamp", "lamp", 7], ["PC", "pc", 46], ["3D", "printer", 60]];
  const thing = (of: string) => THINGS.find((one) => one.of === of)!;
  const find = () => {
    const buttons = [...box.querySelectorAll<HTMLElement>(":scope > button, :scope > [data-off] > *, :scope > div:not([data-off])")].filter((el) => !(el instanceof SVGElement));
    hits = buttons.map((el) => {
      const { x, y, w, h } = placeIn(box, el);
      const says = el.getAttribute("aria-label") ?? "";
      const [, of, z] = ON.find(([name]) => says.includes(name)) ?? ("speaker" in el.dataset ? ["", "speaker", 24] : ["", "chair", 126]);
      return { el, x, y, w, h, of: thing(of), z, screen: PANES.findIndex(({ id }) => id === el.dataset.screen) };
    });
  };
  const follow = (eye: Eye, how: How) => {
    const { px } = is;
    const far: { el: HTMLElement; far: number }[] = [];
    for (const { el, x, y, w, h, of, z, screen } of hits) {
      if (screen >= 0) {
        // a bit wider than the hole there is for it, so there's no gap round it
        const { thing, x: gx, y: gy, w: gw, h: gh, z: gz } = PANES[screen];
        const [k, over] = [small(thing.flat), 0.12 + 0.3 * how.thick];
        const from = spotOf(thing, gx - over, gy - over, gz, how);
        const [each, up] = [(k * (gw + over * 2)) / w, (k * (gh + over * 2)) / h];
        el.style.transformOrigin = "0 0";
        el.style.transform = put(eye, from, [each, 0, 0], [0, up, 0], { x: laid.x + x, y: laid.y + y });
        far.push({ el, far: Math.min(...[gx, gx + gw].map((side) => seen(eye, spotOf(thing, side, gy, gz, how)).far)) });
        continue;
      }
      const at = seen(eye, spotOf(of, (x + w / 2) / px, (y + h / 2) / px, z, how));
      el.style.transform = `translate(${(at.x - laid.x - x - w / 2).toFixed(2)}px, ${(at.y - laid.y - y - h / 2).toFixed(2)}px) scale(${((small(of.flat) * eye.lens) / at.far / px).toFixed(5)})`;
    }
    // whichever's nearest is on top
    far.sort((a, b) => b.far - a.far).forEach(({ el }, i) => (el.style.zIndex = String(i + 1)));
  };

  /* ── in its place, or not ── */
  let up = false;
  let last: { eye: Eye; how: How } | null = null;
  let looked = 0;
  let ticking = 0;
  /** how far the chair's turned by itself, in degrees, following how it's drawn */
  let swivel = 0;
  const angle = () => CHAIR.angles[chairFrame(desk)] ?? 0;
  /** something in it's changed since it was drawn, and when you last moved */
  let owed = false;
  let moved = 0;
  const draw = () => {
    owed = false;
    if (last) room!.draw(last.eye, is.sees, last.how, (swivel * Math.PI) / 180);
  };
  const tick = (now: number) => {
    ticking = requestAnimationFrame(tick);
    // (not under a section, where it can't be seen)
    if (box.dataset.covered || document.documentElement.dataset.sectionOpen !== undefined) return;
    const to = angle();
    const turns = Math.abs(to - swivel) > 0.05;
    if (turns) swivel += (to - swivel) * 0.35;
    const due = now - looked >= LOOK;
    if (due) looked = now;
    if ((due && room!.look(desk)) || turns) owed = true;
    // (while you're moving it's drawn for that anyway, and once a frame's enough)
    if (owed && now - moved > 12) draw();
  };
  const swap = (is: boolean) => {
    if (is === up) return;
    up = is;
    room!.el.style.display = is ? "block" : "none";
    for (const el of art) el.style.visibility = is ? "hidden" : "";
    for (const el of box.querySelectorAll<HTMLElement>(":scope > div[data-off]")) el.style.transform = "";
    if (!is) for (const { el } of hits) el.style.transform = el.style.transformOrigin = el.style.zIndex = el.style.willChange = "";
    cancelAnimationFrame(ticking);
    if (!is) return;
    swivel = angle();
    room!.look(desk);
    ticking = requestAnimationFrame(tick);
  };
  const stop = onRelight(() => (looked = 0));

  return {
    is,
    size() {
      // (a frame's not always a whole number of px)
      const [w, h] = [getComputedStyle(frame)].flatMap((is) => [parseFloat(is.width), parseFloat(is.height)]);
      const was = desk.style.transform;
      desk.style.transform = "none";
      const [all, here] = [frame, box].map((el) => el.getBoundingClientRect());
      desk.style.transform = was;
      const fit = all.width / w;
      laid = { x: (here.left - all.left) / fit, y: (here.top - all.top) / fit };
      const sees = { w: stage.clientWidth / fit, h: stage.clientHeight / fit };
      const dots = fit * window.devicePixelRatio;
      const snap = (v: number) => Math.round(v * dots) / dots - v;
      Object.assign(is, { w, h, snaps: { x: snap(laid.x), y: snap(laid.y) }, px: deskWidth(frame) / COLS, sees: { x: (w - sees.w) / 2, y: (h - sees.h) / 2, ...sees } });
      if (!room) return;
      // (a phone shows the whole page shrunk, so there's less of its screen to each px)
      const shown = dots * Math.min(1, window.visualViewport?.scale ?? 1);
      const each = Math.min(Math.max(shown, Math.min(dots, 1)), MOST.each, MOST.wide / sees.w, Math.sqrt(MOST.dots / (sees.w * sees.h)));
      const [cw, ch] = [Math.round(sees.w * each), Math.round(sees.h * each)];
      if (room.el.width !== cw || room.el.height !== ch) [room.el.width, room.el.height] = [cw, ch];
      Object.assign(room.el.style, { left: `${is.sees.x - laid.x}px`, top: `${is.sees.y - laid.y}px`, width: `${sees.w}px`, height: `${sees.h}px` });
      find();
      if (up) draw();
    },
    /** the room from there. A number: the desk as it is, that far under the middle */
    see(eye: Eye | number, how: How = { thick: 0, level: 0 }) {
      if (!room) return;
      const flat = typeof eye === "number";
      last = flat ? null : { eye, how };
      swap(!flat);
      desk.style.transform = flat ? `translate3d(0, ${eye}px, 0)` : "none";
      if (flat) return;
      draw();
      moved = performance.now();
      follow(eye, how);
    },
    moving(moves: boolean) {
      for (const { el, screen } of hits) if (screen >= 0) el.style.willChange = moves && up ? "transform" : "";
    },
    remove() {
      stop();
      if (room) swap(false);
      cancelAnimationFrame(ticking);
      room?.remove();
    },
  };
}

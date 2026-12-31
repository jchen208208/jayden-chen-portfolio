import { CHAIR } from "../pixel/deskArt";
import { onRelight, placeIn } from "../sections/passage/stage";
import { across, AWAY, down, EYE, FRONT, MIDDLE, put, seen, small, type Eye } from "./camera";
import { begin, type How } from "./gl";
import type { Parts } from "./move";
import { DESK_POSE, deskWidth } from "./now";
import { chairFrame, GLASS } from "./picture";
import { COLS, ROWS } from "./room";
import { SOLID_SHEET } from "../pixel/solidArt";
import { solidRoom, type Extra } from "./solid";
import { POST } from "./things";
import { inTo } from "./view";
import "./solid.css";

/**
 * The solid room (`solid.ts`) in the desk's place on the page, and what there is on
 * the page that goes with it: the screens, seen through the holes it has for them,
 * and whatever else there is to press.
 */

let sheet: Promise<HTMLImageElement | null> | null = null;
let there: HTMLImageElement | null = null;
/** the sheet it's cut from, or nothing if there's no drawing it here */
export const solidSheet = async () => {
  sheet ??= (async () => {
    const tried = begin(document.createElement("canvas"));
    tried?.gl.getExtension("WEBGL_lose_context")?.loseContext();
    if (!tried) return null;
    const img = new Image();
    img.src = SOLID_SHEET.src;
    await img.decode();
    return (there = img);
  })();
  return sheet;
};
/** gets it ready: whether it can be done */
export const solidReady = async () => !!(await solidSheet());

/** dots to each px of what it's drawn on, at the most, dots across it, and of it
 *  altogether */
const MOST = { each: 2, wide: 2880, dots: 8.4e6 } as const;
/** ms between looks at what's lit and moving */
const LOOK = 66;
/** the screens can be pressed till they're turned this far from you: how narrow */
const PRESSED = 0.62;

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
  type Hit = { el: HTMLElement; x: number; y: number; w: number; h: number; z: number; screen: number };
  let hits: Hit[] = [];
  /** how far out what's there to press is, by what's in its name */
  const OUT: readonly (readonly [string, number])[] = [["lamp", 12.5], ["PC", 46], ["3D", 84]];
  const find = () => {
    const buttons = [...box.querySelectorAll<HTMLElement>(":scope > button, :scope > [data-off] > *, :scope > div:not([data-off])")].filter((el) => !(el instanceof SVGElement));
    hits = buttons.map((el) => {
      const { x, y, w, h } = placeIn(box, el);
      const says = el.getAttribute("aria-label") ?? "";
      const z = OUT.find(([name]) => says.includes(name))?.[1] ?? ("speaker" in el.dataset ? 24 : POST.z);
      return { el, x, y, w, h, z, screen: GLASS.findIndex(({ id }) => id === el.dataset.screen) };
    });
  };
  const follow = (eye: Eye) => {
    const { px } = is;
    const far: { el: HTMLElement; far: number }[] = [];
    for (const { el, x, y, w, h, z, screen } of hits) {
      if (screen >= 0) {
        // a hair wider than the hole there is for it, so there's no gap round it
        const { x: gx, y: gy, w: gw, h: gh } = GLASS[screen];
        const [k, flat, over] = [small(20), 20, 0.12];
        const [dx, dy] = [(gw + over * 2) / gw, (gh + over * 2) / gh];
        const from = [across(gx - over, flat), down(gy - over, flat), flat] as const;
        const [each, up] = [((gw * k) / w) * dx, ((gh * k) / h) * dy];
        el.style.transformOrigin = "0 0";
        el.style.transform = put(eye, from, [each, 0, 0], [0, up, 0], { x: laid.x + x, y: laid.y + y });
        const [a, b] = [seen(eye, from), seen(eye, [across(gx + gw, flat), from[1], flat])];
        far.push({ el, far: Math.min(a.far, b.far) });
        // as wide as it'd be for how tall it is, if it were square on
        el.style.pointerEvents = (b.x - a.x) / (((gw * k * eye.lens) / (a.far + b.far)) * 2) < PRESSED ? "none" : "";
        continue;
      }
      const at = seen(eye, [across((x + w / 2) / px, z), down((y + h / 2) / px, z), z]);
      el.style.transform = `translate(${(at.x - laid.x - x - w / 2).toFixed(2)}px, ${(at.y - laid.y - y - h / 2).toFixed(2)}px) scale(${((small(z) * eye.lens) / at.far / px).toFixed(5)})`;
      el.style.pointerEvents = Math.abs(eye.yaw) > 0.9 ? "none" : "";
    }
    // whichever's nearest is on top
    far.sort((a, b) => b.far - a.far).forEach(({ el }, i) => (el.style.zIndex = String(i + 1)));
  };

  /* ── in its place, or not ── */
  let up = false;
  let last: { eye: Eye; how: How; extra?: Extra } | null = null;
  let looked = 0;
  let ticking = 0;
  /** how far the chair's turned by itself, in degrees, following how it's drawn */
  let swivel = 0;
  const angle = () => CHAIR.angles[chairFrame(desk)] ?? 0;
  const draw = () => {
    if (last) room!.draw(last.eye, is.sees, last.how, (swivel * Math.PI) / 180, last.extra);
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
    if ((due && room!.look(desk)) || turns || last?.extra?.moves?.(now)) draw();
  };
  const swap = (is: boolean) => {
    if (is === up) return;
    up = is;
    room!.el.style.display = is ? "block" : "none";
    for (const el of art) el.style.visibility = is ? "hidden" : "";
    for (const el of box.querySelectorAll<HTMLElement>(":scope > div[data-off]")) el.style.transform = "";
    if (!is) for (const { el } of hits) el.style.transform = el.style.transformOrigin = el.style.pointerEvents = el.style.zIndex = el.style.willChange = "";
    cancelAnimationFrame(ticking);
    if (!is) return;
    swivel = angle();
    room!.look(desk);
    ticking = requestAnimationFrame(tick);
  };
  const stop = onRelight(() => (looked = 0));

  return {
    is,
    kit: () => room?.kit() ?? null,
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
    see(eye: Eye | number, how: How = { thick: 0, level: 0 }, extra?: Extra) {
      if (!room) return;
      const flat = typeof eye === "number";
      last = flat ? null : { eye, how, extra };
      swap(!flat);
      desk.style.transform = flat ? `translate3d(0, ${eye}px, 0)` : "none";
      if (flat) return;
      draw();
      follow(eye);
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

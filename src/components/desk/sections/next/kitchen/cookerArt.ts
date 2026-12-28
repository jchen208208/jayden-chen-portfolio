import { clamp, notches } from "../../passage/stage";
import { Easel } from "../easel";

/**
 * An oven, seen straight on, in the desk's greys: its inside, its door, which
 * comes down on its hinge, and what it's set with. No React in here, so Node can
 * draw it out.
 */

/** `open`: how far down its door is. `lit`: how far its light's come up. `dial`:
 *  how far round it's been turned. `left`: seconds left on the timer, if it's on */
export type OvenLook = { open: number; lit: number; dial: number; left: number | null };

type Box = { x: number; y: number; w: number; h: number };

/** how far in from the door's edges its window is */
const GLASS = { side: 9, top: 19, foot: 9 };
/** how thick the door is, which is what's seen of it once it's down */
const THICK = 7;

/** what's behind the door. `foot`: where a tray stands, down from its top */
export function inside(easel: Easel, { x, y, w, h }: Box, lit: number, foot: number) {
  const light = notches(lit, 4);
  easel.rect(x, y, w, h, "0");
  // the back of it, lightest in its middle
  easel.shape(x + 3, y + 3, w - 6, h - 6, (i, j) => {
    const [u, v] = [(i - x - w / 2) / (w / 2), (j - y - h * 0.42) / (h * 0.62)];
    const near = clamp(1.32 - Math.hypot(u, v), 0, 1);
    if (light <= 0) return "1";
    return Easel.dots(i, j, near * light * 1.15) ? "t" : "s";
  });
  // ribs down each side for its shelves, and what heats it, along the top
  for (let at = y + 14; at < y + h - 6; at += 13) for (const side of [x + 3, x + w - 10]) easel.rect(side, at, 7, 1, light ? "z" : "e").rect(side, at + 1, 7, 1, light ? "s" : "0");
  easel.rect(x + 14, y + 6, w - 28, 2, light > 0.5 ? "x" : light ? "z" : "e").rect(x + 14, y + 8, w - 28, 1, light ? "s" : "0");
  for (let at = x + 20; at < x + w - 16; at += 26) easel.rect(at, y + 3, 2, 3, light ? "z" : "e");
  // the shelf that's in use
  easel.rect(x + 3, y + foot, w - 6, 1, light ? "y" : "b").rect(x + 3, y + foot + 1, w - 6, 1, light ? "z" : "e");
  for (let at = x + 8; at < x + w - 6; at += 8) easel.rect(at, y + foot + 2, 1, 2, light ? "z" : "e");
}

/** its door, `open` of the way down: seen from the front it only gets shorter,
 *  till there's no more of it than its top edge */
export function door(easel: Easel, { x, y, w, h }: Box, open: number) {
  const much = Math.cos((clamp(open, 0, 1) * Math.PI) / 2);
  const tall = Math.round(THICK + (h - THICK) * much);
  const top = y + h - tall;
  const [lit, body, dim] = much > 0.5 ? ["a", "c", "k"] : much > 0.12 ? ["m", "e", "k"] : ["a", "b", "k"];
  const [glassTop, glassFoot] = [Math.round(GLASS.top * much), Math.round(GLASS.foot * much)];
  const glass = { x: x + GLASS.side, y: top + glassTop, w: w - GLASS.side * 2, h: tall - glassTop - glassFoot };
  if (much > 0.12 && glass.h > 4) {
    // round the window, so what's behind it is seen through it
    easel.rect(x, top, w, glassTop, body).rect(x, top + tall - glassFoot, w, glassFoot, body);
    easel.rect(x, top, GLASS.side, tall, body).rect(x + w - GLASS.side, top, GLASS.side, tall, body);
    const { x: gx, y: gy, w: gw, h: gh } = glass;
    easel.rect(gx, gy, gw, 2, "k").rect(gx, gy, 2, gh, "k").rect(gx, gy + gh - 1, gw, 1, "b").rect(gx + gw - 1, gy, 1, gh, "b");
    easel.rect(gx - 1, gy - 1, gw + 2, 1, "e").rect(gx - 1, gy - 1, 1, gh + 2, "e").rect(gx - 1, gy + gh, gw + 2, 1, "m");
    // the light across the glass
    for (const [from, wide] of [[0.62, 12], [0.76, 4]]) {
      const start = gx + gw * from;
      for (let j = gy + 2; j < gy + gh - 1; j++) {
        const at = Math.round(start - (j - gy) * 0.5);
        for (let i = 0; i < wide; i++) if (at + i > gx + 1 && at + i < gx + gw - 1) easel.wash(at + i, j, "n", 0.08);
      }
    }
  } else easel.rect(x, top, w, tall, body);
  easel.rect(x, top, w, 1, lit).rect(x, top, 1, tall, lit).rect(x + w - 1, top, 1, tall, dim).rect(x, top + tall - 1, w, 1, dim);
  // its handle, on two brackets
  const at = top + Math.round(7 * much);
  for (const side of [x + 20, x + w - 25]) easel.rect(side, at - 1, 5, 7, "k").rect(side, at - 1, 4, 6, "b");
  easel.rect(x + 14, at, w - 28, 5, "m").rect(x + 14, at, w - 28, 1, "n").rect(x + 14, at + 1, w - 28, 1, "a").rect(x + 14, at + 4, w - 28, 1, "d");
  easel.rect(x + 14, at + 5, w - 28, 1, "k");
}

/** a dial, turned `much` of the way: what it's been turned past is lit */
export function dial(easel: Easel, cx: number, cy: number, r: number, much: number) {
  const from = -Math.PI * 1.25;
  const round = Math.PI * 1.5;
  const marks = 9;
  for (let n = 0; n <= marks; n++) {
    const a = from + (round * n) / marks;
    const [x, y] = [cx + Math.cos(a) * (r + 4), cy + Math.sin(a) * (r + 4)];
    easel.rect(Math.round(x - 0.5), Math.round(y - 0.5), 2, 2, much > 0 && n / marks <= much + 0.01 ? "x" : "b");
  }
  easel.shape(cx - r - 1, cy - r - 1, r * 2 + 4, r * 2 + 4, (i, j) => {
    const [dx, dy] = [i + 0.5 - cx, j + 0.5 - cy];
    const d = Math.hypot(dx, dy);
    if (Math.hypot(dx - 1, dy - 1) <= r && d > r) return "0";
    if (d > r) return;
    if (d > r - 1.4) return dx + dy < 0 ? "a" : "d";
    if (d > r - 3) return "k";
    return dx + dy < -r * 0.5 ? "b" : "c";
  });
  // where it's turned to
  const a = from + round * much;
  for (let d = r * 0.15; d < r - 1.5; d += 0.5) easel.rect(Math.round(cx + Math.cos(a) * d - 1), Math.round(cy + Math.sin(a) * d - 1), 2, 2, "n");
}

/** which of a number's seven bars are on: top, the two right, foot, the two left
 *  from the foot up, and the middle */
const BARS = ["1111110", "0110000", "1101101", "1111001", "0110011", "1011011", "1011111", "1110000", "1111111", "1111011"];
/** each of them, in a number that's 7 by 13 */
const BAR = [[1, 0, 5, 1], [6, 1, 1, 5], [6, 7, 1, 5], [1, 12, 5, 1], [0, 7, 1, 5], [0, 1, 1, 5], [1, 6, 5, 1]] as const;

/** its timer, 46 by 21: minutes and seconds, or with nothing on it a row of dashes */
export const TIMER = { w: 46, h: 21 };
export function timer(easel: Easel, x: number, y: number, left: number | null) {
  easel.box(x, y, TIMER.w, TIMER.h, "0", "k", "b").rect(x - 1, y - 1, TIMER.w + 2, 1, "k").rect(x - 1, y - 1, 1, TIMER.h + 2, "k");
  const digits = left === null ? [] : [Math.floor(left / 600), Math.floor(left / 60) % 10, Math.floor((left % 60) / 10), left % 10];
  [0, 1, 2, 3].forEach((n) => {
    const at = x + 5 + n * 9 + (n > 1 ? 3 : 0);
    BAR.forEach(([i, j, w, h], bar) => {
      const on = left === null ? bar === 6 : BARS[digits[n]][bar] === "1";
      if (on) easel.rect(at + i, y + 4 + j, w, h, left === null ? "z" : "x");
    });
  });
  if (left !== null) easel.rect(x + 23, y + 8, 1, 2, "x").rect(x + 23, y + 13, 1, 2, "x");
}

/** one that stands on the worktop, by its top left: its door at the left, and
 *  what it's set with down its right */
export const COUNTERTOP = { w: 236, h: 160 };
/** its door, and where in what's behind that a tray stands */
export const DOORWAY = { x: 7, y: 9, w: 170, h: 136, foot: 116 };
export function countertop(easel: Easel, x: number, y: number, look: OvenLook, make: (easel: Easel, x: number, foot: number, w: number) => void) {
  const { w, h } = COUNTERTOP;
  // its feet, and itself
  for (const at of [x + 12, x + w - 32]) easel.rect(at, y + h - 5, 20, 5, "k").rect(at, y + h - 5, 20, 1, "0").rect(at + 1, y + h - 4, 1, 3, "b");
  easel.box(x, y, w, h - 5, "e", "a", "b").rect(x + 1, y + 1, w - 2, 1, "b").rect(x + 1, y + h - 7, w - 2, 1, "k");
  // vents along its top
  for (let at = x + 14; at < x + 172; at += 8) easel.rect(at, y + 4, 5, 1, "0").rect(at, y + 5, 5, 1, "c");
  const { foot, ...way } = DOORWAY;
  const doorway = { ...way, x: x + way.x, y: y + way.y };
  inside(easel, doorway, look.lit, foot);
  // (there's no telling what's in it till its light's on)
  if (look.lit > 0) make(easel, doorway.x + GLASS.side + 2, doorway.y + foot, doorway.w - GLASS.side * 2 - 4);
  easel.rect(doorway.x, doorway.y, doorway.w, 1, "k").rect(doorway.x, doorway.y, 1, doorway.h, "k").rect(doorway.x + doorway.w - 1, doorway.y, 1, doorway.h, "b");
  door(easel, doorway, look.open);
  // what it's set with
  const [left, wide] = [x + 183, 47];
  easel.box(left - 1, y + 9, wide + 1, 136, "c", "b", "k");
  dial(easel, left + wide / 2 - 0.5, y + 38, 15, look.dial);
  timer(easel, left - 1 + (wide + 1 - TIMER.w) / 2, y + 72, look.left);
  dial(easel, left + wide / 2 - 0.5, y + 121, 10, notches(look.lit, 4) * 0.5);
}

/** one that's built in under the worktop, by its top left: what it's set with
 *  along its top, and its door under that */
export const BUILT_IN = { w: 220, h: 100 };
export const UNDER_DOOR = { x: 6, y: 25, w: 208, h: 73, foot: 60 };
/** and how much of its width a tray takes */
export const UNDER_TRAY = { x: 24, w: 172 };
export function builtIn(easel: Easel, x: number, y: number, look: OvenLook, make: (easel: Easel, x: number, foot: number, w: number) => void) {
  const { w, h } = BUILT_IN;
  easel.box(x, y, w, h, "e", "a", "k").rect(x + 1, y + 1, w - 2, 1, "b");
  dial(easel, x + 30, y + 13, 7, look.dial);
  timer(easel, x + (w - TIMER.w) / 2, y + 2, look.left);
  dial(easel, x + w - 30, y + 13, 7, notches(look.lit, 4) * 0.5);
  const { foot, ...way } = UNDER_DOOR;
  const doorway = { ...way, x: x + way.x, y: y + way.y };
  inside(easel, doorway, look.lit, foot);
  if (look.lit > 0) make(easel, x + UNDER_TRAY.x, doorway.y + foot, UNDER_TRAY.w);
  easel.rect(doorway.x, doorway.y, doorway.w, 1, "k").rect(doorway.x, doorway.y, 1, doorway.h, "k").rect(doorway.x + doorway.w - 1, doorway.y, 1, doorway.h, "b");
  door(easel, doorway, look.open);
}

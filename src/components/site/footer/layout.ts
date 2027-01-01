/** where the room and the camp are in a window `w` by `h`, and how the one's left for the
 *  other through its window. Numbers only */
import { BUFFER, buffer, signOffRise, SIGN_OFF } from "@/lib/deskScroll";
import { clamp } from "@/lib/svg";
import { easeInOut, lerp } from "@/components/desk/moves/move";
import { MID, MOON, SHEET as LAND } from "./camp/land";
import { HALF, TOP } from "./camp/things";
import { PANE, SHEET as ROOM } from "./room/art";

/** screen px to a pixel of the drawings, which is the desk's */
export const PX = 3;
/** px under the room, for the ©'s row */
const UNDER = 63;
/** and how tall the two are together */
export const ROOM_H = ROOM.h * PX + UNDER;
/** the same in a window too short for the sign-off to be in view over that: less if the
 *  room's narrow enough to be between the © and the theme bar, `corner` px from each side */
const SHORT = { under: 44, between: 20, corner: 170 } as const;

/** somewhere a sheet is: where its top left is on the screen, and px to a pixel of it */
export type Place = { x: number; y: number; px: number };

/** what's in the room's window before it's opened: the point of the sky in the middle, and
 *  columns and rows the mountains are over from where they'll be, for the peak to be in it
 *  next to the moon */
const SEEN = { x: MOON.x + 29, y: MOON.y + 7, peak: { x: -66, y: 34 } } as const;
/** columns of it that its two halves take up, once they're open */
const SASHES = 34;
/** rows each part of the land's further down while we're looking up, from outside the
 *  window: the nearer, the more */
const LOWER = { sky: 26, mountains: 34, lake: 54, camp: 158, woods: 240 } as const;
export type Part = keyof typeof LOWER;

/** the room: by itself at the foot of the window, or under the sign-off, which it's close
 *  under however tall the window is, and smaller than it's drawn in a short one. `k`:
 *  the screen's own pixels to a px */
function roomAt(w: number, h: number, k: number, alone: boolean): Place {
  const wide = w / (ROOM.w + 16);
  const at = (px: number, y: number): Place => ({ x: Math.round((w - ROOM.w * px) / 2), y: Math.round(y), px });
  if (alone) return at(Math.min(PX, wide), h - UNDER - ROOM.h * Math.min(PX, wide));
  const foot = h / 2 + SIGN_OFF.foot - signOffRise(h);
  const left = h - foot;
  const under = (w - ROOM.w * Math.min(PX, wide)) / 2 > SHORT.corner ? SHORT.between : SHORT.under;
  let px = Math.min(PX, wide, (left - buffer(h) - under) / ROOM.h);
  // (whole pixels of the screen's to each of its own, if that's near enough the same)
  const whole = Math.round(px * k) / k;
  if (px < PX && whole > px * 0.9 && whole < px * 1.04) px = whole;
  px = Math.max(1, px);
  // (a bit more room than that, if there is any)
  return at(px, Math.min(foot + BUFFER, h - clamp(left - BUFFER - ROOM.h * px, under, UNDER) - ROOM.h * px));
}

export function layout(w: number, h: number, k = 1, alone = false) {
  const room = roomAt(w, h, k, alone);
  const pane = { x: room.x + (PANE.x + PANE.w / 2) * room.px, y: room.y + (PANE.y + PANE.h / 2) * room.px };
  /** how much closer it is once there's nothing of the room but what's in its window */
  const close = Math.max(w / ((PANE.w - SASHES) * room.px), (h / (PANE.h * room.px)) * 1.06);
  // it all grows about the one point, which puts the window in the middle by then
  const about = { x: pane.x + (pane.x - w / 2) / (close - 1), y: pane.y + (pane.y - h / 2) / (close - 1) };

  // the land: as big as it has to be to fill a very wide window, and small enough for
  // all there is to read at the camp to be in a narrow one
  let px = w < HALF * 2 * PX ? w / (HALF * 2) : Math.max(PX, Math.ceil(w / LAND.w));
  // (and whole pixels of the screen's, if there's a size like that just under it)
  const even = Math.floor(px * k) / k;
  if (even > px * 0.94) px = even;
  const final = { x: Math.round(w / 2 - MID * px), y: Math.round(h - LAND.h * px) };
  /** the top row there is to see, by the fire */
  const top = -final.y / px;
  // in a short window the mountains and the moon are a bit lower, to be in it at all
  const sinks = { mountains: clamp(top + 9 - 177, 0, 32), sky: clamp(top + 9 - 177, 0, 32) * 0.45 };
  /** rows all of it's further down than it'll be, looking up from outside the window */
  const up = Math.max(0, (h * 0.47 - SEEN.y * px - final.y) / px - LOWER.sky);

  return {
    room,
    /** the point on the screen that it all grows about */
    about,
    /** how much bigger than it is the room, and all that's on the same wall, is by then */
    grown: (t: number) => close ** easeInOut(t),
    /** the room, `t` of the way to its window and through it */
    nearer(t: number): Place {
      const by = close ** easeInOut(t);
      return { x: about.x + (room.x - about.x) * by, y: about.y + (room.y - about.y) * by, px: room.px * by };
    },
    /** a part of the land, `t` of the way out of the window, and `down` of the way from
     *  there to the camp */
    land(part: Part, t: number, down: number): Place {
      const sunk = part === "mountains" || part === "sky" ? sinks[part] : 0;
      const row = part === "camp" ? TOP : 0;
      const outside = { x: final.x, y: final.y + (sunk + row + (up + LOWER[part]) * (1 - easeInOut(down))) * px };
      if (t >= 1) return { ...outside, px };
      // (through the glass it's wherever puts the moon in there, and as small as the room
      // is, so the window frames it the same in a short screen as in a tall one)
      const near = Math.min(px, room.px);
      const peak = part === "mountains" ? SEEN.peak : { x: 0, y: 0 };
      const glass = { x: pane.x + (peak.x - SEEN.x) * near, y: pane.y + (row + LOWER[part] - LOWER.sky + peak.y - SEEN.y) * near };
      const over = easeInOut(t);
      return { x: lerp(glass.x, outside.x, over), y: lerp(glass.y, outside.y, over), px: lerp(near, px, over) };
    },
  };
}
export type Layout = ReturnType<typeof layout>;

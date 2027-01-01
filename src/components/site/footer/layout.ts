/** where the room and the camp are in a window `w` by `h`, and how the one's left for the
 *  other through its window. Numbers only */
import { clamp } from "@/lib/svg";
import { easeInOut, lerp } from "@/components/desk/moves/move";
import { MID, MOON, SHEET as LAND } from "./camp/land";
import { TOP } from "./camp/things";
import { PANE, SHEET as ROOM } from "./room/art";

/** screen px to a pixel of the drawings, which is the desk's */
export const PX = 3;
/** px under the room, for the ©'s row */
export const UNDER = 63;
/** and how tall the two are together */
export const ROOM_H = ROOM.h * PX + UNDER;

/** somewhere a sheet is: where its top left is on the screen, and px to a pixel of it */
export type Place = { x: number; y: number; px: number };

/** how far either side of the camp's middle there's something to read */
const CAMP_HALF = 252;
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

const roomAt = (w: number, h: number): Place => {
  const px = PX * Math.min(1, w / ((ROOM.w + 16) * PX));
  return { x: Math.round((w - ROOM.w * px) / 2), y: h - UNDER - ROOM.h * px, px };
};

export function layout(w: number, h: number) {
  const room = roomAt(w, h);
  const pane = { x: room.x + (PANE.x + PANE.w / 2) * room.px, y: room.y + (PANE.y + PANE.h / 2) * room.px };
  /** how much closer it is once there's nothing of the room but what's in its window */
  const close = Math.max(w / ((PANE.w - SASHES) * room.px), (h / (PANE.h * room.px)) * 1.06);
  // it all grows about the one point, which puts the window in the middle by then
  const about = { x: pane.x + (pane.x - w / 2) / (close - 1), y: pane.y + (pane.y - h / 2) / (close - 1) };

  // the land: as big as it has to be to fill a very wide window, and small enough for
  // all there is to read at the camp to be in a narrow one
  const px = w < CAMP_HALF * 2 * PX ? w / (CAMP_HALF * 2) : Math.max(PX, Math.ceil(w / LAND.w));
  const final = { x: Math.round(w / 2 - MID * px), y: Math.round(h - LAND.h * px) };
  /** the top row there is to see, by the fire */
  const top = -final.y / px;
  // in a short window the mountains and the moon are a bit lower, to be in it at all
  const sinks = { mountains: clamp(top + 9 - 177, 0, 32), sky: clamp(top + 9 - 177, 0, 32) * 0.45 };
  /** rows all of it's further down than it'll be, looking up from outside the window */
  const up = Math.max(0, (h * 0.47 - SEEN.y * px - final.y) / px - LOWER.sky);

  return {
    room,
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
      // (through the glass it's wherever puts the moon in there)
      const peak = part === "mountains" ? SEEN.peak : { x: 0, y: 0 };
      const glass = { x: pane.x + (peak.x - SEEN.x) * px, y: pane.y + (row + LOWER[part] - LOWER.sky + peak.y - SEEN.y) * px };
      const over = easeInOut(t);
      return { x: lerp(glass.x, outside.x, over), y: lerp(glass.y, outside.y, over), px };
    },
  };
}
export type Layout = ReturnType<typeof layout>;

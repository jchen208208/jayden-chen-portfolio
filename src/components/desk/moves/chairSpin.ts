import { DESK_GREYS } from "../pixel/palette";
import { packed, parse } from "../sections/passage/stage";
import { canvas, COLS, ROWS } from "./room";
import { solidRoom } from "./solid";
import { solidSheet } from "./standing";

/**
 * The chair turned all the way round, a picture to every few degrees, in the desk's own
 * pixels (`ghost.ts`): the solid one (`solid.ts`) drawn at a pixel to each, and its
 * colours brought back to the desk's.
 */

/** how many there are, and the part of the room each is of */
const MANY = 36;
export const SPUN = { x: 156, y: 96, w: 88, h: 76, many: MANY } as const;

export async function chairSpin(): Promise<HTMLCanvasElement | null> {
  const sheet = await solidSheet();
  const room = sheet && solidRoom(sheet);
  if (!room) return null;
  [room.el.width, room.el.height] = [COLS, ROWS];
  const greys = Object.values(DESK_GREYS).map((hex) => parse(hex));
  const strip = canvas(SPUN.w * MANY, SPUN.h);
  const one = canvas(SPUN.w, SPUN.h);
  for (let i = 0; i < MANY; i++) {
    room.chair((i / MANY) * Math.PI * 2);
    one.ctx.clearRect(0, 0, SPUN.w, SPUN.h);
    one.ctx.drawImage(room.el, -SPUN.x, -SPUN.y);
    const image = one.ctx.getImageData(0, 0, SPUN.w, SPUN.h);
    const px = new Uint32Array(image.data.buffer);
    for (let j = 0; j < px.length; j++) {
      const [r, g, b, a] = image.data.subarray(j * 4, j * 4 + 4);
      if (a < 128) px[j] = 0;
      else px[j] = packed(greys.reduce((best, c) => (Math.hypot(c[0] - r, c[1] - g, c[2] - b) < Math.hypot(best[0] - r, best[1] - g, best[2] - b) ? c : best)));
    }
    strip.ctx.putImageData(image, i * SPUN.w, 0);
  }
  room.remove();
  return strip.el;
}

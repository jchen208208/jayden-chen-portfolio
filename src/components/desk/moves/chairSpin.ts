import { canvas, COLS, ROWS } from "./room";
import { solidRoom } from "./solid";
import { solidSheet } from "./standing";

/**
 * The chair turned all the way round, a picture to every few degrees, in the desk's own
 * pixels (`ghost.ts`): the solid one (`solid.ts`), at a pixel to each.
 */

/** how many there are, and the part of the room each is of */
const MANY = 36;
export const SPUN = { x: 156, y: 96, w: 88, h: 76, many: MANY } as const;

/** a pixel by itself in the middle of one colour goes that colour: a speck of what's
 *  behind, that got through */
function unspeck({ data, width, height }: ImageData) {
  const all = new Uint32Array(data.buffer);
  for (let y = 1; y < height - 1; y++)
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const round = all[i - 1];
      if (all[i] !== round && [i + 1, i - width - 1, i - width, i - width + 1, i + width - 1, i + width, i + width + 1].every((n) => all[n] === round)) all[i] = round;
    }
}

export async function chairSpin(): Promise<HTMLCanvasElement | null> {
  const sheet = await solidSheet();
  const room = sheet && solidRoom(sheet);
  if (!room) return null;
  [room.el.width, room.el.height] = [COLS, ROWS];
  const strip = canvas(SPUN.w * MANY, SPUN.h);
  for (let i = 0; i < MANY; i++) {
    room.chair((i / MANY) * Math.PI * 2);
    strip.ctx.drawImage(room.el, SPUN.x, SPUN.y, SPUN.w, SPUN.h, i * SPUN.w, 0, SPUN.w, SPUN.h);
  }
  room.remove();
  const whole = strip.ctx.getImageData(0, 0, strip.el.width, SPUN.h);
  unspeck(whole);
  strip.ctx.putImageData(whole, 0, 0);
  return strip.el;
}

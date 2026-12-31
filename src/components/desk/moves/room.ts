import { DESK_GRID } from "@/lib/desk";
import { CHAIR } from "../pixel/deskArt";
import { CHAIRS, ROOM, ROOM_SHEET, type Cut } from "../pixel/roomArt";
import type { Layers } from "./move";

/**
 * The room taken apart (`pixel/roomArt.ts`): any of it drawn by itself, and the
 * layers it's in by how far off things are.
 */

export type Thing = keyof typeof ROOM;

/** what's in each layer, from the back. At rest, one over the other, they're the
 *  desk as it always was */
export const IN: Record<"back" | "desk" | "near" | "front", readonly Thing[]> = {
  back: ["toolwall", "bookshelf"],
  desk: ["floor", "desk", "cactus", "speaker", "lamp", "screen1", "screen2", "screen3", "screen4", "pc", "bin"],
  near: ["printer", "soldering"],
  front: ["plant"],
};

/** where each is, and on the sheet (`stamp`) */
export { ROOM as ROOM_OF };

export const { cols: COLS, rows: ROWS } = DESK_GRID;

export function canvas(w: number, h: number) {
  const el = document.createElement("canvas");
  [el.width, el.height] = [w, h];
  const ctx = el.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = false;
  return { el, ctx };
}

let sheet: Promise<HTMLImageElement> | null = null;
/** the sheet all of it's cut from, once it's ready to draw */
export const roomSheet = () =>
  (sheet ??= (async () => {
    const img = new Image();
    img.src = ROOM_SHEET.src;
    await img.decode();
    return img;
  })());

/** a thing, where it goes in the room, less (`ox`, `oy`) */
export const stamp = (ctx: CanvasRenderingContext2D, from: CanvasImageSource, { x, y, w, h, sx, sy }: Cut, ox = 0, oy = 0) => ctx.drawImage(from, sx, sy, w, h, x - ox, y - oy, w, h);

/** the layers, as pictures the size of the whole scene */
export async function layersOf(): Promise<Layers> {
  const from = await roomSheet();
  const layer = (things: readonly Thing[]) => {
    const { el, ctx } = canvas(COLS, ROWS);
    for (const name of things) stamp(ctx, from, ROOM[name]);
    return el.toDataURL();
  };
  const { x, y, w, h } = CHAIRS[0];
  const chairs = canvas(w * CHAIRS.length, h);
  CHAIRS.forEach((c, i) => stamp(chairs.ctx, from, c, x - i * w, y));
  return {
    back: layer(IN.back),
    desk: layer(IN.desk),
    near: layer(IN.near),
    front: layer(IN.front),
    chair: { sheet: chairs.el.toDataURL(), x, y, w, h, angles: CHAIR.angles },
  };
}

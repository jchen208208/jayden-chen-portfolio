/**
 * The two of the site's characters that are at the end of the page, each a sheet of
 * drawings (`scripts/cast/pack.py`) painted in the theme's light: Crumb, asleep in the
 * bed, and Jayden's own Eren, on the TV.
 */

import type { StaticImageData } from "next/image";
import { SHEET_LETTERS, SHEET_STEP, type Colours } from "./colours";
import FRAMES from "./frames.json";
import crumb from "./sheets/crumb.png";
import eren from "./sheets/eren.png";

const SHEETS = { crumb, eren } satisfies Record<string, StaticImageData>;

export type Name = keyof typeof SHEETS;
const NAMES = Object.keys(SHEETS) as Name[];

/** `left` and `right` are walks in profile */
type AnimName = "idle" | "move" | "left" | "right";
type Anim = readonly (readonly [frame: number, ms: number])[];
/** sheet x, y, w, h, then where its corner goes from the point between the feet */
type Frame = readonly [number, number, number, number, number, number];

export type Sprite = {
  name: Name;
  frames: readonly Frame[];
  anims: Partial<Record<AnimName, Anim>>;
  /** the sheet's letters, a number a pixel, 0 where it's empty */
  letters: Uint8Array;
  width: number;
  /** the sheet in the theme's colours */
  sheet: HTMLCanvasElement;
};
export type Cast = Record<Name, Sprite>;

async function load(name: Name): Promise<Sprite> {
  const img = new Image();
  img.src = SHEETS[name].src;
  await img.decode();
  const sheet = document.createElement("canvas");
  sheet.width = img.naturalWidth;
  sheet.height = img.naturalHeight;
  const ctx = sheet.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);
  const { data } = ctx.getImageData(0, 0, sheet.width, sheet.height);
  const letters = new Uint8Array(sheet.width * sheet.height);
  for (let i = 0; i < letters.length; i++) letters[i] = data[i * 4 + 3] > 127 ? Math.round(data[i * 4] / SHEET_STEP) + 1 : 0;
  const { frames, anims } = FRAMES[name] as unknown as Pick<Sprite, "frames" | "anims">;
  return { name, frames, anims, letters, width: sheet.width, sheet };
}

export async function loadCast(): Promise<Cast> {
  const all = await Promise.all(NAMES.map(load));
  return Object.fromEntries(all.map((s) => [s.name, s])) as Cast;
}

export function paintCast(cast: Cast, colours: Colours) {
  const shades = [...SHEET_LETTERS].map((l) => colours[l]);
  for (const { sheet, letters } of Object.values(cast)) {
    const ctx = sheet.getContext("2d")!;
    const image = ctx.createImageData(sheet.width, sheet.height);
    for (let i = 0; i < letters.length; i++) {
      if (!letters[i]) continue;
      const [r, g, b] = shades[letters[i] - 1];
      image.data.set([r, g, b, 255], i * 4);
    }
    ctx.putImageData(image, 0, 0);
  }
}

/** draws one standing at (x, y), the point between its feet, `px` to a pixel of it */
export function drawSprite(ctx: CanvasRenderingContext2D, s: Sprite, frame: number, x: number, y: number, px = 1) {
  const [sx, sy, w, h, dx, dy] = s.frames[frame];
  ctx.drawImage(s.sheet, sx, sy, w, h, x + dx * px, y + dy * px, w * px, h * px);
}

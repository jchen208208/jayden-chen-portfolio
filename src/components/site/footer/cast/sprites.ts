/**
 * The footer's cast: ten sprites, each a sheet of drawings
 * (`scripts/cast/pack.py`) painted in the theme's light. Five are the site's
 * own; five are Jayden's, with new arms in their moves (`moves.py`).
 */

import type { StaticImageData } from "next/image";
import { readColours, SHEET_LETTERS, SHEET_STEP, type Colours } from "./colours";
import FRAMES from "./frames.json";
import cinder from "./sheets/cinder.png";
import crumb from "./sheets/crumb.png";
import edward from "./sheets/edward.png";
import eren from "./sheets/eren.png";
import fathom from "./sheets/fathom.png";
import kaneki from "./sheets/kaneki.png";
import mob from "./sheets/mob.png";
import naruto from "./sheets/naruto.png";
import tock from "./sheets/tock.png";
import wick from "./sheets/wick.png";

const SHEETS = { wick, tock, crumb, fathom, cinder, naruto, edward, mob, kaneki, eren } satisfies Record<string, StaticImageData>;

export type Name = keyof typeof SHEETS;
export const NAMES = Object.keys(SHEETS) as Name[];

/** `left` and `right` are walks in profile; `walk` is a waddle, facing out */
export type AnimName = "idle" | "move" | "left" | "right" | "walk" | "fall" | "land";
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
  /** how wide and tall it stands, in art pixels */
  w: number;
  h: number;
};
export type Cast = Record<Name, Sprite>;

/** how one stands, and how far its move reaches from the point between its
 *  feet, in art pixels — known before its sheet's loaded */
export function sizeOf(name: Name) {
  const { frames, anims } = FRAMES[name] as unknown as Pick<Sprite, "frames" | "anims">;
  const used = [...anims.idle!, ...anims.move!].map(([i]) => frames[i]);
  const [, , w, h, dx] = frames[anims.idle![0][0]];
  return {
    w,
    h,
    /** its left edge to the point between its feet */
    foot: -dx,
    left: Math.max(...used.map((f) => -f[4])),
    right: Math.max(...used.map((f) => f[4] + f[2])),
    up: Math.max(...used.map((f) => -f[5])),
    down: Math.max(0, ...used.map((f) => f[5] + f[3])),
  };
}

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
  const [, , w, h] = frames[anims.idle![0][0]];
  return { name, frames, anims, letters, width: sheet.width, sheet, w, h };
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

/** the light's letters with the light off: `SHEET_LETTERS`, in the desk's greys */
const UNLIT = { n: "a", v: "m", w: "m", x: "b", y: "d", z: "c", q: "e", r: "k", o: "k" };
const greys = new WeakMap<Sprite, Sprite>();

/** one of them with the light off: the same drawings, in greys */
export function unlit(s: Sprite): Sprite {
  let grey = greys.get(s);
  if (!grey) {
    const sheet = document.createElement("canvas");
    sheet.width = s.sheet.width;
    sheet.height = s.sheet.height;
    grey = { ...s, sheet };
    const colours = readColours();
    paintCast({ [s.name]: grey } as Cast, Object.fromEntries(Object.entries(UNLIT).map(([l, g]) => [l, colours[g]])));
    greys.set(s, grey);
  }
  return grey;
}

/** how long a whole run through takes (ms) */
export const lasts = (s: Sprite, anim: AnimName) => (s.anims[anim] ?? []).reduce((t, [, ms]) => t + ms, 0);

/** the drawing showing `t` ms in, going round again unless told not to */
export function frameAt(s: Sprite, anim: AnimName, t: number, loop = true): number {
  const a = s.anims[anim] ?? s.anims.idle!;
  const total = a.reduce((sum, [, ms]) => sum + ms, 0);
  let left = loop ? t % total : Math.min(t, total - 1);
  for (const [frame, ms] of a) {
    if (left < ms) return frame;
    left -= ms;
  }
  return a[a.length - 1][0];
}

/** draws one standing at (x, y), the point on the floor between its feet,
 *  turned by `angle` about its middle and squeezed to `scale` if asked */
export function drawSprite(ctx: CanvasRenderingContext2D, s: Sprite, frame: number, x: number, y: number, angle = 0, scale = 1) {
  const [sx, sy, w, h, dx, dy] = s.frames[frame];
  if (!angle && scale === 1) {
    ctx.drawImage(s.sheet, sx, sy, w, h, Math.round(x) + dx, Math.round(y) + dy, w, h);
    return;
  }
  const up = s.h / 2;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y - up * scale));
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.drawImage(s.sheet, sx, sy, w, h, dx, dy + up, w, h);
  ctx.restore();
}

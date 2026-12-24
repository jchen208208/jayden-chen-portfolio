/**
 * The footer's cast: eleven sprites, each a sheet of drawings
 * (`scripts/cast/pack.py`) painted in the theme's light. Six are the site's
 * own; five are Jayden's, used in the drawings they came with.
 */

import type { StaticImageData } from "next/image";
import { css, readColours, SHEET_LETTERS, SHEET_STEP, type Colours } from "./colours";
import FRAMES from "./frames.json";
import cinder from "./sheets/cinder.png";
import crumb from "./sheets/crumb.png";
import drizzle from "./sheets/drizzle.png";
import edward from "./sheets/edward.png";
import eren from "./sheets/eren.png";
import fathom from "./sheets/fathom.png";
import kaneki from "./sheets/kaneki.png";
import mob from "./sheets/mob.png";
import naruto from "./sheets/naruto.png";
import tock from "./sheets/tock.png";
import wick from "./sheets/wick.png";

const SHEETS = { wick, drizzle, tock, crumb, fathom, cinder, naruto, edward, mob, kaneki, eren } satisfies Record<string, StaticImageData>;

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

/** whether (px, py) is on one of its pixels, drawn as `drawSprite` would */
export function hits(s: Sprite, frame: number, x: number, y: number, px: number, py: number, angle = 0) {
  const [sx, sy, w, h, dx, dy] = s.frames[frame];
  const up = s.h / 2;
  const [ax, ay] = [px - x, py - (y - up)];
  const [c, n] = [Math.cos(-angle), Math.sin(-angle)];
  const u = Math.floor(ax * c - ay * n - dx);
  const v = Math.floor(ax * n + ay * c - up - dy);
  return u >= 0 && v >= 0 && u < w && v < h && s.letters[(sy + v) * s.width + sx + u] > 0;
}

/** a letter grid painted onto its own canvas, for a prop */
export function paintGrid(rows: readonly string[], colours: Colours): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = Math.max(...rows.map((r) => r.length));
  c.height = rows.length;
  const ctx = c.getContext("2d")!;
  rows.forEach((row, y) =>
    [...row].forEach((l, x) => {
      if (!(l in colours)) return;
      ctx.fillStyle = css(colours[l]);
      ctx.fillRect(x, y, 1, 1);
    }),
  );
  return c;
}

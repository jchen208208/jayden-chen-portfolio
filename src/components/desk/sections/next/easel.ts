import { addPixels, packed, readInks, onRelight, type Inks, type Rgb, type Raster } from "../passage/stage";

/**
 * What the pixel art in About's last section, and the next project's things
 * (`nextProject/`), are painted on: a canvas that's painted afresh whenever it's
 * asked to be, in the desk's greys and the light's shades (`Inks`' letters) on the
 * desk's own pixel.
 */

/** px to an art pixel */
export const PX = 3;

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export class Easel {
  readonly w: number;
  readonly h: number;
  private readonly pixels: Uint32Array;
  private readonly inks: Record<string, number>;

  constructor(
    { w, h, pixels }: Raster,
    private readonly colours: Inks,
  ) {
    [this.w, this.h, this.pixels] = [w, h, pixels];
    this.inks = Object.fromEntries(Object.entries(colours).map(([ink, rgb]) => [ink, packed(rgb)]));
  }

  clear() {
    this.pixels.fill(0);
    return this;
  }

  /** what's painted so far, to be put back with `paste` */
  copy() {
    return this.pixels.slice();
  }

  paste(before: Uint32Array) {
    this.pixels.set(before);
    return this;
  }

  set(x: number, y: number, ink: string) {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.pixels[y * this.w + x] = this.inks[ink];
    return this;
  }

  /** in a colour of its own (`packed`) */
  put(x: number, y: number, colour: number) {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.pixels[y * this.w + x] = colour;
    return this;
  }

  /** `much` of the ink over what's there */
  wash(x: number, y: number, ink: string, much: number) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || much <= 0) return this;
    const at = y * this.w + x;
    const under = this.pixels[at];
    const [r, g, b]: Rgb = this.colours[ink];
    // (nothing there yet: just that much of it)
    if (!(under >>> 24)) {
      this.pixels[at] = ((Math.round(much * 255) << 24) | (b << 16) | (g << 8) | r) >>> 0;
      return this;
    }
    const mix = (from: number, to: number) => Math.round(from + (to - from) * much);
    this.pixels[at] = ((255 << 24) | (mix((under >> 16) & 255, b) << 16) | (mix((under >> 8) & 255, g) << 8) | mix(under & 255, r)) >>> 0;
    return this;
  }

  rect(x: number, y: number, w: number, h: number, ink: string) {
    const [l, r] = [Math.max(0, Math.round(x)), Math.min(this.w, Math.round(x + w))];
    const colour = this.inks[ink];
    for (let j = Math.max(0, Math.round(y)); j < Math.min(this.h, Math.round(y + h)); j++) this.pixels.fill(colour, j * this.w + l, Math.max(j * this.w + l, j * this.w + r));
    return this;
  }

  /** nothing there any more */
  erase(x: number, y: number, w: number, h: number) {
    const [l, r] = [Math.max(0, Math.round(x)), Math.min(this.w, Math.round(x + w))];
    for (let j = Math.max(0, Math.round(y)); j < Math.min(this.h, Math.round(y + h)); j++) this.pixels.fill(0, j * this.w + l, Math.max(j * this.w + l, j * this.w + r));
    return this;
  }

  /** a box with the light on its top and left, and shade on its others */
  box(x: number, y: number, w: number, h: number, fill: string, lit = "b", dim = "c") {
    [x, y, w, h] = [x, y, w, h].map(Math.round);
    if (w < 1 || h < 1) return this;
    this.rect(x, y, w, h, fill);
    this.rect(x, y + h - 1, w, 1, dim).rect(x + w - 1, y, 1, h, dim);
    return this.rect(x, y, w, 1, lit).rect(x, y, 1, h, lit);
  }

  /** every pixel of a box for which there's an ink */
  shape(x: number, y: number, w: number, h: number, ink: (i: number, j: number) => string | undefined | false) {
    [x, y] = [Math.floor(x), Math.floor(y)];
    for (let j = Math.max(0, y); j < Math.min(this.h, y + h); j++)
      for (let i = Math.max(0, x); i < Math.min(this.w, x + w); i++) {
        const l = ink(i, j);
        if (l) this.pixels[j * this.w + i] = this.inks[l];
      }
    return this;
  }

  /** a letter grid's picture, by its top left. `as`: other inks for its letters */
  art(rows: readonly string[], x: number, y: number, as: Record<string, string> = {}) {
    [x, y] = [Math.round(x), Math.round(y)];
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) if (row[i] !== ".") this.set(x + i, y + j, as[row[i]] ?? row[i]);
    });
    return this;
  }

  /** whether a pixel's on in a tint that's `much` of it, 0 to 1 */
  static dots(x: number, y: number, much: number) {
    return much * 16 > BAYER[(y & 3) * 4 + (x & 3)] + 0.5;
  }
}

/** an easel on a stage, and what's painted on it: painted again when the theme's
 *  light changes, or the stage does. `paint`'s told how far through it is */
export function easelOn(stage: HTMLElement, z: number, paint: (easel: Easel, p: number, come: number) => void, made?: (easel: Easel) => void) {
  const layer = addPixels(stage, z);
  layer.canvas.classList.add("next-layer");
  let raster: Raster | null = null;
  let easel: Easel | null = null;
  let last: [number, number] = [0, 0];
  const make = () => {
    if (!raster) return;
    easel = new Easel(raster, readInks());
    easel.clear();
    made?.(easel);
  };
  const play = (p: number, come: number) => {
    last = [p, come];
    if (!easel) return;
    easel.clear();
    paint(easel, p, come);
    layer.show();
  };
  const stop = onRelight(() => {
    make();
    play(...last);
  });
  return {
    canvas: layer.canvas,
    size(w: number, h: number) {
      raster = layer.fit({ w, h, px: PX, runway: 0, reel: { top: 0, bottom: 0 } });
      make();
    },
    play,
    remove() {
      stop();
      layer.canvas.remove();
    },
  };
}

/**
 * A photo as a portrait `PHOTO.side` pixels square in a few shades: what the
 * camera shows, and all of it that's ever sent.
 */

import { PHOTO } from "@/lib/souvenirs/types";

const { side, inks } = PHOTO;
/** how finely the photo's read before it's averaged down */
const FINE = 4;
/** the order pixels between two shades tip over in, so a slope isn't a step */
const TIP = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** how much of a shade that's worth: a little, or it's all speckle */
const SPECKLE = 0.32;
/** how much more a pixel stands out from the ones round it than it did: eyes
 *  and a mouth are only a pixel or two, and get lost without */
const CRISP = 0.9;

let scratch: HTMLCanvasElement | null = null;

/** what the camera sees now, mirrored, its middle square; null before it's
 *  seen anything */
export function portrait(video: HTMLVideoElement): string | null {
  const [vw, vh] = [video.videoWidth, video.videoHeight];
  if (!vw || !vh) return null;
  scratch ??= document.createElement("canvas");
  const n = side * FINE;
  scratch.width = scratch.height = n;
  const ctx = scratch.getContext("2d", { willReadFrequently: true })!;
  const cut = Math.min(vw, vh);
  ctx.translate(n, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, (vw - cut) / 2, (vh - cut) / 2, cut, cut, 0, 0, n, n);
  return shades(ctx.getImageData(0, 0, n, n).data, n);
}

export function shades(rgba: Uint8ClampedArray, n: number): string {
  const step = n / side;
  const light = new Float32Array(side * side);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4;
      light[Math.floor(y / step) * side + Math.floor(x / step)] += (0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2]) / (step * step);
    }
  const crisp = light.map((v, i) => {
    const [x, y] = [i % side, Math.floor(i / side)];
    let [sum, many] = [0, 0];
    for (let q = Math.max(0, y - 2); q <= Math.min(side - 1, y + 2); q++)
      for (let p = Math.max(0, x - 2); p <= Math.min(side - 1, x + 2); p++) [sum, many] = [sum + light[q * side + p], many + 1];
    return v + CRISP * (v - sum / many);
  });
  // stretched to the whole range, so a dim room still gives a face
  const sorted = [...crisp].sort((a, b) => a - b);
  const low = sorted[Math.floor(sorted.length * 0.03)];
  const range = Math.max(24, sorted[Math.floor(sorted.length * 0.97)] - low);
  let out = "";
  crisp.forEach((v, i) => {
    const t = Math.max(0, Math.min(1, (v - low) / range));
    const tip = (TIP[(Math.floor(i / side) % 4) * 4 + (i % 4)] + 0.5) / 16 - 0.5;
    out += Math.max(0, Math.min(inks, Math.round(t * inks + tip * SPECKLE)));
  });
  return out;
}

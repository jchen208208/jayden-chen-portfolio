import { BLACK, mix, onRelight, readInks, type Inks } from "../passage/stage";
import { Easel, PX } from "../next/easel";

/** A canvas to paint in art pixels on, in the theme's light. */

/** the desk's colours, and the light's as they are on something that's not lit yet:
 *  a shade under each (`UNLIT`) */
function inks(): Inks {
  const light = readInks();
  const { x, v, y } = light;
  return { ...light, w: mix(v, x, 0.5), u: mix(y, x, 0.4), j: mix(BLACK, y, 0.75), q: mix(BLACK, y, 0.5) };
}
export const UNLIT: Record<string, string> = { n: "v", v: "w", w: "x", x: "u", y: "j", z: "q" };

/** `paint`'s called to paint it afresh whenever `again` is, or the light changes */
export function paper(canvas: HTMLCanvasElement, w: number, h: number, paint: (easel: Easel) => void) {
  canvas.width = w;
  canvas.height = h;
  canvas.style.width = `${w * PX}px`;
  canvas.style.height = `${h * PX}px`;
  const ctx = canvas.getContext("2d");
  const image = new ImageData(w, h);
  const raster = { w, h, pixels: new Uint32Array(image.data.buffer) };
  let easel = new Easel(raster, inks());
  const again = () => {
    easel.clear();
    paint(easel);
    ctx?.putImageData(image, 0, 0);
  };
  const stop = onRelight(() => {
    easel = new Easel(raster, inks());
    again();
  });
  return { again, stop };
}

import { Easel } from "../../next/easel";
import { readInks, type Raster } from "../../passage/stage";

/** what's drawn round the stickers is drawn with an easel: one to a raster */
const easels = new WeakMap<Raster, Easel>();
export function easelFor(raster: Raster) {
  let easel = easels.get(raster);
  if (!easel) easels.set(raster, (easel = new Easel(raster, readInks())));
  return easel;
}

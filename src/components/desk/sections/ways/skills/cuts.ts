import { clamp } from "../../passage/stage";

/**
 * Pictures of each sticker, for while it's on the move, and of the shape it's cut
 * to. They're worked out from what's printed on it the way the page's own die-cut
 * is (`StickerCut` in `skills.tsx`), so one can take the other's place unseen.
 */

export type Cut = {
  /** upright, each with its middle the sticker's: its white paper, that with what's
   *  printed on it, and its shadow close under it and from far above */
  shape: HTMLCanvasElement;
  front: HTMLCanvasElement;
  near: HTMLCanvasElement;
  far: HTMLCanvasElement;
  /** px, as wide and tall as they're to be drawn */
  w: number;
  h: number;
  /** how far it reaches from the middle, px */
  left: number;
  right: number;
  top: number;
  bottom: number;
  /** points along its edge, x and y in turn, px from the middle */
  edge: readonly number[];
};

/** as `StickerCut` has them in the overlay */
const [CLOSE, SOFT, SLOPE, LESS] = [16, 3.5, 22, 0.6];
const MARGIN = CLOSE + 12;

const canvasOf = (w: number, h: number) => Object.assign(document.createElement("canvas"), { width: w, height: h });

/** what's printed on a sticker, as something a canvas can draw */
async function printOf(el: Element, w: number, h: number) {
  if (el instanceof HTMLImageElement) {
    await el.decode();
    return el;
  }
  const copy = el.cloneNode(true) as SVGElement;
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", String(w));
  copy.setAttribute("height", String(h));
  const image = new Image();
  image.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  await image.decode();
  return image;
}

/** the most (or least) within `r` of each, along rows a `step` apart */
function reached(a: Float32Array, w: number, h: number, r: number, across: boolean, best: (x: number, y: number) => number) {
  const out = new Float32Array(a.length);
  const [long, wide, step, next] = across ? [w, h, 1, w] : [h, w, w, 1];
  for (let j = 0; j < wide; j++)
    for (let i = 0; i < long; i++) {
      let v = a[j * next + i * step];
      for (let k = Math.max(0, i - r); k <= Math.min(long - 1, i + r); k++) v = best(v, a[j * next + k * step]);
      out[j * next + i * step] = v;
    }
  return out;
}

function softened(a: Float32Array, w: number, h: number, across: boolean) {
  const r = Math.ceil(SOFT * 3);
  const weights = Array.from({ length: r * 2 + 1 }, (_, k) => Math.exp(-((k - r) ** 2) / (2 * SOFT ** 2)));
  const all = weights.reduce((sum, v) => sum + v);
  const out = new Float32Array(a.length);
  const [long, wide, step, next] = across ? [w, h, 1, w] : [h, w, w, 1];
  for (let j = 0; j < wide; j++)
    for (let i = 0; i < long; i++) {
      let v = 0;
      for (let k = Math.max(-r, -i); k <= Math.min(r, long - 1 - i); k++) v += a[j * next + (i + k) * step] * weights[k + r];
      out[j * next + i * step] = v / all;
    }
  return out;
}

/** a shape's shadow, blurred this much */
function shadowOf(shape: HTMLCanvasElement, w: number, h: number, soft: number) {
  const canvas = canvasOf(w, h);
  const ctx = canvas.getContext("2d")!;
  // (the shape itself is drawn out of sight, and only its shadow falls here)
  ctx.shadowColor = "#000";
  ctx.shadowBlur = soft * 2;
  ctx.shadowOffsetX = w * 2;
  ctx.drawImage(shape, -w * 2, 0, w, h);
  return canvas;
}

export async function cutOf(sticker: HTMLElement): Promise<Cut> {
  const art = sticker.querySelector<HTMLElement>(".sticker-art")!;
  const pad = parseFloat(getComputedStyle(art).paddingLeft);
  const [iw, ih] = [art.offsetWidth - pad * 2, art.offsetHeight - pad * 2];
  const print = await printOf(art.firstElementChild!, iw, ih);
  // a canvas's pixels to a px (they're a bit bigger on what they come on)
  const fine = Math.min(2, Math.max(1, window.devicePixelRatio)) * 1.2;
  const [w, h] = [Math.ceil(iw + MARGIN * 2), Math.ceil(ih + MARGIN * 2)];
  const plain = canvasOf(w, h);
  const ctx = plain.getContext("2d", { willReadFrequently: true })!;
  // (as big as it'll go in the space it has, in its middle)
  const long = print.naturalWidth / print.naturalHeight || 1;
  const [pw, ph] = long > iw / ih ? [iw, iw / long] : [ih * long, ih];
  ctx.drawImage(print, (w - pw) / 2, (h - ph) / 2, pw, ph);
  const image = ctx.getImageData(0, 0, w, h);
  let a = new Float32Array(w * h).map((_, i) => image.data[i * 4 + 3] / 255);
  for (const best of [Math.max, Math.min]) for (const across of [true, false]) a = reached(a, w, h, CLOSE, across, best);
  for (const across of [true, false]) a = softened(a, w, h, across);
  // made bigger while it's still soft, so its edge is smooth when it's cut
  a.forEach((v, i) => image.data.set([255, 255, 255, Math.min(255, v * 1020)], i * 4));
  ctx.putImageData(image, 0, 0);
  const shape = canvasOf(Math.round(w * fine), Math.round(h * fine));
  const paper = shape.getContext("2d", { willReadFrequently: true })!;
  paper.imageSmoothingQuality = "high";
  paper.drawImage(plain, 0, 0, shape.width, shape.height);
  const cut = paper.getImageData(0, 0, shape.width, shape.height);
  const edge: number[] = [];
  const reach = { left: 0, right: 0, top: 0, bottom: 0 };
  const inside = (i: number) => cut.data[i * 4 + 3] > 127;
  for (let i = 0; i < cut.width * cut.height; i++) {
    const v = clamp((cut.data[i * 4 + 3] / 1020) * SLOPE - LESS, 0, 1) * 255;
    cut.data.set([255, 255, 255, v], i * 4);
  }
  for (let y = 1; y < cut.height - 1; y++)
    for (let x = 1; x < cut.width - 1; x++) {
      const i = y * cut.width + x;
      if (!inside(i) || (inside(i - 1) && inside(i + 1) && inside(i - cut.width) && inside(i + cut.width))) continue;
      const [px, py] = [(x + 0.5) / fine - w / 2, (y + 0.5) / fine - h / 2];
      if ((x + y) % 3 === 0) edge.push(px, py);
      reach.left = Math.max(reach.left, -px);
      reach.right = Math.max(reach.right, px);
      reach.top = Math.max(reach.top, -py);
      reach.bottom = Math.max(reach.bottom, py);
    }
  paper.putImageData(cut, 0, 0);
  const front = canvasOf(shape.width, shape.height);
  const face = front.getContext("2d")!;
  face.imageSmoothingQuality = "high";
  face.drawImage(shape, 0, 0);
  face.scale(front.width / w, front.height / h);
  face.drawImage(print, (w - pw) / 2, (h - ph) / 2, pw, ph);
  return { shape, front, near: shadowOf(shape, w, h, 3), far: shadowOf(shape, w, h, 7), w, h, ...reach, edge };
}

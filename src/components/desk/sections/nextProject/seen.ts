import { PX } from "../next/easel";
import type { Spot } from "./things/thing";

/**
 * What the window shows of a project's page: where its words, its
 * window and its pictures are, and a small picture of it all, made from those. (A page
 * can't be asked for its own picture.)
 */

type Place = { x: number; y: number; w: number; h: number };
type Word = Place & { text: string; font: string; colour: string; of: Element };
export type Seen = { words: Word[]; pictures: (Place & { el: HTMLImageElement | HTMLCanvasElement })[]; windows: (Place & { screen: boolean })[]; empty: Place[]; letters: SVGPathElement[] };

const NOT = ".sr-only, script, style";

const placeOf = ({ left, top, width, height }: DOMRect): Place => ({ x: left, y: top, w: width, h: height });
const isSeen = ({ x, y, w, h }: Place) => w > 0 && h > 0 && x < innerWidth && y < innerHeight && x + w > 0 && y + h > 0;

export function seen(): Seen {
  const all: Seen = { words: [], pictures: [], windows: [], empty: [], letters: [] };
  const page = document.querySelector("article")?.closest(".fixed");
  if (!page) return all;
  const range = document.createRange();
  const texts = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const node = texts.currentNode as Text;
    const of = node.parentElement;
    if (!of || !node.data.trim() || of.closest(NOT) || !isSeen(placeOf(of.getBoundingClientRect()))) continue;
    const { font, color, textTransform } = getComputedStyle(of);
    for (const { 0: word, index } of node.data.matchAll(/\S+/g)) {
      range.setStart(node, index);
      range.setEnd(node, index + word.length);
      const at = placeOf(range.getBoundingClientRect());
      if (isSeen(at)) all.words.push({ ...at, text: textTransform === "uppercase" ? word.toUpperCase() : word, font, colour: color, of });
    }
  }
  for (const el of page.querySelectorAll<HTMLElement>(".proj-window, .proj-screen")) {
    const at = placeOf(el.getBoundingClientRect());
    if (isSeen(at)) all.windows.push({ ...at, screen: el.classList.contains("proj-screen") });
  }
  // (where there's still a picture to come, and an arrow in what's next)
  for (const el of page.querySelectorAll(".shot-placeholder")) {
    const at = placeOf(el.getBoundingClientRect());
    if (isSeen(at)) all.empty.push(at);
  }
  for (const el of page.querySelectorAll(".next-words svg")) if (isSeen(placeOf(el.getBoundingClientRect()))) all.letters.push(...el.querySelectorAll("path"));
  for (const el of page.querySelectorAll<HTMLImageElement | HTMLCanvasElement>("img, canvas")) {
    const at = placeOf(el.getBoundingClientRect());
    if (isSeen(at) && !el.closest(NOT) && (el instanceof HTMLCanvasElement || el.complete)) all.pictures.push({ ...at, el });
  }
  return all;
}

/** its lines of text, each from its first word to its last */
export function linesOf({ words }: Seen): (Place & { big: boolean })[] {
  const lines: (Place & { big: boolean; of: Element })[] = [];
  for (const { x, y, w, h, of } of words) {
    const last = lines.at(-1);
    if (last && last.of === of && Math.abs(last.y - y) < h / 2) last.w = x + w - last.x;
    else lines.push({ x, y, w, h, of, big: h > 30 });
  }
  return lines;
}

/** the page in art pixels, one after another, as a canvas has them */
export function pictureOf({ words, pictures, windows, empty, letters }: Seen, on: Spot): Uint32Array {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [on.w, on.h];
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return new Uint32Array(on.w * on.h);
  const light = getComputedStyle(document.documentElement);
  ctx.fillStyle = light.getPropertyValue("--color-paper").trim() || "#000";
  ctx.fillRect(0, 0, on.w, on.h);
  const inArt = new DOMMatrix([1 / PX, 0, 0, 1 / PX, -on.px(0) / PX, -on.py(0) / PX]);
  ctx.setTransform(inArt);
  ctx.imageSmoothingQuality = "high";
  for (const { x, y, w, h, screen } of windows) {
    ctx.fillStyle = screen ? "#0a0a0c" : light.getPropertyValue("--glow").trim();
    ctx.fillRect(x, y, w, h);
  }
  for (const { x, y, w, h } of empty) {
    const [cx, cy, dark] = [x + w * 0.3, y + h * 0.25, light.getPropertyValue("--screen-bg").trim()];
    const shade = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(w * 0.7, h * 0.75));
    shade.addColorStop(0, dark);
    shade.addColorStop(1, `color-mix(in srgb, ${dark} 30%, #000)`);
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, w, h);
  }
  for (const { x, y, w, h, el } of pictures) {
    const [iw, ih] = el instanceof HTMLCanvasElement ? [el.width, el.height] : [el.naturalWidth, el.naturalHeight];
    if (!iw || !ih) continue;
    // (it fills its place, and what's past that's cut off)
    const size = Math.max(w / iw, h / ih);
    ctx.drawImage(el, (iw - w / size) / 2, (ih - h / size) / 2, w / size, h / size, x, y, w, h);
  }
  for (const path of letters) {
    const at = path.getScreenCTM();
    if (!at) continue;
    ctx.setTransform(inArt.multiply(at));
    ctx.fillStyle = getComputedStyle(path).fill;
    ctx.fill(new Path2D(path.getAttribute("d") ?? ""));
  }
  ctx.setTransform(inArt);
  ctx.textBaseline = "middle";
  for (const { x, y, w, h, text, font, colour } of words) {
    [ctx.font, ctx.fillStyle] = [font, colour];
    ctx.fillText(text, x, y + h / 2, w + 1);
  }
  return new Uint32Array(ctx.getImageData(0, 0, on.w, on.h).data.buffer);
}

/** that in blocks of `size`, each the colour that what's in it comes to */
export function blocks(from: Uint32Array, w: number, h: number, size: number): Uint32Array {
  const made = new Uint32Array(w * h);
  for (let y = 0; y < h; y += size)
    for (let x = 0; x < w; x += size) {
      const [right, low] = [Math.min(w, x + size), Math.min(h, y + size)];
      let [r, g, b] = [0, 0, 0];
      for (let j = y; j < low; j++)
        for (let i = x; i < right; i++) {
          const one = from[j * w + i];
          r += one & 255;
          g += (one >> 8) & 255;
          b += (one >> 16) & 255;
        }
      const many = (right - x) * (low - y);
      const colour = ((255 << 24) | (Math.round(b / many) << 16) | (Math.round(g / many) << 8) | Math.round(r / many)) >>> 0;
      for (let j = y; j < low; j++) made.fill(colour, j * w + x, j * w + right);
    }
  return made;
}

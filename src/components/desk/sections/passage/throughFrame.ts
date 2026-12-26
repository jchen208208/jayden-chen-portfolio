import { getImageProps } from "next/image";
import { ROLL } from "@/lib/site";
import { IN_FRONT, addLayer, css, easeInOut, mix, share, type Box, type Inks, type Way } from "./stage";

/**
 * In through one frame of the film and out the other side. The film winds to
 * the "champions!" photo, of two players with their trophies; the camera goes
 * in at one of those, the picture developing into colour as it comes; and from
 * there outwards it breaks up into bigger and bigger pixels, which drop away
 * and leave the awards.
 *
 * The film itself is what's zoomed at first. The photo's drawn over its frame
 * as it grows, on a canvas, since the film's own is only as sharp as it is
 * small. Once it fills the window the awards are behind it.
 */

const SHOT = ROLL.findIndex((shot) => shot.slug === "champions");
/** what the camera goes in at, as shares of the photo: the trophy on the right */
const AIM = { x: 0.645, y: 0.56 };

/** the stretch of the way (0 to 1) each part takes */
const WIND = [0, 0.24] as const;
const ZOOM = [0.14, 0.54] as const;
const DEVELOP = [0.24, 0.48] as const;
const BREAK = [0.44, 1] as const;

/** a picture's pixels double this many times, from an art pixel up to a block */
const LEVELS = 4;
/** the break-up, as it goes out from the middle: how long it takes to get to
 *  the corners (1), how long a pixel stays one size, how uneven it is, and how
 *  long a block's in the air */
const SIZE_LASTS = 0.075;
const UNEVEN = 0.16;
const FALLS = 0.6;
const WHOLE = 1 + UNEVEN + SIZE_LASTS * (LEVELS + 1) + FALLS;
/** how much of the negative's worked out at a time, in bytes */
const BATCH = 2 ** 17;
/** how small the awards are when they're first seen */
const FAR = 0.92;

type Block = { x: number; y: number; from: number; fill: string; lit: string; dim: string };

export const throughFrame: Way = {
  screens: 1.6,
  film: "held",
  begin({ layers, film, controls, again }) {
    const canvas = addLayer(layers, IN_FRONT);
    const ctx = canvas.getContext("2d");
    let box: Box | null = null;

    // ── the photo, and its negative as it is on the film ──
    // (where there's no hover the film's frames develop by themselves, so it's
    // in colour already)
    const developed = window.matchMedia("(hover: none)").matches;
    const photo = new Image();
    const shot = ROLL[SHOT]?.image;
    const negative = document.createElement("canvas");
    /** the light the negative's in */
    let light: Inks | null = null;
    function* expose(inks: Inks) {
      negative.width = photo.naturalWidth;
      negative.height = photo.naturalHeight;
      const c = negative.getContext("2d", { willReadFrequently: true });
      if (!c) return;
      c.drawImage(photo, 0, 0);
      const image = c.getImageData(0, 0, negative.width, negative.height);
      // `.film-neg` in globals.css: inverted, a little flat, under the amber
      const amber = mix(inks.t, inks.x, 0.88);
      for (let i = 0; i < image.data.length; i += 4) {
        if (i % BATCH === 0) yield;
        const grey = 0.2126 * image.data[i] + 0.7152 * image.data[i + 1] + 0.0722 * image.data[i + 2];
        const flat = (255 - grey - 127.5) * 0.9 + 127.5;
        for (let k = 0; k < 3; k++) image.data[i + k] = (flat * amber[k]) / 255;
      }
      c.putImageData(image, 0, 0);
      light = inks;
    }

    // ── the photo as it'll be once it fills the window: broken up ──
    /** how much bigger than on the film it is then, and an edge of a block */
    let full = 1;
    let edge = 48;
    /** the blocks' grid, whose middle one is in the window's middle */
    let grid = { x: 0, y: 0, cols: 0, rows: 0 };
    let sizes: HTMLCanvasElement[] = [];
    let blocks: Block[] = [];
    function* build({ w, h, px, photo: at }: Box) {
      edge = px * 2 ** LEVELS;
      const [cols, rows] = [w, h].map((side) => Math.ceil((side / edge - 1) / 2) * 2 + 1);
      grid = { x: (w - cols * edge) / 2, y: (h - rows * edge) / 2, cols, rows };
      const [halfW, halfH] = [(cols * edge) / 2, (rows * edge) / 2];
      full = Math.max(halfW / (AIM.x * at.w), halfW / ((1 - AIM.x) * at.w), halfH / (AIM.y * at.h), halfH / ((1 - AIM.y) * at.h));
      sizes = [];
      blocks = [];
      if (!photo.naturalWidth) return;
      for (let level = 0; level <= LEVELS; level++) {
        const size = document.createElement("canvas");
        const across = 2 ** (LEVELS - level);
        size.width = cols * across;
        size.height = rows * across;
        const c = size.getContext("2d", { willReadFrequently: true });
        if (!c) return;
        c.imageSmoothingQuality = "high";
        if (level) c.drawImage(sizes[level - 1], 0, 0, size.width, size.height);
        else {
          const k = across / edge;
          c.drawImage(photo, (halfW - AIM.x * at.w * full) * k, (halfH - AIM.y * at.h * full) * k, at.w * full * k, at.h * full * k);
        }
        sizes.push(size);
        yield;
      }

      const colours = sizes[LEVELS].getContext("2d")?.getImageData(0, 0, cols, rows).data;
      if (!colours) return;
      const corner = Math.hypot(cols - 1, rows - 1) / 2 || 1;
      blocks = Array.from({ length: cols * rows }, (_, i) => {
        const [x, y] = [i % cols, Math.floor(i / cols)];
        const fill = [colours[i * 4], colours[i * 4 + 1], colours[i * 4 + 2]] as const;
        const uneven = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
        return {
          x,
          y,
          from: Math.hypot(x - (cols - 1) / 2, y - (rows - 1) / 2) / corner + uneven * UNEVEN,
          fill: css(fill),
          lit: css(mix(fill, [255, 255, 255], 0.28)),
          dim: css(mix(fill, [0, 0, 0], 0.45)),
        };
      });
      // the last to go comes first, so what's fallen furthest is in front
      blocks.sort((a, b) => b.from - a.from);
    }

    const play = (p: number) => {
      controls.hold(p > 0);
      const toCome = controls.windTo(SHOT, easeInOut(share(p, ...WIND)));
      const on = p > 0 && p < 1;
      canvas.style.visibility = on ? "visible" : "hidden";
      if (!box || !ctx || !on) {
        film.style.transform = film.style.willChange = "";
        return { film: p <= 0, awards: p >= 1 };
      }
      const { w, h, px, photo: at } = box;

      // ── the camera: straight at the trophy, which comes to the middle as it grows ──
      const zoom = share(p, ...ZOOM);
      const grown = full ** easeInOut(zoom) * (1 + 0.12 * share(p, ZOOM[1], 1));
      const aimed = { x: at.x + toCome + AIM.x * at.w, y: at.y + AIM.y * at.h };
      const there = full > 1 ? Math.min(1, (1 - 1 / grown) / (1 - 1 / full)) : 1;
      const middle = { x: aimed.x + (w / 2 - aimed.x) * there, y: aimed.y + (h / 2 - aimed.y) * there };
      const covered = zoom >= 1;
      const top = film.offsetTop;
      film.style.willChange = zoom > 0 && !covered ? "transform" : "";
      film.style.transform =
        zoom > 0 && !covered
          ? `translate3d(${(middle.x - aimed.x * grown).toFixed(2)}px, ${(middle.y - (aimed.y - top) * grown - top).toFixed(2)}px, 0) scale(${grown.toFixed(4)})`
          : "";

      ctx.clearRect(0, 0, w, h);
      const broken = share(p, ...BREAK) * WHOLE;
      if (light && zoom > 0) {
        const rect = [middle.x - AIM.x * at.w * grown, middle.y - AIM.y * at.h * grown, at.w * grown, at.h * grown] as const;
        const colour = developed ? 1 : easeInOut(share(p, ...DEVELOP));
        // it takes over from the film's own as that starts to blur
        const over = Math.min(1, (grown - 1) / 0.6);
        ctx.imageSmoothingEnabled = true;
        // ("high" takes the graphics card a quarter of a second to get going)
        ctx.imageSmoothingQuality = "medium";
        ctx.globalAlpha = over;
        ctx.drawImage(photo, ...rect);
        ctx.globalAlpha = over * (1 - colour);
        if (colour < 1) ctx.drawImage(negative, ...rect);
        ctx.globalAlpha = 1;
      }

      // ── breaking up ──
      if (broken > 0 && blocks.length) {
        ctx.imageSmoothingEnabled = false;
        // the grid's as big as it'd be on the photo now
        const k = grown / full;
        const X = (x: number) => Math.round(middle.x + (grid.x + x * edge - w / 2) * k);
        const Y = (y: number) => Math.round(middle.y + (grid.y + y * edge - h / 2) * k);
        const falling: [Block, number][] = [];
        for (const block of blocks) {
          const been = broken - block.from;
          if (been <= 0) continue;
          const [x0, y0] = [X(block.x), Y(block.y)];
          const [bw, bh] = [X(block.x + 1) - x0, Y(block.y + 1) - y0];
          const level = Math.floor(been / SIZE_LASTS);
          if (level < LEVELS) {
            const across = 2 ** (LEVELS - level);
            ctx.drawImage(sizes[level], block.x * across, block.y * across, across, across, x0, y0, bw, bh);
          } else {
            const fell = (been - SIZE_LASTS * (LEVELS + 1)) / FALLS;
            if (fell > 0) ctx.clearRect(x0, y0, bw, bh);
            if (fell < 1) falling.push([block, Math.max(0, fell)]);
          }
        }
        for (const [block, fell] of falling) {
          const [x0, y0] = [X(block.x), Y(block.y)];
          const [bw, bh] = [X(block.x + 1) - x0, Y(block.y + 1) - y0];
          const y = Math.round(y0 + fell * fell * (h + edge * 2));
          if (y > h) continue;
          ctx.fillStyle = block.fill;
          ctx.fillRect(x0, y, bw, bh);
          ctx.fillStyle = block.dim;
          ctx.fillRect(x0, y + bh - px, bw, px);
          ctx.fillRect(x0 + bw - px, y, px, bh);
          ctx.fillStyle = block.lit;
          ctx.fillRect(x0, y, bw, px);
          ctx.fillRect(x0, y, px, bh - px);
        }
      }

      // the awards come forward as the last of it falls
      const near = FAR + (1 - FAR) * easeInOut(share(p, ZOOM[1], 1));
      return { film: !covered, awards: covered, moved: `scale(${near.toFixed(4)})` };
    };

    if (shot) {
      photo.src = getImageProps({ src: shot, alt: "", width: shot.width, height: shot.height }).props.src;
      // without it there's only the film to zoom in on
      photo.decode().then(again, () => {});
    }
    // the film winds past frames it hasn't got round to yet
    for (const img of film.querySelectorAll("img")) img.loading = "eager";

    return {
      *ready(to, inks) {
        box = to;
        canvas.width = to.w;
        canvas.height = to.h;
        canvas.style.width = `${to.w}px`;
        canvas.style.height = `${to.h}px`;
        yield* build(to);
        if (photo.naturalWidth && light !== inks) yield* expose(inks);
      },
      play,
      remove() {
        controls.windTo(SHOT, 0);
        controls.hold(false);
        film.style.transform = film.style.willChange = "";
        layers.replaceChildren();
      },
    };
  },
};

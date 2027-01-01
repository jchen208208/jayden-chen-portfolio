import { readColours, type Colours } from "./cast/colours";
import type { Rows } from "./shapes";

/**
 * The drawings (`shapes.ts`) as canvases, a pixel of theirs to each of its own, in the
 * theme's light. They're put on the picture at whatever size with no smoothing, so
 * they're as sharp close up as they are far off.
 */

function sheet(w: number, h: number) {
  const el = document.createElement("canvas");
  [el.width, el.height] = [w, h];
  return { el, ctx: el.getContext("2d")! };
}

/** a drawing that's different each time: `draw` is given what puts a pixel on it */
export function live(w: number, h: number) {
  const { el, ctx } = sheet(w, h);
  const image = ctx.createImageData(w, h);
  return {
    el,
    draw(inks: Colours, fill: (put: (x: number, y: number, l: string) => void) => void) {
      image.data.fill(0);
      fill((x, y, l) => {
        if (x < 0 || y < 0 || x >= w || y >= h) return;
        const [r, g, b] = inks[l];
        const i = (y * w + x) * 4;
        // (one at a time: there can be tens of thousands of these, ten times a second)
        image.data[i] = r;
        image.data[i + 1] = g;
        image.data[i + 2] = b;
        image.data[i + 3] = 255;
      });
      ctx.putImageData(image, 0, 0);
      return el;
    },
  };
}

/** drawings by name, each made the first time it's asked for, and painted again in
 *  another light */
export function drawings<Name extends string>(make: (name: Name) => Rows) {
  const rows = new Map<Name, Rows>();
  const done = new Map<Name, HTMLCanvasElement>();
  let inks = readColours();
  return {
    inks: () => inks,
    get(name: Name) {
      let el = done.get(name);
      if (el) return el;
      let r = rows.get(name);
      if (!r) rows.set(name, (r = make(name)));
      const all = r;
      el = live(all[0].length, all.length).draw(inks, (put) => all.forEach((row, y) => [...row].forEach((l, x) => l !== "." && put(x, y, l))));
      done.set(name, el);
      return el;
    },
    relight() {
      inks = readColours();
      done.clear();
    },
  };
}

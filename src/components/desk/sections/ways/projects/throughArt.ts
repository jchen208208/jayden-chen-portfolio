import { layPieces } from "../../../ScreenMosaic";
import { easeInOut, onRelight, share } from "../../passage/stage";
import type { Player } from "../../scroll/Pinned";

/**
 * Into one project's picture till it's all there is, and then it breaks into the
 * rectangles the desk's screens are made of, and they go and make the next. The
 * last one's draw back into the window's edges, off the whole list.
 */

/** each one's turn: it's looked at, gone into, and broken up */
const INTO = [0.26, 0.6] as const;
const BREAK = [0.62, 0.98] as const;
/** the mosaic's pixel, px, and which one it is */
const [CELL, SEED] = [26, 5];
/** how much of the breaking up each piece's own way takes */
const EACH = 0.62;

type Box = { x: number; y: number; w: number; h: number };
type Tile = { u: number; v: number; du: number; dv: number; ink: string; late: number };

/** a picture over all of `box`, as `object-fit: cover` has it: what part of it is
 *  at a part of the box */
function covering(img: HTMLImageElement, box: Box) {
  const k = Math.max(box.w / img.naturalWidth, box.h / img.naturalHeight);
  const [ox, oy] = [(img.naturalWidth - box.w / k) / 2, (img.naturalHeight - box.h / k) / 2];
  return (x: number, y: number, w: number, h: number): [number, number, number, number] => [ox + (x - box.x) / k, oy + (y - box.y) / k, w / k, h / k];
}

export const through = (list: HTMLElement) => (stage: HTMLElement): Player => {
  const windows = [...stage.querySelectorAll<HTMLElement>(".through-window")];
  const canvas = stage.querySelector("canvas")!;
  const ctx = canvas.getContext("2d")!;
  const imgs = windows.map((one) => one.querySelector("img"));
  const many = windows.length;
  let [W, H] = [0, 0];
  let tiles: Tile[] = [];
  /** each window's picture at rest, and filling the view */
  let small: Box[] = [];
  let full: Box[] = [];
  let zooms: number[] = [];
  let last = 0;

  /** the pieces' colours are CSS's own mixtures of the theme's */
  const probe = document.createElement("i");
  const lay = () => {
    const [cols, rows] = [Math.round(W / CELL), Math.round(H / CELL)];
    stage.append(probe);
    tiles = layPieces(cols, rows, SEED).map(({ x, y, w, h, fill }) => {
      probe.style.color = fill;
      const [u, v] = [(x - 0.5) / cols, (y - 0.5) / rows];
      const [cx, cy] = [(x + w / 2) / cols - 0.5, (y + h / 2) / rows - 0.5];
      // (half the grout on each side of it, so that there's none to begin with)
      const [l, t, r, b] = [Math.max(0, u), Math.max(0, v), Math.min(1, (x + w + 0.5) / cols), Math.min(1, (y + h + 0.5) / rows)];
      return { u: l, v: t, du: r - l, dv: b - t, ink: getComputedStyle(probe).color, late: Math.min(1, Math.hypot(cx, cy) / 0.6) };
    });
    probe.remove();
  };

  /** the pieces, `t` of the way from filling the view with one to being the next
   *  (or, after the last, to being gone) */
  const pieces = (n: number, t: number) => {
    ctx.clearRect(0, 0, W, H);
    const [from, to] = [imgs[n], imgs[n + 1]];
    const source = from?.naturalWidth ? covering(from, full[n]) : null;
    const end = small[n + 1];
    const target = to?.naturalWidth && end ? covering(to, end) : null;
    for (const { u, v, du, dv, ink, late } of tiles) {
      const k = easeInOut(share(t, late * (1 - EACH), late * (1 - EACH) + EACH));
      const start = { x: u * W, y: v * H, w: du * W, h: dv * H };
      let [x, y, w, h] = [start.x, start.y, start.w, start.h];
      const gap = Math.min(1, share(t, 0, 0.12)) * (1 - share(t, 0.86, 1));
      if (end) {
        const goes = { x: end.x + u * end.w, y: end.y + v * end.h, w: du * end.w, h: dv * end.h };
        [x, y, w, h] = [x + (goes.x - x) * k, y + (goes.y - y) * k, w + (goes.w - w) * k, h + (goes.h - h) * k];
      } else {
        // straight into whichever edge is nearest, as a desk screen's do
        const ways = [
          { gap: x, dx: -(x + w), dy: 0 },
          { gap: W - x - w, dx: W - x, dy: 0 },
          { gap: y, dx: 0, dy: -(y + h) },
          { gap: H - y - h, dx: 0, dy: H - y },
        ];
        const way = ways.reduce((a, b) => (b.gap < a.gap || (b.gap === a.gap && Math.abs(b.dx + b.dy) < Math.abs(a.dx + a.dy)) ? b : a));
        const gone = share(t, 0.24 + late * 0.2, 0.8 + late * 0.2) ** 2;
        [x, y] = [x + way.dx * gone, y + way.dy * gone];
      }
      const g = (gap * 5 * Math.max(0.35, w / start.w)) / 2;
      [x, y, w, h] = [x + g, y + g, w - g * 2, h - g * 2];
      if (w <= 0 || h <= 0) continue;
      // it's the picture, then only a colour, and then the next picture
      const [was, will] = [1 - share(k, end ? 0.12 : -1, end ? 0.4 : 0), end ? share(k, 0.62, 0.92) : 0];
      const colour = end ? Math.min(1, share(t, 0.02, 0.3) * 1.0) : share(t, 0.02, 0.26);
      if (will < 1) {
        if (source && (was > 0 || colour < 1)) ctx.drawImage(from!, ...source(start.x, start.y, start.w, start.h), x, y, w, h);
        ctx.globalAlpha = Math.max(colour, 1 - was);
        ctx.fillStyle = ink;
        ctx.fillRect(x, y, w, h);
      }
      if (will > 0 && target) {
        ctx.globalAlpha = will;
        ctx.drawImage(to!, ...target(end.x + u * end.w, end.y + v * end.h, du * end.w, dv * end.h), x, y, w, h);
      }
      ctx.globalAlpha = 1;
    }
  };

  const play = (p: number) => {
    last = p;
    const along = p * many;
    const n = Math.min(many - 1, Math.floor(along));
    const t = p >= 1 ? 1 : along - n;
    const into = easeInOut(share(t, ...INTO));
    const broken = share(t, ...BREAK);
    const breaking = broken > 0 && broken < 1;
    windows.forEach((one, i) => {
      const next = i === n + 1;
      const seen = i === n ? (broken > 0 ? 0 : 1) : next ? share(broken, 0.8, 1) : 0;
      one.style.visibility = seen > 0 ? "" : "hidden";
      one.style.opacity = String(seen);
      one.inert = i !== n || broken > 0;
      const s = i === n ? zooms[i] ** into : 1;
      one.style.transform = s > 1.0005 ? `scale(${s.toFixed(5)})` : "";
      one.style.setProperty("--named", String(i === n ? 1 - share(into, 0, 0.12) : 1));
    });
    canvas.style.visibility = breaking ? "" : "hidden";
    if (breaking) pieces(n, broken);
    // the list's under it from when the last one breaks, right where it stops
    const over = n === many - 1 && broken > 0;
    stage.style.background = over ? "none" : "";
    stage.style.pointerEvents = p >= 1 ? "none" : "";
    list.style.visibility = over ? "" : "hidden";
    list.style.transform = over && p < 1 ? `translateY(${(-(1 - p) * H * SCREENS).toFixed(1)}px)` : "";
  };

  const again = () => play(last);
  for (const img of imgs) img?.addEventListener("load", again);
  const unlight = onRelight(() => {
    lay();
    again();
  });

  return {
    size(w, h) {
      [W, H] = [w, h];
      stage.parentElement!.parentElement!.style.setProperty("--window", `${h}px`);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      [canvas.width, canvas.height] = [Math.round(w * dpr), Math.round(h * dpr)];
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lay();
      const at = stage.getBoundingClientRect();
      windows.forEach((one, i) => {
        one.style.transform = "";
        const shot = one.querySelector(".proj-shot")!.getBoundingClientRect();
        const [box, frame] = [{ x: shot.left - at.left, y: shot.top - at.top, w: shot.width, h: shot.height }, one.getBoundingClientRect()];
        const s = Math.max(W / box.w, H / box.h) * 1.002;
        // the one spot that stays put as it comes nearer
        const [fx, fy] = [(s * (box.x + box.w / 2) - W / 2) / (s - 1), (s * (box.y + box.h / 2) - H / 2) / (s - 1)];
        one.style.transformOrigin = `${fx - (frame.left - at.left)}px ${fy - (frame.top - at.top)}px`;
        small[i] = box;
        zooms[i] = s;
        full[i] = { x: fx + (box.x - fx) * s, y: fy + (box.y - fy) * s, w: box.w * s, h: box.h * s };
      });
    },
    play,
    remove() {
      unlight();
      for (const img of imgs) img?.removeEventListener("load", again);
      [small, full, zooms] = [[], [], []];
      stage.style.background = stage.style.pointerEvents = "";
      list.style.visibility = list.style.transform = "";
    },
  };
};

/** how much scrolling it all takes, in windows */
export const SCREENS = 5.2;

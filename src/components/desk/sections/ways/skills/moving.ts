import type { Cut } from "./cuts";
import { BIGGEST, type Curl, type Spot, type There } from "./show";

/**
 * The stickers while they're on the move, painted on one canvas over the board
 * from pictures of them made beforehand (`cutOf`): the page's own are the real
 * thing, die-cut as they're drawn, and too slow for all of them to move at once.
 *
 * Peeling, a corner comes up and folds back over the rest: what's still flat is
 * clipped along the fold, and the corner's white back is turned over it, with its
 * shadow.
 */

/** a curl's never folded quite flat: how much of it shows, end on */
const SHOWS = 0.86;
const FAR = 2000;

/** which way the corner is from the middle, and how far that way the fold is */
function foldOf({ edge }: Cut, { by, corner }: Curl) {
  const angle = (corner * Math.PI) / 180;
  const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
  let [near, far] = [Infinity, -Infinity];
  for (let i = 0; i < edge.length; i += 2) {
    const v = edge[i] * dx + edge[i + 1] * dy;
    near = Math.min(near, v);
    far = Math.max(far, v);
  }
  return { dx, dy, at: far - (far - near) * by, deep: (far - near) * by };
}
type Fold = ReturnType<typeof foldOf>;

/** keeps to one side of a fold, from `from` to `to` that way */
function keepTo(c: CanvasRenderingContext2D, { dx, dy }: Fold, from: number, to: number) {
  c.beginPath();
  for (const [along, aside] of [
    [from, FAR],
    [from, -FAR],
    [to, -FAR],
    [to, FAR],
  ])
    c.lineTo(dx * along - dy * aside, dy * along + dx * aside);
  c.clip();
}

export function movingOn(layer: HTMLElement) {
  const canvas = document.createElement("canvas");
  layer.append(canvas);
  const ctx = canvas.getContext("2d")!;
  const spare = document.createElement("canvas");
  const own = spare.getContext("2d")!;
  let fine = 1;
  /** where it's been drawn on, to be wiped */
  let marked: [number, number, number, number][] = [];

  /** upright round a sticker's own middle, that being at `x`, `y` on the canvas */
  const upright = (c: CanvasRenderingContext2D, { turn, size }: Spot, x: number, y: number) => {
    const angle = (turn * Math.PI) / 180;
    const [cos, sin] = [Math.cos(angle) * size * fine, Math.sin(angle) * size * fine];
    c.setTransform(cos, sin, -sin, cos, x, y);
  };
  const whole = (c: CanvasRenderingContext2D, picture: HTMLCanvasElement, { w, h }: Cut) => c.drawImage(picture, -w / 2, -h / 2, w, h);

  /** the corner that's folded over, seen from the back */
  const flap = (cut: Cut, spot: Spot, fold: Fold, reach: number) => {
    const { dx, dy, at, deep } = fold;
    own.setTransform(1, 0, 0, 1, 0, 0);
    own.clearRect(0, 0, reach * 2, reach * 2);
    own.save();
    upright(own, spot, reach, reach);
    const back = 1 + SHOWS;
    own.transform(1 - back * dx * dx, -back * dx * dy, -back * dx * dy, 1 - back * dy * dy, back * at * dx, back * at * dy);
    keepTo(own, fold, at - 0.6, FAR);
    whole(own, cut.shape, cut);
    own.restore();
    // the light on it, rolling over from the fold to its tip
    own.save();
    upright(own, spot, reach, reach);
    own.globalCompositeOperation = "source-atop";
    const tip = at - deep * SHOWS;
    const light = own.createLinearGradient(dx * at, dy * at, dx * tip, dy * tip);
    light.addColorStop(0, "#a9a9b0");
    light.addColorStop(0.14, "#dcdce0");
    light.addColorStop(0.34, "#ffffff");
    light.addColorStop(0.62, "#f1f1f3");
    light.addColorStop(1, "#cfcfd6");
    own.fillStyle = light;
    const far = Math.hypot(cut.w, cut.h) / 2;
    own.fillRect(-far, -far, far * 2, far * 2);
    own.restore();
    // and its shadow, on what's still flat
    const high = Math.min(1, deep / 26) * fine;
    const [left, top] = [Math.round(spot.x * fine - reach), Math.round(spot.y * fine - reach)];
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.shadowColor = "rgb(0 0 0 / 0.62)";
    ctx.shadowBlur = 11 * high;
    ctx.shadowOffsetX = -1 * high;
    ctx.shadowOffsetY = 5 * high;
    ctx.drawImage(spare, 0, 0, reach * 2, reach * 2, left, top, reach * 2, reach * 2);
    ctx.restore();
  };

  const sticker = (own: Cut, spot: Spot, there?: There) => {
    const { flat = 0, before = 0 } = spot;
    // (while it's changing from how it was there, that's drawn over how it is now)
    const cut = there && before > 0.5 ? there.cut : own;
    const [x, y] = [spot.x * fine, spot.y * fine];
    const reach = Math.ceil((Math.hypot(cut.w, cut.h) / 2) * spot.size * fine);
    if (x + reach < 0 || x - reach > canvas.width || y - reach > canvas.height) return;
    const fold = spot.curl && spot.curl.by > 0.004 ? foldOf(cut, spot.curl) : null;
    const [stuck, high] = [Math.min(1, spot.lift), Math.max(0, spot.lift - 1)];
    marked.push([x - reach - 14 * fine, y - reach - 14 * fine, (reach + 14 * fine) * 2, (reach + 24 * fine) * 2]);
    if (there && flat) {
      ctx.save();
      upright(ctx, spot, x, y);
      if (fold) keepTo(ctx, fold, -FAR, fold.at);
      ctx.setTransform(1, 0, 0, 1, x - there.x, y - there.y);
      ctx.drawImage(there.patch, 0, 0);
      ctx.restore();
      if (flat === 1) {
        if (fold) flap(cut, spot, fold, reach);
        return;
      }
    }
    ctx.save();
    ctx.globalAlpha = 1 - flat;
    // its shadow far under it, falling straight down
    if (high) {
      upright(ctx, spot, x, y + 16 * high * fine);
      ctx.globalAlpha = (1 - flat) * 0.6 * Math.min(1, high * 1.6);
      whole(ctx, cut.far, cut);
      ctx.globalAlpha = 1 - flat;
    }
    upright(ctx, spot, x, y);
    if (fold) keepTo(ctx, fold, -FAR, fold.at);
    // (and the one close under it, as the page has it)
    if (stuck) {
      ctx.globalAlpha = (1 - flat) * 0.6 * stuck * (1 - Math.min(1, high) * 0.7);
      ctx.drawImage(cut.near, -cut.w / 2, -cut.h / 2 + 3, cut.w, cut.h);
      ctx.globalAlpha = 1 - flat;
    }
    if (there && before === 1) whole(ctx, there.cut.front, there.cut);
    else {
      whole(ctx, own.front, own);
      if (there && before) {
        ctx.globalAlpha = before;
        whole(ctx, there.cut.front, there.cut);
      }
    }
    ctx.restore();
    if (fold) flap(cut, spot, fold, reach);
  };

  return {
    canvas,
    fit(w: number, h: number, cuts: readonly Cut[]) {
      fine = Math.min(2, Math.max(1, window.devicePixelRatio));
      canvas.width = w * fine;
      canvas.height = h * fine;
      // (room for the biggest, at its biggest)
      spare.width = spare.height = Math.ceil(Math.max(...cuts.map((cut) => Math.hypot(cut.w, cut.h))) * BIGGEST * fine) + 2;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      marked = [];
    },
    /** `spots` has nothing where one's already where it goes */
    draw(cuts: readonly Cut[], spots: readonly (Spot | null)[], there?: readonly There[]) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      for (const spot of marked) ctx.clearRect(...spot);
      marked = [];
      // those furthest off the board go over the rest
      for (const over of [0, 1, 2]) spots.forEach((spot, i) => spot && spot.over === over && sticker(cuts[i], spot, there?.[i]));
    },
  };
}

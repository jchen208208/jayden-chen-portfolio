import { DESK_FLOOR_Y, DESK_GRID, DESK_PX, SCREENS } from "@/lib/desk";

/**
 * The desk as its art pixels, for drawing some of it again.
 */

export const { cols: COLS, rows: ROWS } = DESK_GRID;
/** the row the floor's on */
export const FLOOR = Math.floor((DESK_FLOOR_Y - DESK_GRID.y) / DESK_PX);

/** each screen's glass */
export const GLASS = SCREENS.map(({ glass }) => ({
  x: (glass.x - DESK_GRID.x) / DESK_PX,
  y: (glass.y - DESK_GRID.y) / DESK_PX,
  w: glass.w / DESK_PX,
  h: glass.h / DESK_PX,
}));

export function canvas(w: number, h: number) {
  const el = document.createElement("canvas");
  [el.width, el.height] = [w, h];
  const ctx = el.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = false;
  return { el, ctx };
}

/** an SVG's pixels, as they're showing */
function paint(ctx: CanvasRenderingContext2D, el: Element) {
  const style = getComputedStyle(el);
  if (el instanceof SVGPathElement) {
    ctx.fillStyle = style.fill;
    ctx.fill(new Path2D(el.getAttribute("d") ?? ""));
  } else if (el instanceof SVGGElement) {
    ctx.save();
    const own = el.transform.baseVal.consolidate()?.matrix;
    if (own) ctx.transform(own.a, own.b, own.c, own.d, own.e, own.f);
    ctx.globalAlpha *= Number(style.opacity);
    for (const child of el.children) paint(ctx, child);
    ctx.restore();
  }
}

/** what's lit on the desk this moment (`DeskSvg`), a canvas pixel to each art pixel, but
 *  not the notes off the speaker */
export function copyLive(desk: HTMLElement, on: CanvasRenderingContext2D) {
  for (const part of desk.querySelector("[data-desk] > svg:not([data-off]) > g")?.children ?? []) if (!part.querySelector(".speaker-note")) paint(on, part);
}

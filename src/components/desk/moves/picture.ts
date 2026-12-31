import { DESK_GRID, DESK_PX, SCREENS } from "@/lib/desk";
import { CHAIRS } from "../pixel/roomArt";
import { COLS, ROWS } from "./room";

/**
 * What there is on the desk this moment that isn't always the same, whatever's lit,
 * printing or turned: a canvas pixel to each art pixel.
 */

/** each screen's glass, in art pixels */
export const GLASS = SCREENS.map(({ id, glass }) => ({
  id,
  x: (glass.x - DESK_GRID.x) / DESK_PX,
  y: (glass.y - DESK_GRID.y) / DESK_PX,
  w: glass.w / DESK_PX,
  h: glass.h / DESK_PX,
}));

/** an SVG's pixels, as they're showing */
function paint(ctx: CanvasRenderingContext2D, el: Element) {
  const style = getComputedStyle(el);
  if (el instanceof SVGPathElement) {
    ctx.fillStyle = style.fill;
    ctx.fill(new Path2D(el.getAttribute("d") ?? ""));
  } else if (el instanceof SVGRectElement) {
    ctx.fillStyle = style.fill;
    ctx.fillRect(el.x.baseVal.value, el.y.baseVal.value, el.width.baseVal.value, el.height.baseVal.value);
  } else if (el instanceof SVGGElement) {
    ctx.save();
    const own = el.transform.baseVal.consolidate()?.matrix;
    if (own) ctx.transform(own.a, own.b, own.c, own.d, own.e, own.f);
    // the notes off the speaker, on their way
    if (el.classList.contains("speaker-note") && style.transform !== "none") {
      const { a, b, c, d, e, f } = new DOMMatrix(style.transform);
      ctx.transform(a, b, c, d, Math.round(e), Math.round(f));
    }
    ctx.globalAlpha *= Number(style.opacity);
    for (const child of el.children) paint(ctx, child);
    ctx.restore();
  }
}

/** the parts of the desk that change (`DeskSvg`), and the printer's */
const parts = (desk: HTMLElement) => [...(desk.querySelector("[data-desk] > svg:not([data-off]) > g")?.children ?? []), ...desk.querySelectorAll('[data-desk] > svg[data-off="near"] > g')];
const isNote = (el: Element) => !!el.querySelector(".speaker-note");

/** which way the chair's turned, as the frame of it that's up (`CHAIRS`) */
export function chairFrame(desk: HTMLElement) {
  const box = desk.querySelector<SVGSVGElement>('[data-off="front"] svg')?.viewBox.baseVal;
  return box ? Math.round(box.x / box.width) : CHAIRS.length >> 1;
}

/** what's lit or moving, by itself, on a canvas the size of the room: and just
 *  the notes off the speaker, on another */
export function copyLive(desk: HTMLElement, on: CanvasRenderingContext2D, notes: CanvasRenderingContext2D) {
  for (const ctx of [on, notes]) ctx.clearRect(0, 0, COLS, ROWS);
  for (const part of parts(desk)) paint(isNote(part) ? notes : on, part);
}

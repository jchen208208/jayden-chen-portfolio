/** Development only: the grid of projects, seen from nearer or further off. */

export type Rect = { x: number; y: number; w: number; h: number };
/** where the grid's own corner is on the stage, px, and how many px there are to
 *  one of its own */
export type View = { x: number; y: number; zoom: number };

/** the view that has `what`, in the grid, at `there` on the stage */
export function putting(what: Rect, there: { x: number; y: number; w: number }): View {
  const zoom = there.w / what.w;
  return { x: there.x - what.x * zoom, y: there.y - what.y * zoom, zoom };
}

/** where something in the grid is on the stage */
export const seen = (what: Rect, { x, y, zoom }: View): Rect => ({ x: x + what.x * zoom, y: y + what.y * zoom, w: what.w * zoom, h: what.h * zoom });

/** `t` of the way from one view to another. It gets nearer as evenly as it looks
 *  to, about a point that stays where it is */
export function between(from: View, to: View, t: number): View {
  if (t <= 0) return from;
  if (t >= 1) return to;
  const zoom = from.zoom * (to.zoom / from.zoom) ** t;
  const gone = Math.abs(to.zoom - from.zoom) < 0.001 ? t : (zoom - from.zoom) / (to.zoom - from.zoom);
  return { x: from.x + (to.x - from.x) * gone, y: from.y + (to.y - from.y) * gone, zoom };
}

/** a view, or where something is, as a CSS transform about its own corner */
export const placed = (x: number, y: number, scale: number) => `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${scale.toFixed(5)})`;

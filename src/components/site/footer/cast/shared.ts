"use client";

import { onThemeChange, readColours } from "./colours";
import { loadCast, paintCast, type Cast } from "./sprites";

/* one cast between everything that draws them, repainted with the theme */

let cast: Promise<Cast> | null = null;
let ready: Cast | null = null;
let unwatch: (() => void) | null = null;
const shown = new Set<() => void>();

const repaint = () => {
  if (ready) paintCast(ready, readColours());
  shown.forEach((paint) => paint());
};

/** the cast, if it's here yet */
export const loaded = () => ready;

/** fetches their sheets, the first time */
export const load = () =>
  (cast ??= loadCast().then(
    (c) => {
      ready = c;
      repaint();
      return c;
    },
    (e) => {
      cast = null;
      throw e;
    },
  ));

/** calls `paint` whenever they've been painted afresh; returns the unsubscribe */
export function show(paint: () => void) {
  shown.add(paint);
  if (!unwatch) {
    unwatch = onThemeChange(repaint);
    // the theme may have changed while there were none to see it
    repaint();
  }
  return () => {
    shown.delete(paint);
    if (shown.size) return;
    unwatch?.();
    unwatch = null;
  };
}

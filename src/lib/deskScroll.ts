/**
 * How long the desk's scroll is (`DeskStage`), and how it goes in a window too
 * narrow for the ghost to be followed (`moves/glide`): one continuous move,
 * the desk never stopping —
 *
 *   0 ──────────────────────── framed ──────────────────────── 1
 *   title over a low,      desk centred at its       desk parked high,
 *   small desk             biggest, passing slowly   the next section risen
 *
 * It used to be three phases (zoom in, hold, zoom out) with a hard gate at
 * the framed beat. The hold moved nothing for a stretch of scrolling and the
 * gate swallowed input until the wheel went quiet, which read as a pause, and
 * the zoom-out then set off at full speed from a standstill. Now the desk
 * only *slows* through the framed pose (see `deskRise`), and the gate is a
 * brief catch (see `SmoothScroll`).
 */

/** a move's two halves, in viewport heights of scroll: in to the framed desk,
 *  and out from it to the end */
export type MoveLength = { into: number; out: number };

/** following the ghost (`moves/ghost`), */
export const GHOST_LENGTH: MoveLength = { into: 1.5, out: 1.5 };
/** and the plain glide (it was 2.15 altogether: leaving the desk took a bit too
 *  much scrolling) */
export const GLIDE_LENGTH: MoveLength = { into: 0.9, out: 0.9 };

/** the move in use: `DeskStage` sets it, and `SmoothScroll` catches the scroll
 *  between its halves */
let inUse = GHOST_LENGTH;
const told = new Set<() => void>();
export const deskLength = {
  get: () => inUse,
  set(length: MoveLength) {
    if (length === inUse) return;
    inUse = length;
    told.forEach((tell) => tell());
  },
  listen(tell: () => void) {
    told.add(tell);
    return () => void told.delete(tell);
  },
};

/**
 * Runway height, in `vh` — the scroll the move travels, plus the viewport the
 * sticky stage itself eats. Sized so the pin releases exactly as the move
 * finishes.
 */
export const runwayVh = ({ into, out }: MoveLength) => 100 * (1 + into + out);

/** where the ghost's move leaves the sign-off (`DeskStage`): its foot this many px
 *  under the middle of the window, and the room under that before the footer */
export const SIGN_OFF = { foot: 140, clear: 90 } as const;

/**
 * How far the footer then tucks up over the bottom of the pinned stage: to just
 * under the sign-off, so the room between them is the same in every window. It's
 * the runway's negative bottom margin, so the pin still releases exactly as the
 * move finishes; the footer comes into view over the last stretch of it, with the
 * sign-off always well over it. The footer's never any shorter than this
 * (`SiteFooter`), or the page would end before the move does.
 */
export const FOOTER_TUCK = `max(0px, 50vh - ${SIGN_OFF.foot + SIGN_OFF.clear}px)`;

/** how much the desk slows as it passes the framed pose: its rise runs at
 *  `1 - LINGER` of its average speed there, and `1 + LINGER` at either end.
 *  Under 1, so it never comes to a stop. */
const LINGER = 0.5;

/**
 * How far the desk has risen (0 → 1) at progress `t` (0 → 1). Monotonic and
 * smooth, slowest at the framed pose in the middle (`t = 0.5`, where it's
 * exactly half way), so the desk lingers there without ever holding still.
 */
export function deskRise(t: number) {
  return t + (LINGER * Math.sin(2 * Math.PI * t)) / (2 * Math.PI);
}

/**
 * How zoomed in the desk is (0 → 1 → 0) at progress `t`: a smooth bump,
 * fully framed at `t = 0.5`, and starting and finishing at rest size with no
 * jolt at either end.
 */
export function deskZoom(t: number) {
  return (1 - Math.cos(2 * Math.PI * t)) / 2;
}

/**
 * Scroll position of the framed beat — the desk centred at its biggest, between
 * the move's two halves. `SmoothScroll` briefly catches the scroll here so one
 * hard flick can't fly straight past it.
 */
export function deskGateY(viewportH: number) {
  return viewportH * inUse.into;
}

import { DESK_VIEWBOX } from "@/lib/desk";
import { deskRise, deskZoom, GLIDE_LENGTH } from "@/lib/deskScroll";
import { clamp } from "@/lib/svg";
import { easeInOut, easeOut, type Move } from "./move";

/**
 * The desk's pose at each beat of the runway. The two ends are mirror images:
 * the desk starts at its natural size sitting `restY` *below* centre with the
 * title above it, and parks at that same size `restY` *above* centre with the
 * next section below it — the opening composition, flipped.
 */
export const DESK_POSE = {
  /** px off centre the desk sits at either end — below at rest, above once parked */
  restY: 184,
  /** scale at the framed beat in the middle; both ends sit at 1 */
  framed: 1.35,
} as const;

/** the desk at its natural size: as wide as its frame (`DeskScene`: 1180px at
 *  most, less its `px-4`), px */
export const deskWidth = (frame: HTMLElement) => Math.min(1148, frame.clientWidth - 32);
/** …and how far under its middle something `y` desk units down it is */
export const underMiddle = (y: number, width: number) => ((y - DESK_VIEWBOX.h / 2) / DESK_VIEWBOX.w) * width;

/** the stretch of the move (as progress, 0–1) over which each piece plays */
const BEATS = {
  /** the title has faded out by here */
  heroFade: 0.21,
  /** …and finished lifting by here */
  heroLift: 0.44,
  /** the next section starts rising here, a beat behind the desk, and has
   *  arrived by the end of the move */
  nextIn: 0.62,
} as const;

/** the sign-off's depth (`parallax`) goes by how far the page has left to
 *  scroll once the desk's parked, `most` px of it, so that what's at the back
 *  doesn't start up over the desk. Before that the page is pinned and the
 *  sign-off rises `rise` px into place: as far, for its depth, as `coming` px
 *  of scrolling. */
const DEPTH = { most: 380, rise: 100, coming: 600 } as const;

/** One continuous glide: the desk rises and swells as the title lifts away,
 *  then shrinks and rides up out of the way of the sign-off. It's for a window
 *  too narrow for the desk, which has a list in its place (`DeskCardList`). */
export const GLIDE: Move = {
  ...GLIDE_LENGTH,
  begin({ hero, desk, next }) {
    return {
      play({ into, out, left }) {
        // progress through the whole move, 0 → 1
        const t = (into + out) / 2;

        // title: fully visible at rest, fades + lifts quickly as the desk takes over
        const fade = clamp(t / BEATS.heroFade, 0, 1);
        const lift = easeOut(clamp(t / BEATS.heroLift, 0, 1));
        hero.style.opacity = String(1 - fade);
        hero.style.transform = `translate3d(0, ${(-56 * lift).toFixed(1)}px, 0)`;
        hero.style.pointerEvents = fade > 0.95 ? "none" : "auto";

        // desk: always visible, always moving. It rises steadily from `restY`
        // below centre to `restY` above it — slowest as it passes the centre —
        // while it swells to its framed size and back, peaking right there.
        const ty = DESK_POSE.restY * (1 - 2 * deskRise(t));
        const scale = 1 + (DESK_POSE.framed - 1) * deskZoom(t);
        desk.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;

        // next section: rises into the room the shrinking desk vacates, a beat
        // behind it so the two moves read as one handover rather than a crossfade
        const n = easeInOut(clamp((t - BEATS.nextIn) / (1 - BEATS.nextIn), 0, 1));
        next.style.opacity = String(n);
        next.style.transform = `translate3d(0, ${((1 - n) * DEPTH.rise).toFixed(1)}px, 0)`;
        next.style.setProperty("--to-go", `${(clamp(left, 0, DEPTH.most) + (1 - n) * DEPTH.coming).toFixed(1)}px`);
        next.style.pointerEvents = n > 0.5 ? "auto" : "none";
      },
    };
  },
};

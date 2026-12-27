import { AWAY, REACH, drawWreath, greensOf, type Greens } from "./laurelArt";
import { IN_FRONT, addArt, clamp, drift, easeInOut, notches, placeIn, share, type Box, type Raster, type Way } from "./stage";

/**
 * Through a laurel wreath (`laurelArt.ts`). It stands under the film with the
 * awards' title in the middle, like a film festival's, and comes up the page
 * with it; the camera flies in through it, its leaves going by on every side,
 * to the shelf, which comes up out of the dark beyond, and what's under that
 * once the wreath's out of the way.
 *
 * The title's the section's own, carried in the wreath from the start: it
 * goes up at the page's own speed and into its place on the shelf while that's
 * still far off, and comes the rest of the way with it.
 */

/** the wreath's radius, as a share of the window's height or its width */
const SIZE = 0.37;
/** how far beyond the wreath the shelf is, in the wreath's units */
const BEYOND = 300;

/** the stretch of the way (0 to 1) each part takes */
const FLY = [0.04, 1] as const;
const NAMED = [0, 0.45] as const;
const LIGHT = [0.28, 0.76] as const;
const LATER = [0.6, 0.88] as const;
const ROOM = [0.6, 0.9] as const;

/** where it all stands in this window: the wreath in art px, the title in px */
function standing({ w, h }: Raster, { px, reel }: Box, hall: HTMLElement, title: HTMLElement) {
  const unit = (Math.min(w, h) * SIZE) / 100;
  const under = reel.bottom / px;
  const room = h - under;
  // where there's room for all of it, it's in the middle of that
  const gap = Math.max(h * 0.02, (room - (REACH.up + REACH.down) * unit) / 2);
  const middle = under + gap + REACH.up * unit;
  // the title's in its middle, or as far down as can be seen
  const word = Math.min(middle, under + room * 0.71);
  const across = 2 * Math.sqrt(Math.max(0, (REACH.in * unit) ** 2 - (middle - word) ** 2)) * px;

  const text = document.createRange();
  text.selectNodeContents(title);
  const { y, h: tall } = placeIn(hall, title);
  return { unit, middle, word: word * px, big: clamp((across * 0.74) / text.getBoundingClientRect().width, 1, 2.6), home: y + tall / 2 };
}

export const laurels: Way = {
  screens: 1.8,
  film: "passing",
  begin({ layers, hall }) {
    const art = addArt(layers, IN_FRONT);
    const title = hall.querySelector<HTMLElement>("h3");
    const beyond = hall.querySelector<HTMLElement>("[data-beyond]");
    const later = hall.querySelector<HTMLElement>("[data-later]");
    let ready: { box: Box; raster: Raster; greens: Greens; stands: ReturnType<typeof standing>; top: number } | null = null;
    const settle = () => {
      for (const el of [title, beyond, later]) if (el) el.style.transform = el.style.transformOrigin = el.style.opacity = el.style.willChange = "";
    };

    return {
      *ready(box, inks) {
        if (!title || !beyond) return;
        settle();
        const raster = art.fit(box);
        ready = { box, raster, greens: greensOf(inks), stands: standing(raster, box, hall, title), top: placeIn(hall, beyond).y };
      },
      play(p) {
        const on = p < 1 ? ready : null;
        art.canvas.style.visibility = on ? "visible" : "hidden";
        if (!on || !title || !beyond) {
          settle();
          return { film: p < 1, awards: p >= 1 };
        }
        const { box, raster, greens, stands, top } = on;
        const { w, h } = raster;
        const gone = p * box.runway;
        const flown = share(p, ...FLY);
        const off = AWAY * (1 - 0.35 * flown - 0.65 * easeInOut(flown));
        const y = drift(gone / box.px, stands.middle, h / 2, h * 0.4);
        const size = BEYOND / (BEYOND + off);
        drawWreath(raster, { x: w / 2, y, off, unit: stands.unit }, greens);
        art.show();

        // where its place is, seen from here, and what's left of the way there
        const place = (middle: number, near: number) => middle * box.px + (stands.home - box.h / 2) * near;
        const left = 1 - easeInOut(share(p, ...NAMED));
        const up = place(y, size) + (stands.word - place(stands.middle, BEYOND / (BEYOND + AWAY))) * left;
        title.style.transform = `translateY(${(up - stands.home).toFixed(1)}px) scale(${(1 + (stands.big - 1) * left).toFixed(4)})`;

        // the shelf's straight ahead of the camera all along
        beyond.style.willChange = p > 0 ? "transform, opacity" : "";
        beyond.style.transformOrigin = `50% ${box.h / 2 - top}px`;
        beyond.style.transform = `translateY(${((y - h / 2) * box.px).toFixed(1)}px) scale(${size.toFixed(4)})`;
        beyond.style.opacity = String(notches(share(p, ...LIGHT)));
        if (later) later.style.opacity = String(notches(share(p, ...LATER)));
        return { film: gone < box.reel.bottom, awards: true, room: notches(share(p, ...ROOM), 5) };
      },
      remove() {
        settle();
        layers.replaceChildren();
      },
    };
  },
};

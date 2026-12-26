import { AWAY, REACH, drawWreath, greensOf } from "./laurelArt";
import { clamp, cut, downIn, drift, easeInOut, notches, share, type Box, type Inks, type Raster } from "./stage";

/**
 * Through a laurel wreath (`laurelArt.ts`). It stands under the film with the
 * awards' title in the middle, like a film festival's, and comes up the page
 * with it; the camera flies in through it, its leaves going by on every side,
 * to the shelf, which comes up out of the dark beyond.
 *
 * The title's the section's own, carried in the wreath from the start: it
 * goes up at the page's own speed and stops where it belongs, over the shelf.
 */

/** how much scrolling it takes, in windows */
export const SCREENS = 1.8;

/** the wreath's radius, as a share of the window's height or its width */
const SIZE = 0.37;
/** how far beyond the wreath the shelf is, in the wreath's units */
const BEYOND = 300;

/** the stretch of the way (0 to 1) each part takes */
const FLY = [0.04, 1] as const;
const SHELF = [0.28, 0.76] as const;

/** where it all stands in this window: the wreath in art px, the title in px */
function standing({ w, h }: Raster, { px, edge }: Box, awards: HTMLElement, title: HTMLElement) {
  const unit = (Math.min(w, h) * SIZE) / 100;
  const under = edge / px;
  const room = h - under;
  // where there's room for all of it, it's in the middle of that
  const gap = Math.max(h * 0.02, (room - (REACH.up + REACH.down) * unit) / 2);
  const middle = under + gap + REACH.up * unit;
  // the title's in its middle, or as far down as can be seen
  const word = Math.min(middle, under + room * 0.71);
  const across = 2 * Math.sqrt(Math.max(0, (REACH.in * unit) ** 2 - (middle - word) ** 2)) * px;

  const text = document.createRange();
  text.selectNodeContents(title);
  const big = clamp((across * 0.74) / text.getBoundingClientRect().width, 1, 2.6);
  return { unit, middle, word: word * px, big, home: downIn(awards, title) + title.offsetHeight / 2 };
}

/** the flight in, drawn on `canvas` and with the title and shelf in `awards` */
export function laurels(canvas: HTMLCanvasElement, awards: HTMLElement) {
  const title = awards.querySelector<HTMLElement>("h3");
  const shelf = awards.querySelector<HTMLElement>(".shelf");
  let fly: ((p: number) => void) | null = null;
  /** leaves the two of them as they are without any of this */
  const settle = () => {
    for (const el of [title, shelf]) if (el) el.style.transform = el.style.transformOrigin = el.style.opacity = el.style.willChange = "";
  };

  return {
    /** gets it ready for a stage that measures `box`, in this light */
    ready(box: Box, inks: Inks) {
      if (!title || !shelf) return;
      settle();
      const { raster, show } = cut(canvas, box);
      const { w, h } = raster;
      const greens = greensOf(inks);
      const { unit, middle, word, big, home } = standing(raster, box, awards, title);
      const top = downIn(awards, shelf);

      fly = (p) => {
        const gone = p * box.runway;
        const flown = share(p, ...FLY);
        const off = AWAY * (1 - 0.35 * flown - 0.65 * easeInOut(flown));
        const y = drift(gone / box.px, middle, h / 2, h * 0.4);
        drawWreath(raster, { x: w / 2, y, off, unit }, greens);
        show();

        const up = drift(gone, word, home, box.h * 0.4);
        const settled = Math.abs(word - home) < 1 ? 1 : share(up, word, home);
        title.style.transform = `translateY(${(up - home).toFixed(1)}px) scale(${(big + (1 - big) * settled).toFixed(4)})`;

        // the shelf's straight ahead of the camera all along
        shelf.style.willChange = p > 0 ? "transform, opacity" : "";
        shelf.style.transformOrigin = `50% ${box.h / 2 - top}px`;
        shelf.style.transform = `translateY(${((y - h / 2) * box.px).toFixed(1)}px) scale(${(BEYOND / (BEYOND + off)).toFixed(4)})`;
        shelf.style.opacity = String(notches(share(p, ...SHELF)));
      };
    },
    /** shows it `p` of the way through, 0 to 1. Returns whether the awards can
     *  be: not before it's ready, unless it's over */
    play(p: number) {
      const flying = p < 1 ? fly : null;
      canvas.style.visibility = flying ? "visible" : "";
      if (flying) flying(p);
      else settle();
      return p >= 1 || flying !== null;
    },
    remove() {
      canvas.style.visibility = "";
      settle();
    },
  };
}

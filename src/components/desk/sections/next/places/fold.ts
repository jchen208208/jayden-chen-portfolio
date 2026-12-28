import { easeInOut, share } from "../../passage/stage";
import "./places.css";

/**
 * The map as it is in a pocket: folded up into one panel of itself, and opened out
 * a fold at a time. It's folded the way they are: its columns in a zigzag, and
 * then that in half. So it's opened like a pad, the first column's turned over to
 * the left, the last two come out from behind to the right, and the last of all's
 * turned over. Flat, and seen from straight above: whatever's turning only gets
 * narrower, and wider again on the other side of its fold.
 *
 * What turns is copies of the map, a column to each, made when they're first
 * needed, and there only while it's on the move.
 */

export type Placement = { x: number; y: number; w: number; h: number };
export type Folding = {
  /** the window's `w` by `h` px now. Always called before anything's played */
  size(w: number, h: number): void;
  /** 0's folded up, lying at `at` (px, from the stage's top left), and 1's open,
   *  exactly where the map is */
  play(open: number, at: Placement): void;
  /** puts the map back as it was */
  remove(): void;
};

/** how many panels there are, across and down */
export const [ACROSS, DOWN] = [4, 2];
/** how big one is in a window that's `w` by `h` */
export const panelOf = (w: number, h: number) => ({ w: w / ACROSS, h: h / DOWN });

/** when each fold's opened. (The third comes out from behind, so the first half of
 *  it isn't seen, and is while the second's still going over) */
const TURNS = { half: [0.02, 0.27], first: [0.28, 0.54], behind: [0.4, 0.74], last: [0.64, 0.93] } as const;
/** and when its creases go */
const FLAT = [0.9, 1] as const;
/** the cover's own units (`mapArt.ts`), and how much of a panel it's given */
const COVER = { w: 200, h: 250, share: 0.86 };

/** something that turns over: how wide it looks (1 to 0 and back to 1), if it's
 *  over the fold yet, and how much of the light it's turned from */
function turned(open: number, [from, to]: readonly [number, number]) {
  const t = easeInOut(share(open, from, to));
  const angle = t * Math.PI;
  return { t, wide: Math.abs(Math.cos(angle)), over: t >= 0.5, dark: Math.sin(angle) * 0.62 };
}

const div = (className: string, ...inside: Node[]) => {
  const el = document.createElement("div");
  el.className = className;
  el.append(...inside);
  return el;
};

/** a piece of paper with a shade that can be drawn over it */
function piece(name: string, ...inside: Node[]) {
  const shade = div("fold-shade");
  const el = div(`fold-piece ${name}`, ...inside, shade, div("fold-rim"));
  return {
    el,
    /** `sx` and `sy`: how much of itself it looks */
    show(on: boolean, dark = 0, sx = 1, sy = 1) {
      el.style.visibility = on ? "" : "hidden";
      el.style.transform = on ? `scale(${sx.toFixed(4)}, ${sy.toFixed(4)})` : "";
      shade.style.opacity = on ? dark.toFixed(3) : "";
    },
    /** `hinge`: which point of it stays put, as shares */
    lay(x: number, y: number, w: number, h: number, hinge: string) {
      Object.assign(el.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px`, transformOrigin: hinge });
    },
  };
}

/** what folds `map` (the places' whole scene). `layer`: somewhere of its own to
 *  draw, over everything */
export function folding(layer: HTMLElement, map: HTMLElement): Folding {
  let [w, h] = [1, 1];
  const [first, second, third, fourth] = Array.from({ length: ACROSS }, (_, n) => piece(n % 2 ? "fold-front fold-dark" : "fold-front"));
  const fronts = [first, second, third, fourth];
  // the paper's other side: the first column's, in two halves, and the last's
  const printed = map.querySelector(".map-reverse svg");
  const [backTop, backFoot, backLast] = [90, 90, 180].map((tall) => {
    const sea = printed?.cloneNode(true) as SVGElement | undefined;
    sea?.setAttribute("viewBox", `0 0 72 ${tall}`);
    sea?.setAttribute("preserveAspectRatio", "xMidYMin slice");
    return piece("fold-back", ...(sea ? [sea] : []));
  });
  const art = map.querySelector(".map-cover")?.cloneNode(true) as HTMLElement | undefined;
  art?.removeAttribute("hidden");
  const cover = piece("fold-back fold-cover", ...(art ? [art] : []));
  // the last two columns come out together
  const pair = div("fold-pair", third.el, backLast.el, fourth.el);
  const sheet = div("fold-sheet", pair, second.el, first.el, backFoot.el, backTop.el, cover.el);
  sheet.hidden = true;
  layer.append(sheet);

  let shown = false;
  let fresh = false;
  /** the map as it is now, into each column */
  const copy = () => {
    fresh = true;
    for (const { el } of fronts) {
      el.querySelector(".fold-map")?.remove();
      const own = div("map fold-map");
      for (const part of map.children) {
        if ((part as HTMLElement).hidden) continue;
        const twin = part.cloneNode(true) as HTMLElement;
        for (const one of [twin, ...twin.querySelectorAll<HTMLElement>("[id], [data-end]")]) for (const name of ["id", "data-map", "data-end"]) one.removeAttribute(name);
        for (const image of twin.querySelectorAll("img")) [image.loading, image.decoding] = ["eager", "sync"];
        own.append(twin);
      }
      el.prepend(own);
    }
    place();
  };
  /** anything on the map changing makes them out of date */
  const watch = new MutationObserver(() => {
    fresh = false;
    if (shown) copy();
  });
  for (const part of map.children) watch.observe(part, { subtree: true, childList: true, attributes: true });

  /** where the columns are cut, on whole pixels */
  const cut = (n: number) => Math.round((w * n) / ACROSS);
  const place = () => {
    const fold = Math.round(h / DOWN);
    fronts.forEach(({ el, lay }, n) => {
      const x = cut(n);
      lay(n < 2 ? x : x - cut(2), 0, cut(n + 1) - x, h, n === 0 ? "100% 0" : "0 0");
      const own = el.querySelector<HTMLElement>(".fold-map");
      if (own) Object.assign(own.style, { left: `${-x}px`, width: `${w}px`, height: `${h}px` });
    });
    Object.assign(pair.style, { left: `${cut(2)}px`, width: `${w - cut(2)}px`, height: `${h}px` });
    const wide = cut(2) - cut(1);
    backTop.lay(cut(1), 0, wide, fold, `0 ${fold}px`);
    backFoot.lay(cut(1), fold, wide, h - fold, "0 0");
    cover.lay(cut(1), fold, wide, h - fold, "0 0");
    backLast.lay(0, 0, cut(3) - cut(2), h, "100% 0");
  };

  const settle = () => {
    shown = false;
    sheet.hidden = true;
    for (const { show } of [...fronts, backTop, backFoot, backLast, cover]) show(false);
    for (const { style } of [sheet, pair, ...(art ? [art] : [])]) style.transform = "";
    pair.style.visibility = "hidden";
    sheet.style.removeProperty("--creased");
    map.style.opacity = "";
  };

  return {
    size(nw, nh) {
      [w, h] = [nw, nh];
      place();
    },
    play(open, at) {
      if (open >= 1) return settle();
      shown = true;
      if (!fresh) copy();
      sheet.hidden = false;
      map.style.opacity = "0";
      const panel = panelOf(w, h);
      const half = turned(open, TURNS.half);
      const one = turned(open, TURNS.first);
      const behind = turned(open, TURNS.behind);
      const last = turned(open, TURNS.last);

      cover.show(!half.over, half.dark, 1, half.wide);
      backFoot.show(!one.over && half.t > 0, Math.max(one.dark, (1 - half.t) * 0.5), one.wide);
      backTop.show(half.over && !one.over, Math.max(one.dark, half.dark), one.wide, half.wide);
      first.show(one.over, one.dark, one.wide);
      second.show(one.t > 0, (1 - one.t) * 0.6);
      pair.style.visibility = behind.over ? "" : "hidden";
      pair.style.transform = behind.over ? `scaleX(${behind.wide.toFixed(4)})` : "";
      third.show(behind.over, Math.max(behind.dark, (1 - last.t) * 0.6));
      backLast.show(behind.over && !last.over, Math.max(behind.dark, last.dark), last.wide);
      fourth.show(behind.over && last.over, last.dark, last.wide);
      sheet.style.setProperty("--creased", (1 - share(open, ...FLAT)).toFixed(3));

      // how big it is: `at`'s own size and shape to begin with, and none of that
      // left once it's been opened in half
      const [kx, ky] = [at.w / panel.w, at.h / panel.h];
      const size = Math.sqrt(kx * ky);
      const askew = Math.sqrt(kx / ky) ** (1 - half.t);
      // what there is of it now: from here to here on the open map
      const left = cut(1) - (one.over ? one.wide * cut(1) : 0);
      const right = cut(2) + (behind.over ? behind.wide * (cut(3) - cut(2) + (last.over ? last.wide * (w - cut(3)) : 0)) : 0);
      const top = h / 2 - (half.over ? (half.wide * h) / 2 : 0);
      const now = Math.min(size + (1 - size) * easeInOut(share(open, 0.12, 0.96)), w / (right - left) / askew, (h / (h - top)) * askew);
      const [sx, sy] = [now * askew, now / askew];
      // and that's kept in the middle, or on its way there
      const t = easeInOut(share(open, 0, 0.93));
      const [x, y] = [at.x + at.w / 2 + (w / 2 - at.x - at.w / 2) * t, at.y + at.h / 2 + (h / 2 - at.y - at.h / 2) * t];
      sheet.style.transform = `translate(${(x - ((left + right) / 2) * sx).toFixed(2)}px, ${(y - ((top + h) / 2) * sy).toFixed(2)}px) scale(${sx.toFixed(5)}, ${sy.toFixed(5)})`;
      if (art) {
        const fits = Math.min(at.w / COVER.w, at.h / COVER.h) * COVER.share * (now / size);
        art.style.transform = `translate(-50%, -50%) scale(${(fits / sx).toFixed(4)}, ${(fits / sy).toFixed(4)})`;
      }
    },
    remove() {
      watch.disconnect();
      settle();
      sheet.remove();
    },
  };
}

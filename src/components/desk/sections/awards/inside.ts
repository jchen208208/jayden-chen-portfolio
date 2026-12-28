import { easeInOut, notches, share } from "../passage/stage";

/**
 * Into the trophy case (`TrophyCase.tsx`), as the page scrolls on past it: its
 * doors slide open, and the camera goes in between the two shelves, school's
 * out of the top of the window and tennis's out of the bottom, to what's
 * behind them. Like a way in to the awards (`passage/stage.ts`), it's drawn
 * from how far that's got and nothing else, so it runs backwards too.
 */

/** the stretch of the way (0 to 1) each part takes */
const DOORS = [0, 0.32] as const;
const IN = [0.16, 0.88] as const;
const LIGHT = [0.42, 0.8] as const;
/** from when anything drawn by hand in there draws itself in, and until when,
 *  going back, it's gone again */
const [DRAWN, GONE] = [0.62, 0.45];
/** how much bigger what's gone past gets, the case's frame more so, being
 *  nearer, and how small what's behind it starts */
const [NEAR, NEARER, FAR] = [0.45, 0.9, 0.6];

export type Further = {
  /** how much scrolling it takes, in windows */
  screens: number;
  /** draws it `q` of the way in, 0 to 1 */
  play(q: number): void;
  remove(): void;
};

/** the way further into what's in `hall`, if there is one */
export function further(hall: HTMLElement): Further | null {
  const find = (part: string) => hall.querySelector<HTMLElement>(`[data-${part}]`);
  const [inside, whole, upper, lower, frame, title, left, right] = ["inside", "front", "upper", "lower", "frame", "title", "door=left", "door=right"].map(find);
  if (!inside || !whole || !upper || !lower || !frame || !title || !left || !right) return null;
  const front = [upper, lower, frame, title, left, right];
  let shown = 0;
  inside.dataset.drawing = "no";
  const settle = () => {
    for (const el of [...front, whole, inside]) el.style.transform = el.style.visibility = el.style.willChange = el.style.opacity = el.style.pointerEvents = "";
  };

  return {
    screens: 1.5,
    play(q) {
      if (q === shown) return;
      shown = q;
      if (q >= DRAWN) inside.dataset.drawing = "yes";
      else if (q < GONE) inside.dataset.drawing = "no";
      if (!q) return settle();
      const t = easeInOut(share(q, ...IN));
      const past = t >= 1;
      for (const el of front) {
        el.style.willChange = past ? "" : "transform";
        el.style.visibility = past ? "hidden" : "";
      }
      // (it's still there, over what's inside)
      whole.style.pointerEvents = past ? "none" : "";
      // (past the case's sides, and right out of the window)
      const open = easeInOut(share(q, ...DOORS));
      const slid = (way: 1 | -1) => `translateX(calc((100% + var(--side)) * ${(way * open).toFixed(4)}))`;
      left.style.transform = slid(-1);
      right.style.transform = slid(1);
      // (`--window`: how tall it is, which `Passage` says)
      const off = (way: 1 | -1) => `translateY(calc(var(--window) * ${(way * t * 0.72).toFixed(4)})) scale(${(1 + NEAR * t).toFixed(4)})`;
      upper.style.transform = off(-1);
      lower.style.transform = off(1);
      frame.style.transform = `scale(${(1 + NEARER * t).toFixed(4)})`;
      title.style.transform = `translateY(calc(var(--window) * ${(-0.5 * NEARER * t).toFixed(4)}))`;
      inside.style.transform = past ? "" : `scale(${(FAR + (1 - FAR) * t).toFixed(4)})`;
      inside.style.opacity = String(notches(share(q, ...LIGHT)));
      inside.style.pointerEvents = past ? "auto" : "";
    },
    remove() {
      settle();
      delete inside.dataset.drawing;
    },
  };
}

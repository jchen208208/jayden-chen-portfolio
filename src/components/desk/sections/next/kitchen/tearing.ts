import { PAGE } from "../../awards/layouts/planner";
import { easeInOut, share } from "../../passage/stage";
import { PX } from "../easel";
import { RAG } from "./tornArt";
import { COVER, turner } from "./turning";

/**
 * How what to buy gets torn out of the notebook (`Torn.tsx`), drawn from how far
 * through each part of it is: my week turns over, the list under it comes away
 * along the rings from the top down, and it goes to its place while the notebook
 * drops out of the window, off whatever's been behind it all along.
 */

export type Torn = {
  /** how far my week's been turned over, how far down the list's torn, and how far
   *  it's got to its place: 0 to 1 */
  turn: number;
  tear: number;
  go: number;
  /** px off its place it is, with the window that's on it */
  by?: readonly [x: number, y: number];
  /** px down the window that it goes in behind something */
  behind?: number;
  /** how far it's been stuck up with a bit of tape */
  stuck?: number;
};

/** what of the page is kept, art px from what's written on it: its top, its right
 *  and its foot. The rest folds in as it goes */
const KEPT = { top: -15, right: 163, foot: 180 };

type Place = { x: number; y: number; w: number; h: number };

export function tearing(stage: HTMLElement) {
  const part = (name: string) => stage.querySelector<HTMLElement>(`[data-part=${name}]`)!;
  const book = stage.querySelector<HTMLElement>(".torn")!;
  const [sheet, week] = ["sheet", "leaf"].map(part);
  const going = [...stage.querySelectorAll<HTMLElement>(".torn-cover, .torn > .planner-rings, .torn > [data-part=list], .torn > [data-part=stub]")];
  const tape = stage.querySelector<SVGElement>(".torn-tape");
  let [wide, tall] = [1, 1];
  // what's kept of the page and where that's to go, px
  let [kept, place]: Place[] = [
    { x: 0, y: 0, w: 1, h: 1 },
    { x: 0, y: 0, w: 1, h: 1 },
  ];
  const turned = turner(stage, () => wide);

  return {
    /** `to`: where in the window it's to go, as big as fits */
    size(w: number, h: number, to: Place) {
      [wide, tall] = [w / 2 - COVER, h];
      place = to;
      sheet.style.transform = "";
      const written = sheet.querySelector<HTMLElement>(".scene")!;
      const [page, on] = [sheet.getBoundingClientRect(), written.getBoundingClientRect()];
      const each = on.height / PAGE.h;
      const [x, y] = [RAG.from * PX, Math.max(0, on.top - page.top + KEPT.top * each)];
      kept = { x, y, w: Math.min(page.width, on.left - page.left + KEPT.right * each) - x, h: Math.min(page.height, on.top - page.top + KEPT.foot * each) - y };
    },
    play({ turn, tear, go, by = [0, 0], behind, stuck = 0 }: Torn) {
      turned(week, easeInOut(turn));
      book.toggleAttribute("data-over", turn >= 1);
      book.toggleAttribute("data-torn", go > 0);
      book.style.setProperty("--torn", tear.toFixed(4));
      // it's off first, and then the notebook goes
      const gone = share(go, 0.18, 1) ** 1.6;
      for (const el of going) {
        el.style.transform = go > 0 ? `translateY(${(gone * (tall + 60)).toFixed(1)}px)` : "";
        el.style.visibility = go >= 1 ? "hidden" : "";
      }
      const t = easeInOut(go);
      const end = Math.min(place.w / kept.w, place.h / kept.h);
      const scale = 1 + (end - 1) * t;
      const [x, y] = [wide + COVER, COVER];
      const to = [place.x + (place.w - kept.w * end) / 2 - x - kept.x * end, place.y + (place.h - kept.h * end) / 2 - y - kept.y * end];
      const [dx, dy] = [to[0] * t + by[0], to[1] * t + by[1]];
      sheet.style.transform = go > 0 ? `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${scale.toFixed(4)})` : "";
      sheet.style.willChange = go > 0 && go < 1 ? "transform" : "";
      const page = { w: wide, h: tall - COVER * 2 };
      const foot = page.h - kept.y - kept.h;
      const under = behind === undefined ? 0 : page.h - (behind - y - dy) / scale;
      const cut = [kept.y * t, (page.w - kept.x - kept.w) * t, foot * t];
      sheet.style.setProperty("--cut-top", `${cut[0].toFixed(1)}px`);
      sheet.style.setProperty("--cut-right", `${cut[1].toFixed(1)}px`);
      sheet.style.setProperty("--cut-foot", `${cut[2].toFixed(1)}px`);
      sheet.style.setProperty("--rim", `${(PX / scale).toFixed(2)}px`);
      sheet.style.clipPath = go > 0 ? `inset(${cut[0].toFixed(1)}px ${cut[1].toFixed(1)}px ${Math.max(cut[2], under).toFixed(1)}px 0)` : "";
      if (tape) {
        const [middle, top] = [place.x + place.w / 2 + by[0], place.y + (place.h - kept.h * end) / 2 + by[1]];
        tape.style.transform = `translate(${middle.toFixed(1)}px, ${top.toFixed(1)}px) translate(-50%, -55%)`;
        tape.style.setProperty("--drawn", stuck.toFixed(3));
        tape.style.visibility = stuck > 0 ? "" : "hidden";
      }
      sheet.style.visibility = turn > 0 && page.h - Math.max(cut[2], under) > cut[0] ? "" : "hidden";
    },
  };
}

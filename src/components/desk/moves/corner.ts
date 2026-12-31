import { clamp } from "@/lib/svg";
import { STAGE } from "@/components/site/souvenir/wall/stage";
import { WORDS_H } from "../SignOffWords";
import { placeIn } from "../sections/passage/stage";
import { across, AWAY, EYE, put } from "./camera";
import { cityWindow } from "./city";
import { along, easeInOut, lerp, type Move } from "./move";
import { DESK_POSE } from "./now";
import { overhead } from "./under";
import { solidReady, standing, walkIn } from "./standing";
import { inTo, PASSING } from "./view";

/**
 * In under the name, and then you turn: back from the desk and round to your right,
 * till you're looking at the next wall, with the sign-off on it under a window.
 */

/** where the walls meet */
const CORNER = across(400, 0) + 10;
/** the next wall's looked at from as far off as the desk was, so it's the size it's
 *  drawn; and where along it, for how much of it's seen: far enough that nothing round
 *  the desk's still in sight */
const alongIt = (half: number) => 137 + half * 0.86;
/** how much of the way out things fill out to their real depth in */
const FILLS = 0.24;
/** px over the frame's middle you're level with, by the end */
const LEVEL = 30;
/** px from the window to what's under it, and from the top of the page to the window
 *  once it's scrolled all the way; and how many art pixels high it can be */
const WINDOW = { over: 40, under: 28, least: 46, most: 84 } as const;

const CORNERED = { into: 1, out: 1.5 } as const;

export const ROUND_THE_CORNER: Move = {
  id: "corner",
  ...CORNERED,
  alone: true,
  ready: solidReady,
  begin(parts) {
    const { frame, next } = parts;
    const title = overhead(parts);
    const room = standing(parts);
    const city = cityWindow();
    const { is } = room;
    let top = 0;
    let spot = 0;
    return {
      size() {
        title.size();
        room.size();
        top = next.offsetTop;
        const { w, h, px, sees } = is;
        spot = alongIt(sees.w / px / 2);
        // as wide as what's under it, and as high as there's room for
        const under = next.querySelector<HTMLElement>("h2, [id=after-desk]")!.closest<HTMLElement>(".relative")!;
        const { x, w: wide } = placeIn(frame, under);
        const fit = frame.getBoundingClientRect().width / w;
        const { innerHeight } = window;
        const scrolls = Math.max(0, document.documentElement.scrollHeight - innerHeight * (1 + CORNERED.into + CORNERED.out)) / fit;
        const foot = top - (STAGE.h + STAGE.over - WORDS_H) - WINDOW.over;
        const high = clamp((foot - scrolls - WINDOW.under) / px, WINDOW.least, WINDOW.most);
        const row = (y: number) => EYE + (y - h / 2 + LEVEL) / px;
        city.hang(CORNER, spot, { from: (x - w / 2) / px, to: (x + wide - w / 2) / px, top: row(foot) - Math.round(high), foot: row(foot) });
      },
      play({ into: p, out: q, left }) {
        title.play(p, inTo(p).near);
        next.style.opacity = q > 0 ? "1" : "0";
        next.style.visibility = q > 0.12 ? "" : "hidden";
        if (!p) return room.see(DESK_POSE.restY);
        const { w, h, px } = is;
        const from = walkIn(is, p);
        if (!q) return room.see(from);

        const e = easeInOut(q);
        const back = Math.sin((Math.PI / 2) * e);
        const level = h / 2 - LEVEL;
        const eye = {
          ...from,
          x: lerp(from.x, CORNER - AWAY, lerp(e, back, 0.3)),
          z: lerp(from.z, spot, e),
          yaw: (e * Math.PI) / 2,
          at: { x: w / 2, y: from.at.y + along(q, level - from.at.y, -PASSING * 1.35 * CORNERED.out, 0) },
        };
        const fills = easeInOut(clamp(q / FILLS, 0, 1));
        city.is({ deep: 1 - e ** 3, lines: fills });
        room.see(eye, { thick: fills, level: fills }, city.extra);
        // the sign-off, on the wall where it's laid out
        const wall = [CORNER, EYE + (top - level) / px, spot - w / 2 / px] as const;
        next.style.transformOrigin = "0 0";
        next.style.transform = put(eye, wall, [0, 0, 1 / px], [0, 1 / px, 0], { x: 0, y: top });
        next.style.pointerEvents = q > 0.85 ? "auto" : "none";
        next.style.setProperty("--to-go", `${Math.round(clamp(left, 0, 380))}px`);
      },
      moving(moves) {
        room.moving(moves);
        next.style.willChange = moves ? "transform" : "auto";
      },
      remove() {
        room.remove();
        city.remove();
        title.remove();
      },
    };
  },
};

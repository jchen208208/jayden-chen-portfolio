"use client";

import type { Souvenir } from "@/lib/souvenirs/types";
import { whenOf } from "./when";

/** px a label keeps from the window's top, and from what it's about */
const CLEAR = 8;
/** px under the stage a label can reach before the footer's machine is over it */
const UNDER = 60;

/** where something is on the stage, px */
type Box = { x: number; y: number; w: number; h: number };

/** a label goes over what it's about; with no room for that in the window, it
 *  goes under it or down over it, whichever hides less of it */
function keepIn(label: HTMLElement | null, spot: Box) {
  const stage = label?.offsetParent;
  if (!label || !stage) return;
  const { top, height } = label.getBoundingClientRect();
  const short = CLEAR - top;
  if (short <= 0) return;
  const under = spot.y + spot.h + CLEAR;
  const over = Math.max(0, under + height - stage.clientHeight - UNDER);
  if (over < short) Object.assign(label.style, { bottom: "auto", top: `${under - over}px` });
  else label.style.translate = `0 ${short}px`;
}

/** who left it, when, and what they said, over the middle of where it is */
export default function Label({ about, of: s }: { about: Box; of: Souvenir }) {
  return (
    <div
      ref={(el) => keepIn(el, about)}
      id="sv-label"
      role="tooltip"
      className="sv-label speaker-card pixel-corners"
      style={{ bottom: `calc(100% - ${about.y - CLEAR}px)`, left: `clamp(0px, ${about.x + about.w / 2}px - var(--label) / 2, 100% - var(--label))` }}
    >
      <b>{s.name}</b>
      <time dateTime={s.at}>{whenOf(s.at)}</time>
      {s.message && <span className="sv-said">{s.message}</span>}
    </div>
  );
}

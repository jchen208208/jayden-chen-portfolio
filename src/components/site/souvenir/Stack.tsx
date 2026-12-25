"use client";

import { useEffect, useRef, useState, type ComponentProps, type CSSProperties } from "react";
import { parallax } from "@/components/desk/parallax";
import { playPeel, playSlap } from "@/lib/stickerSound";
import { PHOTO, type Kind, type Souvenir } from "@/lib/souvenirs/types";
import { LEAN, PX } from "./art";
import Label from "./Label";
import Note, { nameSize } from "./Note";
import Pixels, { PHOTO_INK } from "./Pixels";
import { SLOWER } from "./wall/stage";
import { dayOf } from "./when";

/** a print and a note, px, as souvenir.css has them */
export const SIZE: Record<Kind, { w: number; h: number }> = { photo: { w: 94, h: 118 }, note: { w: 112, h: 112 } };
/** how the ones under the top one lie, nearest first, and the one after
 *  that, which can't be seen: it's what the next one up comes from */
const LIES = [
  { x: 0, y: 0, turn: 0, shade: 1 },
  { x: 5, y: 1, turn: 5.5, shade: 0.8 },
  { x: -5, y: 2, turn: -5, shade: 0.64 },
  { x: 3, y: 3, turn: 11, shade: 0.5 },
  { x: 0, y: 2, turn: 3, shade: 0.4 },
] as const;
const DEEPEST = LIES.length - 1;
/** how long (ms) a new one takes to get to the pile, and a photo to develop
 *  there: the animations in souvenir.css. And when a note's stuck down. */
const DONE: Record<Kind, number> = { photo: 2600, note: 620 };
const STUCK = 380;

/** how far round one's put down, degrees: always the same for the same one */
const tiltOf = (id: string) => (([...id].reduce((n, c) => n + c.charCodeAt(0), 0) % 7) - 3) * 0.7;
const lieOf = (slot: number, tilt: number) => {
  const { x, y, turn } = LIES[slot];
  return `translate(${x}px, ${y}px) rotate(${(turn + tilt).toFixed(1)}deg)`;
};

/** an instant photo, signed; with nobody's, a blank one */
export function Print({ of: s, className = "", ...rest }: { of?: { name: string; data: string; at?: string } } & ComponentProps<"div">) {
  return (
    <div aria-hidden className={`sv-print ${className}`} {...rest}>
      <span className="sv-shot">{s && <Pixels data={s.data} side={PHOTO.side} ink={PHOTO_INK} px={PX} />}</span>
      <b style={s && nameSize(s.name)}>{s ? s.name : "Be the first"}</b>
      {s?.at && <time>{dayOf(new Date(s.at))}</time>}
    </div>
  );
}

const Chevron = ({ d }: { d: string }) => (
  <svg aria-hidden viewBox="-3 -3 20 32" width={14} height={22} fill="none" strokeLinecap="round" strokeLinejoin="round">
    {/* over whatever's behind it */}
    <path d={d} stroke="#17171b" strokeWidth={7.5} />
    <path d={d} stroke="currentColor" strokeWidth={3} />
  </svg>
);

/**
 * What's been left, in a pile, the newest on top. Pressing it puts the top
 * one to the bottom, and so does the arrow to its right, with a good deal of
 * room round it; the one to its left brings that back. A photo comes out of
 * the camera and lands on it, still developing; a note's stuck straight on.
 */
export default function Stack({
  items,
  at: middle,
  count,
  slot,
  fresh,
  played,
  reduced,
  leave,
}: {
  /** newest first */
  items: Souvenir[];
  /** its middle, and where it says which one's on top, on the stage, px */
  at: { x: number; y: number };
  count: { x: number; y: number };
  /** where photos come out of the camera */
  slot: { x: number; y: number };
  /** the id of the one just left, until it's been played in */
  fresh: string | null;
  /** it's been played in */
  played: () => void;
  reduced: boolean;
  /** opens the form */
  leave: () => void;
}) {
  const total = items.length;
  const [top, setTop] = useState(0);
  /** the one on its way to the bottom, or back from it */
  const [turn, setTurn] = useState<{ id: string; by: 1 | -1 } | null>(null);
  const [told, setTold] = useState(false);
  // a new one goes on top, wherever the pile had got to
  const [last, setLast] = useState(fresh);
  if (last !== fresh) {
    setLast(fresh);
    if (fresh) {
      setTop(0);
      setTurn(null);
    }
  }
  const done = useRef(played);
  useEffect(() => {
    done.current = played;
  });
  const arriving = fresh ? items.find((s) => s.id === fresh)?.kind : undefined;
  useEffect(() => {
    if (!arriving) return;
    const waits = [window.setTimeout(() => done.current(), reduced ? 0 : DONE[arriving])];
    if (arriving === "note") {
      playPeel();
      waits.push(window.setTimeout(playSlap, reduced ? 0 : STUCK));
    }
    return () => waits.forEach((id) => window.clearTimeout(id));
  }, [fresh, arriving, reduced]);

  const at = Math.min(top, Math.max(0, total - 1));
  const now: Souvenir | undefined = items[at];
  const flip = (by: 1 | -1) => {
    if (total < 2) return;
    if (fresh) played();
    const to = (at + by + total) % total;
    if (!reduced) setTurn({ id: items[by > 0 ? at : to].id, by });
    setTop(to);
  };

  // what's on the page: the top one, the ones that show under it, and one on
  // its way down to where it can't be seen
  const deepest = Math.min(DEEPEST, total - 1);
  const lying = Array.from({ length: Math.min(LIES.length, total) }, (_, slot) => ({ i: (at + slot) % total, slot }));
  const leaving = turn ? items.findIndex((s) => s.id === turn.id) : -1;
  if (leaving >= 0 && !lying.some((l) => l.i === leaving)) lying.push({ i: leaving, slot: DEEPEST });
  // always in the one order, whichever's on top: moved about in the page,
  // they'd start their moves again
  lying.sort((a, b) => a.i - b.i);

  const place = (kind: Kind) => ({ left: middle.x - SIZE[kind].w / 2, top: middle.y - SIZE[kind].h / 2 });
  const { w, h } = SIZE[now?.kind ?? "photo"];
  const spot = { x: middle.x - w / 2, y: middle.y - h / 2, w, h };
  const from = {
    "--from-x": `${slot.x - middle.x}px`,
    "--from-y": `${slot.y - middle.y + SIZE.photo.h / 2}px`,
    "--lean": `${LEAN}deg`,
    "--x": `${middle.x}px`,
    "--y": `${middle.y}px`,
    "--count-y": `${count.y}px`,
    ...parallax(SLOWER.pile),
  } as CSSProperties;
  return (
    <div className="sv-pile parallax" style={from}>
      {total > 1 && (
        <button type="button" aria-label="Back one" className="sv-turn" data-by="-1" onClick={() => flip(-1)}>
          <Chevron d="M11 2.5C8.4 6 5.6 9.6 2.6 13c3 3.6 5.7 7 8.7 10.4" />
        </button>
      )}
      <button
        type="button"
        className="sv-flip"
        aria-label={now ? `${now.kind === "note" ? "Note" : "Photo"} from ${now.name}, ${at + 1} of ${total}${total > 1 ? ": next" : ""}` : "Leave the first one"}
        aria-describedby={told && now ? "sv-label" : undefined}
        style={{ left: spot.x, top: spot.y, width: w, height: h }}
        onPointerEnter={(e) => e.pointerType === "mouse" && setTold(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setTold(false)}
        onFocus={(e) => e.target.matches(":focus-visible") && setTold(true)}
        onBlur={() => setTold(false)}
        onClick={() => {
          if (!now) return leave();
          setTold(true);
          flip(1);
        }}
        onKeyDown={(e) => {
          const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
          if (!by) return;
          e.preventDefault();
          flip(by);
        }}
      />
      {total > 1 && (
        <button type="button" aria-label="Next one" className="sv-turn" data-by="1" onClick={() => flip(1)}>
          <Chevron d="M3 2.5c2.6 3.5 5.4 7.1 8.4 10.5-3 3.6-5.7 7-8.7 10.4" />
        </button>
      )}
      <div className="sv-lying" data-landing={arriving}>
        {!now && <Print className="sv-item" data-slot={0} style={place("photo")} />}
        {lying.map(({ i, slot }) => {
          const s = items[i];
          const tilt = tiltOf(s.id);
          const turning = turn?.id === s.id;
          const Item = s.kind === "note" ? Note : Print;
          return (
            <Item
              key={s.id}
              of={s}
              className="sv-item"
              data-slot={slot}
              data-fresh={s.id === fresh || undefined}
              data-turning={turning ? (turn.by > 0 ? "next" : "back") : undefined}
              onAnimationEnd={(e) => turning && e.target === e.currentTarget && setTurn(null)}
              style={
                {
                  ...place(s.kind),
                  zIndex: LIES.length - slot,
                  opacity: slot === DEEPEST ? 0 : 1,
                  "--lie": lieOf(slot, tilt),
                  "--shade": LIES[slot].shade,
                  "--top": lieOf(0, tilt),
                  "--bottom": lieOf(deepest, tilt),
                  "--bottom-shade": LIES[deepest].shade,
                } as CSSProperties
              }
            />
          );
        })}
      </div>
      {total > 1 && (
        <span aria-hidden className="sv-count" style={{ left: count.x, top: count.y }}>
          {at + 1} of {total}
        </span>
      )}
      {told && now && <Label key={now.id} about={spot} of={now} />}
    </div>
  );
}

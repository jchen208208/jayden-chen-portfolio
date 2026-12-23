"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Souvenir } from "@/lib/souvenirs/types";
import { whenOf } from "./when";

/** screen px per art pixel: the footer's machine, just under it, is drawn
 *  at this too (`footer/capsule/MachineCanvas`) */
export const PX = 2;

/** where something is, in art pixels */
type Box = { x: number; y: number; w: number; h: number };
export type Spot = Box & { id: string; label: ReactNode };

/** who left it, when, and what they said, with `children` above */
export function Who({ of: s, children }: { of: Souvenir; children?: ReactNode }) {
  return (
    <>
      {children}
      <b>{s.name}</b>
      <time dateTime={s.at}>{whenOf(s.at)}</time>
      {s.message && <span className="sv-said">{s.message}</span>}
    </>
  );
}

/** px a label keeps from the window's top, and from what it's about */
const CLEAR = 8;
/** px under the stage a label can reach before the footer's machine is over it */
const UNDER = 36;

/** a label goes over what it's about; with no room for that in the window, it
 *  goes under it or down over it, whichever hides less of it */
function keepIn(label: HTMLElement | null, spot: Box) {
  const stage = label?.offsetParent;
  if (!label || !stage) return;
  const { top, height } = label.getBoundingClientRect();
  const short = CLEAR - top;
  if (short <= 0) return;
  const under = (spot.y + spot.h) * PX + CLEAR;
  const over = Math.max(0, under + height - stage.clientHeight - UNDER);
  if (over < short) Object.assign(label.style, { bottom: "auto", top: `${under - over}px` });
  else label.style.translate = `0 ${short}px`;
}

/** over what it's `about`, in the middle of it */
export function Label({ about, children }: { about: Box; children: ReactNode }) {
  return (
    <div
      ref={(el) => keepIn(el, about)}
      id="sv-label"
      role="tooltip"
      className="sv-label speaker-card pixel-corners"
      style={{ bottom: `calc(100% - ${about.y * PX - 8}px)`, left: `clamp(0px, ${(about.x + about.w / 2) * PX}px - var(--label) / 2, 100% - var(--label))` }}
    >
      {children}
    </div>
  );
}

/**
 * Over everything on show, a button each: pointed at, tapped or focused, it
 * says who left it. They're one stop for the Tab key, and the arrows go
 * between them.
 */
export default function Spots({ spots, marked = true }: { spots: Spot[]; marked?: boolean }) {
  const [on, setOn] = useState<string | null>(null);
  const [stop, setStop] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  // a tap anywhere else puts it away
  useEffect(() => {
    if (!on) return;
    const away = (e: PointerEvent) => box.current?.contains(e.target as Node) || setOn(null);
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [on]);

  const go = (from: number, by: number) => {
    const to = Math.max(0, Math.min(spots.length - 1, from + by));
    setStop(to);
    box.current?.querySelectorAll<HTMLElement>(".sv-spot")[to]?.focus();
  };
  const KEYS: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: -Infinity, End: Infinity };
  const now = spots.find((s) => s.id === on);
  const tabbed = Math.min(stop, spots.length - 1);

  return (
    <div ref={box} className="sv-spots" data-marked={marked || undefined}>
      {spots.map((s, i) => (
        <button
          key={s.id}
          type="button"
          className="sv-spot"
          data-id={s.id}
          data-on={s.id === on || undefined}
          tabIndex={i === tabbed ? 0 : -1}
          aria-describedby={s.id === on ? "sv-label" : undefined}
          aria-label={`Souvenir ${i + 1} of ${spots.length}`}
          style={{ left: s.x * PX, top: s.y * PX, width: s.w * PX, height: s.h * PX }}
          onPointerEnter={(e) => e.pointerType === "mouse" && setOn(s.id)}
          onPointerLeave={(e) => e.pointerType === "mouse" && setOn(null)}
          onClick={() => setOn(s.id)}
          onFocus={(e) => e.target.matches(":focus-visible") && setOn(s.id)}
          onBlur={() => setOn(null)}
          onKeyDown={(e) => {
            if (!(e.key in KEYS)) return;
            e.preventDefault();
            go(i, KEYS[e.key]);
          }}
        />
      ))}
      {now && (
        <Label key={now.id} about={now}>
          {now.label}
        </Label>
      )}
    </div>
  );
}

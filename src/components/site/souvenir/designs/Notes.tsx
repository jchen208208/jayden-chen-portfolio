"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { playPeel, playSlap } from "@/lib/stickerSound";
import { MESSAGE_MAX, NAME_MAX } from "@/lib/souvenirs/types";
import { Send } from "../Card";
import Frame, { type DesignSpec, type ShowProps } from "../Frame";
import Spots, { PX, Who } from "../Spots";

/** a note, px, and where the three that can be read are stuck */
const NOTE = { w: 98, h: 114 } as const;
const AT = [
  { x: 104, y: 6 },
  { x: 208, y: 16 },
  { x: 312, y: 2 },
] as const;
/** when (ms) the one on its way lands, and it's all over */
const LAND = 480;
const DONE = 700;

/**
 * A pad of sticky notes, and the last few off it stuck up beside it. A new
 * one peels off the pad and goes up next to it, and the rest shuffle along.
 */
function Show({ items, before, total, fresh, played, reduced, leave }: ShowProps) {
  const done = useRef(played);
  useEffect(() => {
    done.current = played;
  });
  useEffect(() => {
    if (!fresh) return;
    playPeel();
    const land = window.setTimeout(playSlap, reduced ? 0 : LAND);
    const end = window.setTimeout(() => done.current(), DONE);
    return () => {
      window.clearTimeout(land);
      window.clearTimeout(end);
    };
  }, [fresh, reduced]);

  /** older ones under these, just showing */
  const under = Math.min(3, Math.max(0, total - before - items.length));
  return (
    <>
      <button type="button" tabIndex={-1} aria-hidden className="sv-pad" onClick={leave}>
        <span />
        <span />
        <span>
          <i />
        </span>
      </button>
      {AT.slice(0, under).map((at, i) => (
        <span key={i} aria-hidden className="sv-note sv-note-under" style={{ left: at.x + (i % 2 ? -5 : 6), top: at.y + 7 }} />
      ))}
      {items.map((s, i) => (
        <div
          key={s.id}
          aria-hidden
          className="sv-note"
          data-shade={(total - before - i) % 3}
          data-fresh={s.id === fresh || undefined}
          style={{ left: AT[i].x, top: AT[i].y, "--from": `${-AT[i].x}px` } as CSSProperties}
        >
          <p>{s.message}</p>
          <b>{s.name}</b>
        </div>
      ))}
      <Spots
        marked={false}
        spots={items.map((s, i) => ({ id: s.id, x: AT[i].x / PX, y: AT[i].y / PX, w: NOTE.w / PX, h: NOTE.h / PX, label: <Who of={s} /> }))}
      />
    </>
  );
}

function Form({ busy }: { busy: boolean }) {
  return (
    <div className="sv-write">
      <textarea name="message" aria-label="Your note" placeholder="Write something" maxLength={MESSAGE_MAX} rows={5} data-first="" />
      <input name="name" aria-label="Your name" placeholder="Your name" maxLength={NAME_MAX} autoComplete="given-name" />
      <Send busy={busy}>Stick it up</Send>
    </div>
  );
}

const SPEC: DesignSpec = { kind: "note", leave: "Leave a note", per: AT.length, Show, Form };
export default function Notes() {
  return <Frame {...SPEC} />;
}

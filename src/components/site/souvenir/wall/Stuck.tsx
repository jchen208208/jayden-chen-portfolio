"use client";

import { useState, type CSSProperties } from "react";
import { parallax } from "@/components/desk/parallax";
import type { Draft, Souvenir } from "@/lib/souvenirs/types";
import Label from "../Label";
import Note from "../Note";
import { Print, SIZE } from "../Stack";
import { whenOf } from "../when";

/** where one's stuck up: its middle, px, how far it's turned, what's holding
 *  it, and how much slower than the page it goes (`parallax`) */
export type Place = { x: number; y: number; turn: number; by: "tape" | "pin"; slower: number };

/** something a visitor left, or one that was up from the start (`mine.ts`) */
export type Up = Souvenir | (Draft & { id?: undefined; at?: undefined });

/**
 * One of those stuck up. Pointed at, it lifts, comes to the front, and says
 * who left it and when; the ones from the start say all they have to already.
 */
export default function Stuck({ of: s, at: { x, y, turn, by, slower } }: { of: Up; at: Place }) {
  const [told, setTold] = useState(false);
  const theirs = s.id ? s : null;
  const { w, h } = SIZE[s.kind];
  const card = (
    <>
      {s.kind === "note" ? <Note of={s} /> : <Print of={s} />}
      <i className="sv-hold" data-by={by} />
    </>
  );
  const shared = {
    className: "sv-stuck",
    style: { left: x - w / 2, top: y - h / 2, width: w, height: h, "--turn": `${turn}deg` } as CSSProperties,
    onPointerEnter: (e: { pointerType: string }) => e.pointerType === "mouse" && setTold(true),
    onPointerLeave: () => setTold(false),
  };
  return (
    <div className="sv-up parallax" style={parallax(slower)}>
      {theirs ? (
        <button
          type="button"
          {...shared}
          aria-label={`${theirs.kind === "note" ? "Note" : "Photo"} from ${theirs.name}, ${whenOf(theirs.at)}${theirs.message && `: ${theirs.message}`}`}
          onClick={() => setTold(true)}
          onFocus={() => setTold(true)}
          onBlur={() => setTold(false)}
        >
          {card}
        </button>
      ) : (
        <div role="img" aria-label={s.kind === "note" ? `Note from ${s.name}: ${s.message}` : `Photo: ${s.name}`} {...shared}>
          {card}
        </div>
      )}
      {told && theirs && <Label about={{ x: x - w / 2, y: y - h / 2, w, h }} of={theirs} />}
    </div>
  );
}

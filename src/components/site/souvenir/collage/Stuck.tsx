"use client";

import { useState, type CSSProperties } from "react";
import type { Souvenir } from "@/lib/souvenirs/types";
import Label from "../Label";
import Note from "../Note";
import { Print, SIZE } from "../Stack";
import { whenOf } from "../when";

/** where one's stuck up: its middle, px, how far it's turned, what's holding
 *  it, and how far up the layers it is */
export type Place = { x: number; y: number; turn: number; by?: "tape" | "strips" | "pin"; z?: number };

/** a photo of Jayden's (`mine.ts`), or something a visitor left */
export type Up = Souvenir | { id?: undefined; name: string; data: string };

/**
 * One of those stuck up. Pointed at, it lifts, comes to the front, and says
 * who left it; Jayden's own just say what they are.
 */
export default function Stuck({ of: s, at: { x, y, turn, by = "tape", z = 3 }, style }: { of: Up; at: Place; style?: CSSProperties }) {
  const [told, setTold] = useState(false);
  const theirs = s.id ? s : null;
  const { w, h } = SIZE[theirs?.kind ?? "photo"];
  const card = (
    <>
      {theirs?.kind === "note" ? <Note of={theirs} /> : <Print of={s} />}
      <i className="sv-hold" data-by={by} />
    </>
  );
  const shared = {
    className: "sv-stuck",
    "data-in": "",
    style: { left: x - w / 2, top: y - h / 2, width: w, height: h, zIndex: z, "--turn": `${turn}deg`, ...style } as CSSProperties,
    onPointerEnter: (e: { pointerType: string }) => e.pointerType === "mouse" && setTold(true),
    onPointerLeave: () => setTold(false),
  };
  return (
    <>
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
        <div aria-hidden {...shared}>
          {card}
        </div>
      )}
      {told && theirs && <Label about={{ x: x - w / 2, y: y - h / 2, w, h }} of={theirs} />}
    </>
  );
}

"use client";

import { useEffect, useState } from "react";
import { ROUND_THE_CORNER } from "./corner";
import { GHOSTLY } from "./ghost";
import type { Move } from "./move";
import { NOW } from "./now";
import { layersOf } from "./room";
import { WALK } from "./walk";

/**
 * TO GO, and all it switches between but the one that's kept: the designs for
 * the desk's scroll, one at a time. Only in development.
 */

const KEY = "desk-move";
const DESIGNS: readonly { move: Move; name: string }[] = [
  { move: NOW, name: "Now" },
  { move: GHOSTLY, name: "Follow the ghost" },
  { move: ROUND_THE_CORNER, name: "Round the corner" },
  { move: WALK, name: "Walk round it" },
];

export default function MovesBoard({ onPick }: { onPick: (move: Move) => void }) {
  const [on, setOn] = useState<string | null>(null);
  const pick = async (id: string) => {
    const { move } = DESIGNS.find((d) => d.move.id === id) ?? DESIGNS[0];
    setOn(move.id);
    localStorage.setItem(KEY, JSON.stringify(move.id));
    const can = !move.ready || (await move.ready());
    const next = move === NOW || !can ? NOW : { ...move, layers: await layersOf() };
    // (where a reload left the page: a longer design would have it scrolled on)
    const y = window.scrollY;
    onPick(next);
    requestAnimationFrame(() => window.scrollTo({ top: y, behavior: "instant" }));
  };
  useEffect(() => {
    let was = "now";
    try {
      was = JSON.parse(localStorage.getItem(KEY) ?? '"now"');
    } catch {}
    const id = window.setTimeout(() => void pick(was));
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, as it's opened
  }, []);

  return (
    <div className="fixed bottom-4 left-16 z-40 flex gap-1 rounded border border-white/20 bg-black/80 p-1 font-mono text-xs">
      {DESIGNS.map(({ move: { id }, name }) => (
        <button
          key={id}
          type="button"
          aria-pressed={on === id}
          onClick={() => {
            window.scrollTo({ top: 0, behavior: "instant" });
            void pick(id);
          }}
          className={`cursor-pointer rounded-sm px-2 py-1 ${on === id ? "bg-[var(--glow)] text-black" : "text-white/70 hover:text-white"}`}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

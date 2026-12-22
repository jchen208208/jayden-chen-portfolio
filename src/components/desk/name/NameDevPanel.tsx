"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { DESIGNS, ENTRANCES, getChoice, replay, setChoice, SERVER_CHOICE, setTagline, subscribe, TAGLINES } from "./devChoice";
import { candidateFor, HI_OBJECTS2, OBJECTS2, type Candidate } from "./objects2";
import type { Picks } from "./scene";
import { PROFILE } from "@/lib/site";

/**
 * Dev only: a panel bottom-left of "/" (over the desk, clear of the name)
 * to try the hero name designs in place —
 * the design (keys 1–5), how it comes in, and a replay (R), which also
 * scrolls back up to the title. The "sub" row sets the lines under the name
 * another way (`desk/tagline/`). On Objects 2, a button for each letter with
 * more than one hover effect on trial switches to its next one — the name's,
 * then the "Hi!"'s under the desk. Portalled to <body>, since the title's own
 * wrapper moves with the scroll and would carry a fixed panel with it.
 * Delete it, and `devChoice.ts`, once a design is picked.
 */

const noop = () => () => {};

const button = (on: boolean) =>
  `rounded-full px-2.5 py-0.5 font-mono text-[11px] transition-colors ${
    on ? "bg-white text-black" : "text-white/60 hover:text-white"
  }`;

/** the name's letters, in the order Objects 2 lists them, and the "Hi!"'s */
const LETTERS = [...PROFILE.name.replace(/ /g, "")];
const HI_LETTERS = [..."Hi!"].map((c) => `Hi ${c}`);

export default function NameDevPanel() {
  const choice = useSyncExternalStore(subscribe, getChoice, () => SERVER_CHOICE);
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea")) return;
      const design = DESIGNS[Number(e.key) - 1];
      if (design) setChoice({ design: design.id });
      else if (e.key === "r" || e.key === "R") again();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!mounted) return null;

  return createPortal(
    <div className="fixed bottom-16 left-3 z-[70] flex flex-col gap-1.5 rounded-lg border border-white/15 bg-black/85 p-2 backdrop-blur">
      <div className="flex items-center gap-1">
        <span className="mr-1 w-12 font-mono text-[9px] uppercase tracking-[0.2em] text-white/35">name</span>
        {DESIGNS.map((d, i) => (
          <button
            key={d.id}
            type="button"
            aria-pressed={choice.design === d.id}
            className={button(choice.design === d.id)}
            onClick={() => setChoice({ design: d.id })}
          >
            <span className="opacity-50">{i + 1}</span> {d.name}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-1">
        <span className="mr-1 w-12 font-mono text-[9px] uppercase tracking-[0.2em] text-white/35">in</span>
        {ENTRANCES.map((e) => (
          <button
            key={e.id}
            type="button"
            aria-pressed={choice.entrance === e.id}
            className={button(choice.entrance === e.id)}
            onClick={() => setChoice({ entrance: e.id })}
          >
            {e.name}
          </button>
        ))}
        <button type="button" className={`${button(false)} ml-auto`} onClick={again}>
          ↻ <span className="opacity-50">R</span>
        </button>
      </div>
      <div className="flex items-center gap-1">
        <span className="mr-1 w-12 font-mono text-[9px] uppercase tracking-[0.2em] text-white/35">sub</span>
        {TAGLINES.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={choice.tagline === t.id}
            className={`${button(choice.tagline === t.id)} whitespace-nowrap`}
            onClick={() => setTagline(t.id)}
          >
            {t.name}
          </button>
        ))}
      </div>
      {choice.design === "objects2" && (
        <div className="flex items-center gap-1">
          <span className="mr-1 w-12 font-mono text-[9px] uppercase tracking-[0.2em] text-white/35">hover</span>
          {flips(OBJECTS2, LETTERS, choice.picks, (picks) => setChoice({ picks }))}
          {flips(HI_OBJECTS2, HI_LETTERS, choice.hiPicks, (hiPicks) => setChoice({ hiPicks }))}
        </div>
      )}
    </div>,
    document.body,
  );
}

/** a button for each letter with more than one candidate on trial, naming the
 *  one it's showing; a click moves it on to the next */
function flips(letters: Candidate[][], labels: string[], picks: Picks, pick: (picks: Picks) => void) {
  return letters.map((list, i) => {
    const now = candidateFor(i, picks[i], letters);
    if (!now || list.length < 2) return null;
    const next = list[(list.indexOf(now) + 1) % list.length];
    return (
      <button
        key={i}
        type="button"
        title={`Switch to ${next.name}`}
        className={`${button(false)} whitespace-nowrap border border-white/15`}
        onClick={() => pick({ ...picks, [i]: next.id })}
      >
        <span className="uppercase opacity-50">{labels[i]}</span> {now.name}
      </button>
    );
  });
}

function again() {
  window.scrollTo({ top: 0, behavior: "instant" });
  replay();
}

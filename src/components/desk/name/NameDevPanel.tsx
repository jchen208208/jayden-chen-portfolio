"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { DESIGNS, ENTRANCES, getChoice, replay, setChoice, SERVER_CHOICE, subscribe } from "./devChoice";
import { candidateFor, HI_OBJECTS2, OBJECTS2, type Candidate } from "./objects2";
import type { Picks } from "./scene";
import { PROFILE } from "@/lib/site";

/**
 * Dev only: a panel bottom-left of "/" (over the desk, clear of the name)
 * to try the hero name designs in place —
 * the design (keys 1–5), how it comes in, and a replay (R), which also
 * scrolls back up to the title. On Objects 2, a button for each letter
 * switches it between its redrawn art and the drawing before, and a row for
 * each with more than one object on trial switches between those — the
 * name's, then the "Hi!"'s under the desk. Portalled to <body>, since the title's own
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
const HI_LETTERS = [..."Hi!"].map((c) => `Hi! ${c}`);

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
      {choice.design === "objects2" && (
        <>
          <div className="flex items-center gap-1">
            <span className="mr-1 w-12 font-mono text-[9px] uppercase tracking-[0.2em] text-white/35">new</span>
            {redrawn(OBJECTS2, LETTERS, choice.picks, (picks) => setChoice({ picks }))}
            <span className="w-2" />
            {redrawn(HI_OBJECTS2, [..."Hi!"], choice.hiPicks, (hiPicks) => setChoice({ hiPicks }))}
            <button type="button" className={`${button(false)} ml-auto`} onClick={() => flipAll(choice)}>
              all
            </button>
          </div>
          {rows(OBJECTS2, LETTERS, choice.picks, (picks) => setChoice({ picks }))}
          {rows(HI_OBJECTS2, HI_LETTERS, choice.hiPicks, (hiPicks) => setChoice({ hiPicks }))}
        </>
      )}
    </div>,
    document.body,
  );
}

/** a candidate's drawing from before the redraw has its id with this after */
const OLD = "-v1";
const isOld = (id: string) => id.endsWith(OLD);
const base = (id: string) => (isOld(id) ? id.slice(0, -OLD.length) : id);

/** a button for each letter: on, it's redrawn; off, the drawing before */
function redrawn(letters: Candidate[][], labels: string[], picks: Picks, pick: (picks: Picks) => void) {
  return letters.map((list, i) => {
    const id = candidateFor(i, picks[i], letters)?.id;
    if (!id) return null;
    const on = !isOld(id);
    return (
      <button
        key={i}
        type="button"
        aria-pressed={on}
        className={button(on)}
        onClick={() => pick({ ...picks, [i]: on ? id + OLD : base(id) })}
      >
        {labels[i]}
      </button>
    );
  });
}

/** every letter redrawn, or if they all are, every one as it was before */
function flipAll({ picks, hiPicks }: { picks: Picks; hiPicks: Picks }) {
  const ids = (letters: Candidate[][], from: Picks) =>
    letters.map((_, i) => candidateFor(i, from[i], letters)?.id ?? "");
  const name = ids(OBJECTS2, picks);
  const hi = ids(HI_OBJECTS2, hiPicks);
  const back = ![...name, ...hi].some(isOld);
  const flip = (list: string[]): Picks => ({ ...list.map((id) => (back ? id + OLD : base(id))) });
  setChoice({ picks: flip(name), hiPicks: flip(hi) });
}

/** a row for each letter with more than one object on trial, switching
 *  between them (in whichever drawing, new or old, it's showing) */
function rows(letters: Candidate[][], labels: string[], picks: Picks, pick: (picks: Picks) => void) {
  return letters.map((list, i) => {
    const objects = list.filter((c) => !isOld(c.id));
    const now = candidateFor(i, picks[i], letters)?.id ?? "";
    return objects.length > 1 ? (
      <div key={i} className="flex items-center gap-1">
        <span className="mr-1 w-12 font-mono text-[9px] uppercase tracking-[0.2em] text-white/35">{labels[i]}</span>
        {objects.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={base(now) === c.id}
            className={button(base(now) === c.id)}
            onClick={() => pick({ ...picks, [i]: isOld(now) ? c.id + OLD : c.id })}
          >
            {c.name}
          </button>
        ))}
      </div>
    ) : null;
  });
}

function again() {
  window.scrollTo({ top: 0, behavior: "instant" });
  replay();
}

"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { DESIGNS, ENTRANCES, getChoice, replay, setChoice, SERVER_CHOICE, subscribe } from "./devChoice";
import { candidateFor, OBJECTS2 } from "./objects2";
import { PROFILE } from "@/lib/site";

/**
 * Dev only: a panel bottom-left of "/" (over the desk, clear of the name)
 * to try the hero name designs in place —
 * the design (keys 1–5), how it comes in, and a replay (R), which also
 * scrolls back up to the title. On Objects 2, a row for each letter with
 * candidates on trial switches between them. Portalled to <body>, since the title's own
 * wrapper moves with the scroll and would carry a fixed panel with it.
 * Delete it, and `devChoice.ts`, once a design is picked.
 */

const noop = () => () => {};

/** the name's letters, in the order Objects 2 lists them */
const LETTERS = [...PROFILE.name.replace(/ /g, "")];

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

  const button = (on: boolean) =>
    `rounded-full px-2.5 py-0.5 font-mono text-[11px] transition-colors ${
      on ? "bg-white text-black" : "text-white/60 hover:text-white"
    }`;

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
      {choice.design === "objects2" &&
        OBJECTS2.map((list, i) =>
          list.length > 1 ? (
            <div key={i} className="flex items-center gap-1">
              <span className="mr-1 w-12 font-mono text-[9px] uppercase tracking-[0.2em] text-white/35">
                {LETTERS[i]}
              </span>
              {list.map((c) => {
                const on = candidateFor(i, choice.picks[i])?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={on}
                    className={button(on)}
                    onClick={() => setChoice({ picks: { ...choice.picks, [i]: c.id } })}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          ) : null,
        )}
    </div>,
    document.body,
  );
}

function again() {
  window.scrollTo({ top: 0, behavior: "instant" });
  replay();
}

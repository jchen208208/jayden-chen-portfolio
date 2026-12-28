"use client";

import { useSyncExternalStore, type ReactNode } from "react";

/**
 * Development only: the buttons along the bottom of a section that switch
 * between its candidates, and what remembers which are on.
 */

/** some choices, each one of its `options`, kept in this browser under `key`.
 *  The first of each is what it starts on */
export function remembered<Options extends Record<string, Record<string, string>>>(key: string, options: Options) {
  type Choice = { [K in keyof Options]: keyof Options[K] & string };
  const names = Object.keys(options) as (keyof Options & string)[];
  const first = Object.fromEntries(names.map((name) => [name, Object.keys(options[name])[0]])) as Choice;
  const heard = new Set<() => void>();
  let choice: Choice | null = null;
  const read = (): Choice => {
    if (choice) return choice;
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "{}");
      choice = Object.fromEntries(names.map((name) => [name, saved[name] in options[name] ? saved[name] : first[name]])) as Choice;
    } catch {
      choice = first;
    }
    return choice;
  };
  return {
    options,
    use: () =>
      useSyncExternalStore(
        (hear) => {
          heard.add(hear);
          return () => void heard.delete(hear);
        },
        read,
        () => first,
      ),
    pick(next: Partial<Choice>) {
      choice = { ...read(), ...next };
      try {
        localStorage.setItem(key, JSON.stringify(choice));
      } catch {}
      heard.forEach((hear) => hear());
    },
  };
}

function Button({ on, onClick, children }: { on?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`pointer-events-auto rounded bg-black/60 px-2 py-1 font-mono text-xs ring-1 ring-inset transition-colors ${
        on ? "text-[var(--glow)] ring-[var(--glow)]" : "text-white/60 ring-white/20 hover:text-white"
      }`}
    >
      {children}
    </button>
  );
}

/** one row of them */
export function Row({ label, options, on, onPick }: { label: string; options: Record<string, string>; on: string; onPick: (id: string) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap justify-center gap-1">
      {Object.entries(options).map(([id, name]) => (
        <Button key={id} on={on === id} onClick={() => onPick(id)}>
          {name}
        </Button>
      ))}
    </div>
  );
}

/** rows of them along the bottom of the window. `again`: a button that plays it
 *  over */
export function Board({ children, again }: { children: ReactNode; again?: () => void }) {
  return (
    <div
      data-board
      // (what's under it closes the section when it's clicked. And clear of the
      // theme buttons)
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      className="pointer-events-none fixed inset-x-[9.5rem] bottom-1.5 z-[70] flex cursor-auto flex-wrap justify-center gap-x-5 gap-y-1"
    >
      {children}
      {again && <Button onClick={again}>↻ Again</Button>}
    </div>
  );
}

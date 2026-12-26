"use client";

import { useSyncExternalStore } from "react";
import { LAYOUTS, type LayoutId } from "../awards/layouts";
import { ROOMS } from "./Room";

/**
 * Development only: which way into the awards, which room they're in, and how
 * they and their story are laid out,
 * switched beside their title and remembered. It goes, with whatever isn't
 * picked, once one of each is.
 */

export const WAY_NAMES = { cup: "The cup", laurels: "The laurels", curtain: "The curtain", frame: "Through the frame", burn: "Film burn" } as const;
export type WayId = keyof typeof WAY_NAMES;
export type Choice = { way: WayId; room: string; awards: LayoutId };

const KEY = "passage-lab-2";
const FIRST: Choice = { way: "laurels", room: "black", awards: "ball" };
let choice: Choice | null = null;
const listeners = new Set<() => void>();

function read(): Choice {
  if (choice) return choice;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    choice = { way: saved.way in WAY_NAMES ? saved.way : FIRST.way, room: saved.room in ROOMS ? saved.room : FIRST.room, awards: saved.awards in LAYOUTS ? saved.awards : FIRST.awards };
  } catch {
    choice = FIRST;
  }
  return choice;
}

function pick(next: Partial<Choice>) {
  choice = { ...read(), ...next };
  try {
    localStorage.setItem(KEY, JSON.stringify(choice));
  } catch {}
  listeners.forEach((heard) => heard());
}

export const useChoice = () =>
  useSyncExternalStore(
    (heard) => {
      listeners.add(heard);
      return () => void listeners.delete(heard);
    },
    read,
    () => FIRST,
  );

function Row({ label, options, on, onPick }: { label: string; options: [id: string, name: string][]; on: string; onPick: (id: string) => void }) {
  return (
    <div role="group" aria-label={label} className="flex justify-end gap-1">
      {options.map(([id, name]) => (
        <button
          key={id}
          type="button"
          aria-pressed={on === id}
          onClick={() => onPick(id)}
          className={`rounded bg-black/60 px-2 py-1 font-mono text-xs ring-1 ring-inset transition-colors ${
            on === id ? "text-[var(--glow)] ring-[var(--glow)]" : "text-white/60 ring-white/20 hover:text-white"
          }`}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

export function PassageLab() {
  const { way, room, awards } = useChoice();
  return (
    <div className="passage-lab">
      <Row label="Way in" options={Object.entries(WAY_NAMES)} on={way} onPick={(id) => pick({ way: id as WayId })} />
      <Row label="Room" options={Object.entries(ROOMS).map(([id, { name }]) => [id, name])} on={room} onPick={(id) => pick({ room: id })} />
      <Row label="Awards" options={Object.entries(LAYOUTS).map(([id, { name }]) => [id, name])} on={awards} onPick={(id) => pick({ awards: id as LayoutId })} />
    </div>
  );
}

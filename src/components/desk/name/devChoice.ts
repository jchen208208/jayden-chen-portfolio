/**
 * Dev only: which hero name design is on show (`NameDevPanel`), kept in
 * `localStorage` so it survives reloads. Delete with the panel once a design
 * is picked.
 */

import type { Design, Entrance, Picks } from "./scene";

export type NameDesign = "squares" | Design;
export type Choice = { design: NameDesign; entrance: Entrance; picks: Picks; take: number };

export const DESIGNS: { id: NameDesign; name: string }[] = [
  { id: "squares", name: "Squares" },
  { id: "objects", name: "Objects" },
  { id: "forest", name: "Forest" },
  { id: "critters", name: "Critters" },
  { id: "objects2", name: "Objects 2" },
];
export const ENTRANCES: { id: Entrance; name: string }[] = [
  { id: "sprout", name: "Sprout" },
  { id: "hop", name: "Hop" },
];

/** what the server draws: the name as it is now */
export const SERVER_CHOICE: Choice = { design: "squares", entrance: "sprout", picks: {}, take: 0 };

const KEY = { design: "name-design", entrance: "name-entrance", picks: "name-picks" } as const;

let state: Choice | null = null;
const listeners = new Set<() => void>();

export function getChoice(): Choice {
  if (!state) {
    const design = localStorage.getItem(KEY.design);
    const entrance = localStorage.getItem(KEY.entrance);
    let picks: Picks = {};
    try {
      picks = JSON.parse(localStorage.getItem(KEY.picks) ?? "{}");
    } catch {}
    state = {
      design: DESIGNS.some((d) => d.id === design) ? (design as NameDesign) : "objects",
      entrance: ENTRANCES.some((e) => e.id === entrance) ? (entrance as Entrance) : "sprout",
      picks,
      take: 0,
    };
  }
  return state;
}

export function setChoice(patch: Partial<Omit<Choice, "take">>) {
  const prev = getChoice();
  state = { ...prev, ...patch, take: prev.take + 1 };
  localStorage.setItem(KEY.design, state.design);
  localStorage.setItem(KEY.entrance, state.entrance);
  localStorage.setItem(KEY.picks, JSON.stringify(state.picks));
  listeners.forEach((l) => l());
}

/** plays the entrance again */
export function replay() {
  const prev = getChoice();
  state = { ...prev, take: prev.take + 1 };
  listeners.forEach((l) => l());
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Dev only: which hero name design is on show (`NameDevPanel`), kept in
 * `localStorage` so it survives reloads. Delete with the panel once a design
 * is picked.
 */

import type { TaglineLayout } from "../tagline/TaglineLayouts";
import type { Design, Entrance, Picks } from "./scene";

export type NameDesign = "squares" | Design;
/** `picks` the name's Objects 2 candidates, `hiPicks` the "Hi!"'s */
export type Choice = {
  design: NameDesign;
  entrance: Entrance;
  picks: Picks;
  hiPicks: Picks;
  /** how the lines under the name are set (`desk/tagline/`) */
  tagline: TaglineLayout;
  take: number;
};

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

export const TAGLINES: { id: TaglineLayout; name: string }[] = [
  { id: "stacked", name: "Stacked" },
  { id: "rules", name: "Rules" },
  { id: "lockup", name: "Lockup" },
  { id: "branch", name: "Branch" },
  { id: "line", name: "One line" },
  { id: "flanks", name: "Flanks" },
  { id: "columns", name: "Columns" },
];

/** what the server draws: the name as it is now */
export const SERVER_CHOICE: Choice = {
  design: "squares",
  entrance: "sprout",
  picks: {},
  hiPicks: {},
  tagline: "stacked",
  take: 0,
};

const KEY = {
  design: "name-design",
  entrance: "name-entrance",
  picks: "name-picks",
  hiPicks: "name-hi-picks",
  tagline: "hero-tagline",
} as const;

let state: Choice | null = null;
const listeners = new Set<() => void>();

export function getChoice(): Choice {
  if (!state) {
    const design = localStorage.getItem(KEY.design);
    const entrance = localStorage.getItem(KEY.entrance);
    const stored = (key: string): Picks => {
      try {
        return JSON.parse(localStorage.getItem(key) ?? "{}");
      } catch {
        return {};
      }
    };
    const picks = stored(KEY.picks);
    const hiPicks = stored(KEY.hiPicks);
    const tagline = localStorage.getItem(KEY.tagline);
    state = {
      design: DESIGNS.some((d) => d.id === design) ? (design as NameDesign) : "objects",
      entrance: ENTRANCES.some((e) => e.id === entrance) ? (entrance as Entrance) : "sprout",
      picks,
      hiPicks,
      tagline: TAGLINES.find((t) => t.id === tagline)?.id ?? "stacked",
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
  localStorage.setItem(KEY.hiPicks, JSON.stringify(state.hiPicks));
  listeners.forEach((l) => l());
}

/** sets the lines under the name another way, leaving the name be */
export function setTagline(tagline: TaglineLayout) {
  state = { ...getChoice(), tagline };
  localStorage.setItem(KEY.tagline, tagline);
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

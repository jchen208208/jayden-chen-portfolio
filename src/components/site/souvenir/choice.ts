"use client";

import { useSyncExternalStore } from "react";
import { KINDS, type Kind } from "@/lib/souvenirs/types";

/**
 * Which of the souvenirs is on, and how many made-up ones it's shown with.
 * In development the switch (`SouvenirSwitch`) or `/?souvenir=ball` picks
 * it; a build gets `LIVE`: nothing, until one's picked. Temporary, along
 * with the rest of them.
 */
const LIVE: Kind | null = null;
export const DEV = process.env.NODE_ENV === "development";

export const LABELS: Record<Kind, string> = {
  note: "Sticky notes",
  part: "Guest board",
  print: "Print shelf",
  commit: "Commit graph",
  ball: "Tennis balls",
  photo: "Photo booth",
};

export const FILLS = ["empty", "few", "full"] as const;
export type Fill = (typeof FILLS)[number];

type Choice = { kind: Kind | null; fill: Fill };
const SERVER: Choice = { kind: LIVE, fill: "empty" };
const KEY = "souvenir-design";
const listeners = new Set<() => void>();
let now: Choice | null = null;

function read(): Choice {
  if (!DEV) return SERVER;
  if (now) return now;
  let saved: Partial<Choice> = {};
  try {
    saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Choice>;
  } catch {}
  const asked = new URLSearchParams(location.search);
  /** the first of `ids` that's one of `of` */
  const one = <T extends string>(of: readonly T[], ...ids: unknown[]) => ids.find((id): id is T => of.some((o) => o === id));
  now = {
    kind: one(KINDS, asked.get("souvenir"), saved.kind) ?? "note",
    fill: one(FILLS, asked.get("fill"), saved.fill) ?? "few",
  };
  return now;
}

export function choose(change: Partial<Choice>) {
  now = { ...read(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(now));
  } catch {}
  listeners.forEach((fn) => fn());
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

export const useChoice = () => useSyncExternalStore(subscribe, read, () => SERVER);

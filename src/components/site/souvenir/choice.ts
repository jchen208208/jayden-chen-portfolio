"use client";

import { useSyncExternalStore } from "react";

/**
 * Which collage is beside the sign-off, how the sign-off's own words are laid
 * out, and how many made-up visitors it's shown with. For now it's only there in development, where the switch
 * (`SouvenirSwitch`) or `/?collage=burst&text=beside&fill=full` picks; a build has
 * nothing, until one's picked and there's somewhere to keep them.
 */
export const DEV = process.env.NODE_ENV === "development";

export const COLLAGES = ["wall", "burst"] as const;
export const TEXTS = ["under", "beside", "line", "stack"] as const;
export const FILLS = ["empty", "few", "full"] as const;
export type Design = (typeof COLLAGES)[number];
export type Text = (typeof TEXTS)[number];
export type Fill = (typeof FILLS)[number];

type Choice = { collage: Design; text: Text; fill: Fill };
const START: Choice = { collage: "wall", text: "under", fill: "few" };
const KEY = "souvenir-collage";
const listeners = new Set<() => void>();
let now: Choice | null = null;

function read(): Choice {
  if (!DEV) return START;
  if (now) return now;
  let saved: Partial<Choice> = {};
  try {
    saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Choice>;
  } catch {}
  const asked = new URLSearchParams(location.search);
  /** the first of `ids` that's one of `of` */
  const one = <T extends string>(of: readonly T[], ...ids: unknown[]) => ids.find((id): id is T => of.some((o) => o === id));
  now = {
    collage: one(COLLAGES, asked.get("collage"), saved.collage) ?? START.collage,
    text: one(TEXTS, asked.get("text"), saved.text) ?? START.text,
    fill: one(FILLS, asked.get("fill"), saved.fill) ?? START.fill,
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

export const useChoice = () => useSyncExternalStore(subscribe, read, () => START);

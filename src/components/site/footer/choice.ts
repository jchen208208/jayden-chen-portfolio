"use client";

import { useSyncExternalStore } from "react";

/**
 * What's at the left end of the footer's shelf. In development the switch
 * (`FooterSwitch`) or `/?left=dome` picks it; a build always gets `LIVE`.
 * Temporary: goes once one's picked, along with the rest of them.
 */
export const LEFTS = [
  { id: "hung", label: "Hanging shelf" },
  { id: "dome", label: "Glass dome" },
] as const;

export type LeftId = (typeof LEFTS)[number]["id"];

const LIVE: LeftId = "dome";
export const DEV = process.env.NODE_ENV === "development";

const KEY = "footer-left";
const listeners = new Set<() => void>();
let now: LeftId | null = null;

const known = (id: string | null) => LEFTS.find((d) => d.id === id)?.id;

function read(): LeftId {
  if (!DEV) return LIVE;
  if (now) return now;
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {}
  now = known(new URLSearchParams(location.search).get("left")) ?? known(saved) ?? LIVE;
  return now;
}

export function choose(id: LeftId) {
  now = id;
  try {
    localStorage.setItem(KEY, id);
  } catch {}
  listeners.forEach((fn) => fn());
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

export const useLeft = () => useSyncExternalStore(subscribe, read, () => LIVE);

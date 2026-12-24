"use client";

import { useSyncExternalStore } from "react";

/**
 * Which of the footer's designs is on. In development the switch
 * (`FooterSwitch`) or `/?footer=lights` picks it; a build always gets `LIVE`.
 * Temporary: goes once one's picked, along with the rest of them.
 */
export const DESIGNS = [
  { id: "capsule", label: "Now" },
  { id: "lights", label: "Lights out" },
  { id: "peek", label: "Peeking" },
  { id: "sign", label: "Holding a sign" },
  { id: "pick", label: "Random pick" },
] as const;

export type DesignId = (typeof DESIGNS)[number]["id"];

const LIVE: DesignId = "capsule";
export const DEV = process.env.NODE_ENV === "development";

const KEY = "footer-design";
const listeners = new Set<() => void>();
let now: DesignId | null = null;

const known = (id: string | null) => DESIGNS.find((d) => d.id === id)?.id;

function read(): DesignId {
  if (!DEV) return LIVE;
  if (now) return now;
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {}
  now = known(new URLSearchParams(location.search).get("footer")) ?? known(saved) ?? LIVE;
  return now;
}

export function choose(id: DesignId) {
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

export const useDesign = () => useSyncExternalStore(subscribe, read, () => LIVE);

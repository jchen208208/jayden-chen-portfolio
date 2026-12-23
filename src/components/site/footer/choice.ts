"use client";

import { useSyncExternalStore } from "react";

/**
 * Which footer the dev board (`FooterBoard`) has on: a scene and a treatment
 * of the words, picked apart. Only in development — a build always gets
 * `LIVE`. Temporary: goes once both are picked.
 */
export const SCENES = [
  { id: "pond", label: "Pond (now)" },
  { id: "machine", label: "Inside the PC" },
  { id: "line", label: "Assembly line" },
  { id: "wiring", label: "Wiring" },
] as const;
export const WORDS = [
  { id: "plain", label: "Plain (now)" },
  { id: "peek", label: "Peek" },
  { id: "prompt", label: "Command line" },
  { id: "big", label: "Big type" },
] as const;

export type SceneId = (typeof SCENES)[number]["id"];
export type WordsId = (typeof WORDS)[number]["id"];
export type Choice = { scene: SceneId; words: WordsId };

const LIVE: Choice = { scene: "pond", words: "plain" };
const FIRST: Choice = { scene: "machine", words: "peek" };
export const DEV = process.env.NODE_ENV === "development";

const KEY = "footer-board";
const listeners = new Set<() => void>();
let now: Choice | null = null;

function read(): Choice {
  if (!DEV) return LIVE;
  if (now) return now;
  now = FIRST;
  try {
    const c = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Choice> | null;
    const scene = SCENES.find((s) => s.id === c?.scene)?.id ?? FIRST.scene;
    const words = WORDS.find((w) => w.id === c?.words)?.id ?? FIRST.words;
    now = { scene, words };
  } catch {}
  return now;
}

export function choose(next: Partial<Choice>) {
  now = { ...read(), ...next };
  try {
    localStorage.setItem(KEY, JSON.stringify(now));
  } catch {}
  listeners.forEach((fn) => fn());
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

export const useFooterChoice = () => useSyncExternalStore(subscribe, read, () => LIVE);

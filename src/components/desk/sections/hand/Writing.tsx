import type { CSSProperties } from "react";
import { drawn, type Drawing } from "./pen";
import "./hand.css";

/**
 * Handwriting: level lines of it, each word a touch over or under the one it's
 * on, and what's `heavy` gone over in highlighter.
 */

export type Written = { text: string; heavy?: boolean };

/** highlighter, as a mask to be stretched over what's gone over: broad strokes
 *  along it that start and stop where they like */
const swipe: Drawing = (pen) => {
  for (const [y, from, to] of [[4.6, 2, 96], [10.4, 3.4, 98], [15.4, 1.6, 94.6]]) pen.line([from + pen.off(1), y], [to + pen.off(1.4), y + pen.off(0.8)], { shake: 0.8, past: 0 });
};
const STROKES = [3, 14, 27, 40].map(
  (seed) =>
    `url("data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 20" preserveAspectRatio="none"><g fill="none" stroke="#000" stroke-width="7" stroke-linecap="round">${drawn(swipe, seed, { ink: "#000", width: 7 }, 18)
        .map(({ d }) => `<path d="${d}"/>`)
        .join("")}</g></svg>`,
    )}")`,
);

/** how far over or under its line each word is, in hundredths of its size */
const lift = (n: number) => Math.round(((Math.sin(n * 12.9898 + 4.7) * 43758.5453) % 1) * 3.4 * 10) / 10;

/** the words as they're gone over or not, one run after another */
function runsOf(words: readonly Written[]) {
  const runs: { heavy: boolean; words: string[]; from: number }[] = [];
  words.forEach(({ text, heavy = false }, i) => {
    const last = runs.at(-1);
    if (last && last.heavy === heavy) last.words.push(text);
    else runs.push({ heavy, words: [text], from: i });
  });
  return runs;
}

/** some words on one line. `seed`: for it not to be the same as the next */
export function Writing({ words, seed = 0 }: { words: readonly Written[]; seed?: number }) {
  return runsOf(words).map(({ heavy, words: run, from }, k, all) => {
    const written = run.map((text, i) => (
      <span key={i}>
        <span className="hand-word" style={{ top: `${lift(seed * 31 + from + i) / 100}em` }}>
          {text}
        </span>
        {i < run.length - 1 && " "}
      </span>
    ));
    return (
      <span key={k}>
        {heavy ? <mark style={{ "--stroke": STROKES[(seed + k) % STROKES.length] } as CSSProperties}>{written}</mark> : written}
        {k < all.length - 1 && " "}
      </span>
    );
  });
}

export const wordsIn = (text: string): Written[] => text.split(" ").map((word) => ({ text: word }));

import type { CSSProperties } from "react";
import { px } from "./Drawn";
import type { Word } from "./story";

/** Some of the story, each of its lines level and starting where it's put, in
 *  type `--letter` wide and `--leading` from one line to the next. */

export type Line = { words: readonly Word[]; x: number; y: number };

/** the words as they're stressed or not: [stressed, words], one after another */
function runsOf(words: readonly Word[]) {
  const runs: [heavy: boolean, text: string][] = [];
  for (const { text, heavy } of words) {
    const last = runs.at(-1);
    if (last?.[0] === heavy) last[1] += ` ${text}`;
    else runs.push([heavy, text]);
  }
  return runs;
}

export function Words({ lines, className = "", style }: { lines: readonly Line[]; className?: string; style?: CSSProperties }) {
  return (
    <p className={`story ${className}`} style={style}>
      {lines.map(({ words, x, y }, i) => (
        <span key={i} className="story-line" style={{ left: px(x), top: px(y) }}>
          {runsOf(words).map(([heavy, text], k, all) => (
            <span key={k}>
              {heavy ? <mark>{text}</mark> : text}
              {k < all.length - 1 || i < lines.length - 1 ? " " : ""}
            </span>
          ))}
        </span>
      ))}
    </p>
  );
}

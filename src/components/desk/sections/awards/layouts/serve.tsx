import type { MouseEvent } from "react";
import { SmallBall } from "../balls";
import type { StoryProps } from ".";

/** the button that serves the ball: the ball itself, waiting, or just the
 *  words where something bigger is it */
export function Serve({ serve, away, still, words, ball = true, className = "" }: StoryProps & { words: string; ball?: boolean; className?: string }) {
  if (still) return null;
  return (
    <button type="button" onClick={serve} className={`serve ${className}`}>
      {ball && (
        <span data-home className="serve-ball" style={away ? { visibility: "hidden" } : undefined}>
          <SmallBall picture={0} />
        </span>
      )}
      <span className="film-hint font-mono text-xs uppercase tracking-wide">▸ {words}</span>
    </button>
  );
}

/** a click on a picture serves too, unless it's to select the words on it */
export const unlessSelecting = (serve: () => void) => (e: MouseEvent) => {
  if (e.detail && !window.getSelection()?.toString()) serve();
};

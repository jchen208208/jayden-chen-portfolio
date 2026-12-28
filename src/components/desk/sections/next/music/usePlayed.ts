import { useCallback, useEffect, useRef } from "react";
import type { MusicPlayer } from "./winding";

/** what's drawn on the stage (`make`), kept told of which song's on */
export function usePlayed(make: (stage: HTMLElement) => MusicPlayer, playing: number | null) {
  const player = useRef<MusicPlayer | null>(null);
  const now = useRef(playing);
  useEffect(() => {
    now.current = playing;
    player.current?.playing(playing);
  }, [playing]);
  return useCallback(
    (stage: HTMLElement) => {
      const made = make(stage);
      player.current = made;
      made.playing(now.current);
      return made;
    },
    [make],
  );
}

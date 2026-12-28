import { useCallback, useEffect, useRef } from "react";
import type { Setting } from "../chain/links";
import { players, type MusicPlayer } from "./music";

/** what's drawn on the stage (`make`), kept told of which song's on */
export function usePlayed(make: (stage: HTMLElement, setting: Setting) => MusicPlayer, playing: number | null) {
  const player = useRef<MusicPlayer | null>(null);
  const now = useRef(playing);
  useEffect(() => {
    now.current = playing;
    player.current?.playing(playing);
  }, [playing]);
  return useCallback(
    (stage: HTMLElement, setting: Setting) => {
      const made = make(stage, setting);
      player.current = made;
      players.set(stage, made);
      made.playing(now.current);
      return made;
    },
    [make],
  );
}

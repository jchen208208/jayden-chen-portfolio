"use client";

import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { Songs } from "./songs";

/** the speaker's songs, and what plays half a minute of one: only ever when it's clicked,
 *  and one at a time. It stops when this goes */
export function useSongs() {
  const songs = useContext(Songs);
  const audio = useRef<HTMLAudioElement | null>(null);
  const on = useRef<number | null>(null);
  const [playing, setPlaying] = useState<number | null>(null);
  useEffect(() => () => audio.current?.pause(), []);
  const play = useCallback(
    (id: number) => {
      const song = songs.find((one) => one.id === id);
      if (!song) return;
      const now = (next: number | null) => setPlaying((on.current = next));
      const player = (audio.current ??= new Audio());
      player.pause();
      if (on.current === id) return now(null);
      player.onended = () => now(null);
      player.src = song.previewUrl;
      now(id);
      player.play().catch(() => on.current === id && now(null));
    },
    [songs],
  );
  return { songs, playing, play };
}

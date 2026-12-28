"use client";

import { useCallback, useRef, type ReactNode } from "react";
import { MUSIC } from "@/lib/site";
import { Pinned } from "../../scroll/Pinned";
import { crate } from "./crateArt";
import { Cover, useSongs } from "./Tracks";
import { usePlayed } from "./usePlayed";

export function RecordCrate({ children }: { children?: ReactNode }) {
  const { songs, playing, play } = useSongs();
  const words = useRef<HTMLDivElement>(null);
  const begin = usePlayed(
    useCallback(
      (stage: HTMLElement) => crate({ songs, sleeves: [...stage.querySelectorAll<HTMLElement>(".crate-sleeve")], words: [...words.current!.children] as HTMLElement[] })(stage),
      [songs],
    ),
    playing,
  );
  if (!songs.length) return null;
  return (
    <Pinned screens={5} begin={begin} label="Music I like" className="next crate">
      {songs.map((song) => (
        <button key={song.id} type="button" onClick={() => play(song.id)} aria-pressed={playing === song.id} aria-label={`${playing === song.id ? "Stop" : "Play"} ${song.title} by ${song.artist}`} className="crate-sleeve next-photo">
          <Cover src={song.artworkUrl} many={150} />
        </button>
      ))}
      <div ref={words} className="crate-words">
        {songs.map((song) => (
          <div key={song.id}>
            <p className="song-title">{song.title}</p>
            <p className="song-artist">{song.artist}</p>
            <button type="button" onClick={() => play(song.id)} className="song-play">
              {playing === song.id ? "■ Stop" : "▶ Play"}
            </button>
          </div>
        ))}
      </div>
      <h3 className="skills-heading next-title">{MUSIC.title}</h3>
      {children}
    </Pinned>
  );
}

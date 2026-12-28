"use client";

import { useCallback, useRef, type ReactNode } from "react";
import { MUSIC } from "@/lib/site";
import { Pinned, goTo } from "../../scroll/Pinned";
import { jukebox, shownAt } from "./jukeboxArt";
import { useSongs } from "./Tracks";
import { usePlayed } from "./usePlayed";

export function Jukebox({ children }: { children?: ReactNode }) {
  const { songs, playing, play } = useSongs();
  const list = useRef<HTMLUListElement>(null);
  const begin = usePlayed(
    useCallback((stage: HTMLElement) => jukebox({ songs, strips: [...list.current!.querySelectorAll("button")] })(stage), [songs]),
    playing,
  );
  if (!songs.length) return null;
  return (
    <Pinned screens={5} begin={begin} label="Music I like" className="next jukebox">
      <h3 className="skills-heading next-title">{MUSIC.title}</h3>
      <ul ref={list} className="juke-strips">
        {songs.map((song, n) => (
          <li key={song.id}>
            <button
              type="button"
              onClick={(e) => {
                // its record's fetched as it's played
                if (playing !== song.id) goTo(e.currentTarget, shownAt(n, songs.length));
                play(song.id);
              }}
              aria-pressed={playing === song.id}
              aria-label={`${playing === song.id ? "Stop" : "Play"} ${song.title} by ${song.artist}`}
            >
              <b>
                {"ABC"[n % 3]}
                {Math.floor(n / 3) + 1}
              </b>
              <span>
                {song.title}
                <i>{song.artist}</i>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {children}
    </Pinned>
  );
}

"use client";

import { useCallback, useRef, type ReactNode } from "react";
import { MUSIC } from "@/lib/site";
import { Writing, wordsIn } from "../../hand/Writing";
import { Pinned } from "../../scroll/Pinned";
import { cassette } from "./cassetteArt";
import { useSongs } from "./Tracks";
import { usePlayed } from "./usePlayed";

export function Cassette({ children }: { children?: ReactNode }) {
  const { songs, playing, play } = useSongs();
  const list = useRef<HTMLOListElement>(null);
  const begin = usePlayed(
    useCallback((stage: HTMLElement) => cassette({ names: [...list.current!.querySelectorAll("button")] })(stage), []),
    playing,
  );
  if (!songs.length) return null;
  return (
    <Pinned screens={3.4} begin={begin} label="Music I like" className="next cassette">
      <div className="tape-label">
        <h3 className="skills-heading">{MUSIC.title}</h3>
        <ol ref={list} className="hand">
          {songs.map((song, n) => (
            <li key={song.id}>
              <button type="button" onClick={() => play(song.id)} aria-pressed={playing === song.id} aria-label={`${playing === song.id ? "Stop" : "Play"} ${song.title} by ${song.artist}`}>
                <Writing words={wordsIn(`${n + 1}. ${song.title}`)} seed={n + 1} />
                <span aria-hidden className="tape-state">
                  {playing === song.id ? "■" : "▶"}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      {children}
    </Pinned>
  );
}

"use client";

import { useCallback, useRef } from "react";
import { MUSIC } from "@/lib/site";
import { Scene } from "../chain/Chain";
import { goTo, type Setting } from "../chain/links";
import { flipping, shownAt } from "./flipping";
import { useSongs } from "./Tracks";
import { usePlayed } from "./usePlayed";
import "./music.css";

/** A crate of records: whichever's in front has its record out, and what it is
 *  beside it. */
export function RecordCrate() {
  const { songs, playing, play, stop } = useSongs();
  const words = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLButtonElement>(null);
  const name = useRef<HTMLHeadingElement>(null);
  const begin = usePlayed(
    useCallback((stage: HTMLElement, { reduced }: Setting) => flipping({ songs, reduced, words: [...words.current!.children] as HTMLElement[], cover: cover.current!, name: name.current!, away: stop })(stage), [songs, stop]),
    playing,
  );
  return (
    <Scene begin={begin} label="Music I like" className="crate">
      <h3 ref={name} className="crate-name skills-heading">
        {MUSIC.title}
      </h3>
      <button ref={cover} type="button" aria-hidden tabIndex={-1} onClick={(e) => play(Number(e.currentTarget.dataset.song))} className="crate-cover" />
      <div ref={words} className="crate-words">
        {songs.map((song, n) => (
          <div key={song.id}>
            <p className="song-title">{song.title}</p>
            <p className="song-artist">{song.artist}</p>
            <button
              type="button"
              // (with nothing moving they're all there, so it's brought to the front)
              onClick={(e) => {
                if (cover.current?.dataset.song !== String(song.id)) goTo(e.currentTarget, shownAt(n, songs.length));
                play(song.id);
              }}
              aria-pressed={playing === song.id}
              aria-label={`${playing === song.id ? "Stop" : "Play"} ${song.title} by ${song.artist}`}
              className="song-play"
            >
              {playing === song.id ? "■ Stop" : "▶ Play"}
            </button>
          </div>
        ))}
      </div>
    </Scene>
  );
}

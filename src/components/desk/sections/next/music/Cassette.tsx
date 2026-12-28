"use client";

import { useCallback, useRef, type CSSProperties } from "react";
import { MUSIC } from "@/lib/site";
import { written } from "../../hand/letters";
import { Writing, wordsIn } from "../../hand/Writing";
import { Scene } from "../chain/Scene";
import { goTo } from "../chain/links";
import { useSongs } from "./useSongs";
import { usePlayed } from "./usePlayed";
import { shownAt, winding } from "./winding";
import "./music.css";

/** A cassette, and the songs on it, written on the paper in its case. */
export function Cassette() {
  const { songs, playing, play } = useSongs();
  const card = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLHeadingElement>(null);
  const begin = usePlayed(
    useCallback((stage: HTMLElement) => winding({ card: card.current!, label: label.current!, songs: [...card.current!.querySelectorAll<HTMLElement>("[data-song]")] })(stage), []),
    playing,
  );
  return (
    <Scene begin={begin} label="Music I like" className="cassette">
      <h3 ref={label} className="tape-label hand">
        <span className="sr-only">{MUSIC.title}</span>
        <span aria-hidden>
          <Writing words={TITLE} seed={2} />
        </span>
      </h3>
      <div ref={card} className="tape-card hand">
        <ol>
          {songs.map((song, n) => (
            <li key={song.id}>
              <button
                type="button"
                data-song={song.id}
                // (it's wound to there first)
                onClick={(e) => {
                  if (playing !== song.id) goTo(e.currentTarget, shownAt(n, songs.length));
                  play(song.id);
                }}
                aria-pressed={playing === song.id}
                aria-label={`${playing === song.id ? "Stop" : "Play"} ${song.title} by ${song.artist}`}
              >
                <span className="tape-song" style={{ "--size": Math.min(16, ROOM / written(song.title)).toFixed(2) } as CSSProperties}>
                  <Writing words={wordsIn(song.title).map((word) => ({ ...word, heavy: true }))} seed={n + 1} />
                </span>
                <span className="tape-artist">{song.artist}</span>
                <span aria-hidden className="tape-state">
                  {playing === song.id ? "■" : "▶"}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </Scene>
  );
}

/** how wide a title can be, in the drawing's own px */
const ROOM = 108;
const TITLE = [{ text: "Music", heavy: true }];

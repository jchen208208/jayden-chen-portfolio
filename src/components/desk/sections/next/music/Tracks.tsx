"use client";

import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { getImageProps } from "next/image";
import { Songs } from "./songs";

/** Development only: the speaker's songs, and their covers, for the music at the
 *  end of About. */

/** the songs, and what plays half a minute of one: only ever when it's clicked,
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
  const stop = useCallback(() => {
    audio.current?.pause();
    setPlaying((on.current = null));
  }, []);
  return { songs, playing, play, stop };
}

/** a cover comes through Next's image optimizer, so nobody's browser asks Apple
 *  for it */
const urlOf = (src: string) => getImageProps({ src, alt: "", width: 256, height: 256 }).props.src;

/** a cover, `many` pixels each way */
export async function pixelsOf(src: string, many: number) {
  const img = new window.Image();
  img.src = urlOf(src);
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = many;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, many, many);
  return new Uint32Array(ctx.getImageData(0, 0, many, many).data.buffer.slice(0));
}

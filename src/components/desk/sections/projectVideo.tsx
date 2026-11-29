"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { Video } from "@/lib/site";

/**
 * A project's demo video on its own page. It's only a picture with a play
 * button until it's clicked: YouTube's player, which is heavy and tracks
 * visitors, isn't loaded before then (and then from its no-cookie address).
 */
export function ProjectVideo({ video, name }: { video: Video; name: string }) {
  const [playing, setPlaying] = useState(false);
  const player = useRef<HTMLIFrameElement>(null);

  // the button that had the focus is gone, so hand it to the player
  useEffect(() => {
    if (playing) player.current?.focus();
  }, [playing]);

  return (
    <div className="proj-figure proj-video">
      {playing ? (
        <iframe
          ref={player}
          src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&rel=0`}
          title={`${name} demo video`}
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen
          // YouTube won't play an embed that doesn't say which site it's on
          referrerPolicy="strict-origin-when-cross-origin"
          className="h-full w-full"
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          aria-label={`Play the ${name} demo video`}
          className="proj-play"
        >
          <Image
            src={video.poster}
            alt=""
            fill
            sizes="(min-width: 768px) 46rem, 100vw"
            className="object-cover"
          />
          <span aria-hidden className="proj-play-mark">
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-1/2">
              <path d="M7 4v16l13-8z" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
}

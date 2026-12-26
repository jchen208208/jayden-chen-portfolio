"use client";

import Image from "next/image";
import { useCallback, useState } from "react";
import { Lightbox } from "@/components/focus/Lightbox";
import type { Poster, ResearchPaper } from "@/lib/research";
import { OutLink } from "./PaperHeader";

/**
 * The workshop poster: a preview in a frame beside the links, which opens the
 * whole poster over the page when clicked (`Lightbox`). It's tall, so it's
 * opened wide enough to read and scrolled, where the other pictures are
 * fitted to the screen (`ZoomButton`).
 */
export function PosterFigure({ paper, poster }: { paper: ResearchPaper; poster: Poster }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <section className="flex flex-col gap-4">
      <h2 className="rs-label">The poster</h2>
      <div className="rs-poster">
        <button
          type="button"
          className="rs-poster-thumb"
          onClick={() => setOpen(true)}
          aria-label="Open the poster full size"
        >
          <Image src={poster.image} alt="" sizes="(min-width: 768px) 18rem, 50vw" className="h-auto w-full" />
          <span className="rs-poster-zoom font-screen" aria-hidden>
            view full size
          </span>
        </button>
        <div className="flex flex-col gap-3">
          <p className="text-base leading-relaxed text-white/80">{poster.caption}</p>
          <p className="rs-venue font-screen uppercase">{paper.venue}</p>
          <p className="flex flex-col gap-2 text-sm uppercase tracking-wide">
            {paper.links.map((l) => (
              <OutLink key={l.href} href={l.href}>
                {l.label} ↗
              </OutLink>
            ))}
          </p>
        </div>
      </div>

      {open && (
        <Lightbox label={`${paper.title}, poster`} onClose={close}>
          <Image
            src={poster.image}
            alt={`The poster for ${paper.title}`}
            sizes="100vw"
            className="lightbox-poster"
            loading="eager"
          />
        </Lightbox>
      )}
    </section>
  );
}

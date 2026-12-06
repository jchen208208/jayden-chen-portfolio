"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Poster, ResearchPaper } from "@/lib/research";
import { OutLink } from "./PaperHeader";

/**
 * The workshop poster: a preview in a frame beside the links, which opens the
 * whole poster over the page when clicked. Esc or a click anywhere closes it
 * again — and only it: its key listener runs first, on `window` in the
 * capture phase, so the page's own Esc (`FocusFrame`, which would close the
 * role's page) never hears it.
 */
export function PosterFigure({ paper, poster }: { paper: ResearchPaper; poster: Poster }) {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const closer = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closer.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    };
    window.addEventListener("keydown", onKey, true);
    const back = opener.current;
    return () => {
      window.removeEventListener("keydown", onKey, true);
      back?.focus({ preventScroll: true });
    };
  }, [open]);

  return (
    <section className="flex flex-col gap-4">
      <h2 className="rs-label">The poster</h2>
      <div className="rs-poster">
        <button
          ref={opener}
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

      {open &&
        createPortal(
          <div
            className="rs-overlay"
            role="dialog"
            aria-modal="true"
            aria-label={`${paper.title}, poster`}
            onClick={() => setOpen(false)}
          >
            <button ref={closer} type="button" className="rs-overlay-close font-screen" onClick={() => setOpen(false)}>
              close · esc
            </button>
            <Image
              src={poster.image}
              alt={`The poster for ${paper.title}`}
              sizes="100vw"
              className="rs-overlay-image"
              priority
            />
          </div>,
          document.body,
        )}
    </section>
  );
}

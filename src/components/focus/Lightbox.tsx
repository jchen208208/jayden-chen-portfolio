"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Something opened over the whole page to be looked at: a picture
 * (`ZoomButton`) or a paper's poster (`PosterFigure`). Esc, the close button
 * or a click anywhere closes it again — and only it: its key listener runs
 * first, on `window` in the capture phase, so the page's own Esc
 * (`FocusFrame`, which would close the page) never hears it. The close button
 * is its only control, so Tab stays there, and focus goes back to whatever
 * opened it.
 */
export function Lightbox({
  label,
  onClose,
  className = "",
  children,
}: {
  label: string;
  onClose: () => void;
  className?: string;
  children: ReactNode;
}) {
  const closer = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const opener = document.activeElement;
    closer.current?.focus({ preventScroll: true });
    return () => {
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" && e.key !== "Tab") return;
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Escape") onClose();
      else closer.current?.focus({ preventScroll: true });
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  return createPortal(
    <div
      className={`lightbox ${className}`}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      onClick={onClose}
    >
      <button ref={closer} type="button" className="lightbox-close font-screen" onClick={onClose}>
        close · esc
      </button>
      {children}
    </div>,
    document.body,
  );
}

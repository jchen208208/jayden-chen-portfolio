"use client";

import { useEffect, useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import { MESSAGE_MAX, NAME_MAX } from "@/lib/souvenirs/types";
import { useScrollLock } from "@/hooks/useScrollLock";

/** how near the window's edges it may come, px */
const EDGE = 12;

/**
 * The form a souvenir's made in, over the spot it'll go in. A real modal
 * `<dialog>`: it's drawn over the whole page wherever it sits in it (the
 * desk's stage clips what's in it, and the footer covers it), keeps the
 * keyboard inside, and closes on Escape or a press outside.
 */
export default function Card({
  over,
  label,
  error,
  onClose,
  onEdit,
  onSend,
  children,
}: {
  over: RefObject<HTMLElement | null>;
  label: string;
  error: string | null;
  onClose: () => void;
  /** something in it's changed, so what was wrong may not be now */
  onEdit: () => void;
  onSend: (form: HTMLFormElement) => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useScrollLock(true);

  useEffect(() => {
    const el = dialog.current!;
    if (!el.open) el.showModal();
    el.querySelector<HTMLElement>("[data-first]")?.focus();
  }, []);
  // its right and bottom edges on the spot's, as far as the window allows;
  // again as it changes size
  useLayoutEffect(() => {
    const el = dialog.current!;
    const place = () => {
      const spot = over.current?.getBoundingClientRect();
      if (!spot) return;
      const [w, h] = [el.offsetWidth, el.offsetHeight];
      el.style.left = `${Math.max(EDGE, Math.min(spot.right, window.innerWidth - EDGE) - w)}px`;
      el.style.top = `${Math.max(EDGE, Math.min(spot.bottom, window.innerHeight - EDGE) - h)}px`;
    };
    place();
    const size = new ResizeObserver(place);
    size.observe(el);
    window.addEventListener("resize", place);
    return () => {
      size.disconnect();
      window.removeEventListener("resize", place);
    };
  }, [over]);

  return (
    <dialog
      ref={dialog}
      aria-label={label}
      className="sv-card"
      data-lenis-prevent=""
      onClose={onClose}
      // the backdrop's part of the dialog; what's in it is in the form
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <form
        className="sv-form speaker-card pixel-corners"
        noValidate
        onInput={onEdit}
        onPointerDown={onEdit}
        onSubmit={(e) => {
          e.preventDefault();
          onSend(e.currentTarget);
        }}
      >
        {children}
        <p role="alert" className="sv-error">
          {error}
        </p>
        <button type="button" aria-label="Close" className="sv-close" onClick={onClose}>
          ×
        </button>
      </form>
    </dialog>
  );
}

/** the two everyone's asked for, and the button that sends it */
export function Fields({ say = "Message", send, busy, first }: { say?: string; send: string; busy: boolean; first?: boolean }) {
  return (
    <>
      <label className="sv-field">
        <span>Name</span>
        <input name="name" maxLength={NAME_MAX} autoComplete="given-name" data-first={first ? "" : undefined} />
      </label>
      <label className="sv-field">
        <span>
          {say} <i>optional</i>
        </span>
        <input name="message" maxLength={MESSAGE_MAX} autoComplete="off" />
      </label>
      <Send busy={busy}>{send}</Send>
    </>
  );
}

export function Send({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <button type="submit" disabled={busy} className="sv-send pixel-corners">
      {children}
    </button>
  );
}

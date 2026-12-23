"use client";

import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { parse, type Kind, type Souvenir } from "@/lib/souvenirs/types";
import Card from "./Card";
import { NoteForm } from "./Note";
import PhotoForm from "./PhotoForm";
import Wall, { LEAVE } from "./wall/Wall";

/** what can be left */
const KINDS: readonly (readonly [Kind, string])[] = [
  ["photo", "Photo"],
  ["note", "Note"],
];
const UNSENT = "That didn't send. Try again?";

/** how long (ms) to wait to hear what's been left before showing the wall
 *  without it */
const PATIENCE = 6000;

/** what's been left, newest first; null until it's known */
function useSouvenirs() {
  const [items, setItems] = useState<Souvenir[] | null>(null);
  useEffect(() => {
    const stop = new AbortController();
    const late = window.setTimeout(() => setItems((all) => all ?? []), PATIENCE);
    fetch("/api/souvenirs", { signal: stop.signal })
      .then((r) => (r.ok ? (r.json() as Promise<Souvenir[]>) : []))
      .catch(() => [])
      .then((all) => {
        if (stop.signal.aborted) return;
        window.clearTimeout(late);
        // with any that's been left while it was asking
        setItems((mine) => [...(mine ?? []), ...all.filter((s) => !mine?.some((m) => m.id === s.id))]);
      });
    return () => {
      stop.abort();
      window.clearTimeout(late);
    };
  }, []);
  return { items, add: (s: Souvenir) => setItems((all) => [s, ...(all ?? [])]) };
}

/**
 * The spot beside the sign-off: the wall, the form it opens, for a photo or
 * a note, and sending off what's made in it.
 */
export default function Spot() {
  const reduced = usePrefersReducedMotion();
  const { items, add } = useSouvenirs();
  const [open, setOpen] = useState(false);
  /** what's being made in it */
  const [making, setMaking] = useState<Kind>("photo");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const box = useRef<HTMLDivElement>(null);

  if (!items) return null;

  const start = () => {
    setError(null);
    setOpen(true);
  };
  const send = async (form: HTMLFormElement) => {
    const f = new FormData(form);
    const draft = parse({ kind: making, name: f.get("name"), message: f.get("message") ?? "", data: f.get("data") ?? "" });
    if (typeof draft === "string") return setError(draft);
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/souvenirs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(draft) });
      const got = (await r.json()) as Souvenir & { error?: string };
      if (!r.ok) return setError(got.error ?? UNSENT);
      setOpen(false);
      add(got);
      setFresh(got.id);
      setSaid(`Thanks, ${got.name}. It's on the stack.`);
    } catch {
      setError(UNSENT);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div ref={box} className="sv-box">
      <Wall items={items} fresh={fresh} played={() => setFresh(null)} reduced={reduced} leave={start} />
      <p aria-live="polite" className="sr-only">
        {said}
      </p>
      {open && (
        <Card over={box} label={LEAVE} error={error} onClose={() => setOpen(false)} onEdit={() => setError(null)} onSend={send}>
          <div role="group" aria-label="What to leave" className="sv-kinds">
            {KINDS.map(([kind, name]) => (
              <button key={kind} type="button" aria-pressed={kind === making} onClick={() => setMaking(kind)}>
                {name}
              </button>
            ))}
          </div>
          {making === "note" ? <NoteForm busy={busy} /> : <PhotoForm busy={busy} />}
          <p className="sv-after">I check each one before it goes up.</p>
        </Card>
      )}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { parse, type Kind, type Souvenir } from "@/lib/souvenirs/types";
import Card from "./Card";
import { DEV, useChoice, type Design, type Fill } from "./choice";
import Burst from "./collage/Burst";
import { LEAVE, type CollageProps } from "./collage/Collage";
import Wall from "./collage/Wall";
import { NoteForm } from "./Note";
import PhotoForm from "./PhotoForm";

const COLLAGE: Record<Design, ComponentType<CollageProps>> = { wall: Wall, burst: Burst };

/** what can be left */
const KINDS: readonly (readonly [Kind, string])[] = [
  ["photo", "Photo"],
  ["note", "Note"],
];
const UNSENT = "That didn't send. Try again?";

/** what's been left, newest first; null until it's known */
function useSouvenirs(fill: Fill) {
  const [kept, setKept] = useState<Souvenir[] | null>(null);
  const [extra, setExtra] = useState<Souvenir[] | null>(null);
  useEffect(() => {
    const stop = new AbortController();
    fetch("/api/souvenirs", { signal: stop.signal })
      .then((r) => (r.ok ? (r.json() as Promise<Souvenir[]>) : []))
      .catch(() => [])
      .then((all) => stop.signal.aborted || setKept(all));
    return () => stop.abort();
  }, []);
  useEffect(() => {
    let gone = false;
    // spelt out, so a build leaves them out altogether
    if (process.env.NODE_ENV === "development") void import("./samples").then(({ samples }) => gone || setExtra(samples(fill, Date.now())));
    return () => {
      gone = true;
    };
  }, [fill]);

  const ready = kept && (!DEV || extra);
  const items = ready ? [...kept, ...(extra ?? [])].sort((a, b) => b.at.localeCompare(a.at)) : null;
  return { items, add: (s: Souvenir) => setKept((all) => [s, ...(all ?? [])]) };
}

/**
 * The spot beside the sign-off: the collage, the form it opens, for a photo or
 * a note, and sending off what's made in it.
 */
export default function Spot() {
  const reduced = usePrefersReducedMotion();
  const { collage, fill } = useChoice();
  const { items, add } = useSouvenirs(fill);
  const [open, setOpen] = useState(false);
  /** what's being made in it */
  const [making, setMaking] = useState<Kind>("photo");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const box = useRef<HTMLDivElement>(null);

  if (!items) return null;
  const On = COLLAGE[collage];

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
      <On items={items} fresh={fresh} played={() => setFresh(null)} reduced={reduced} leave={start} />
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
        </Card>
      )}
    </div>
  );
}

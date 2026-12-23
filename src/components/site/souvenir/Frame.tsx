"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { parse, type Kind, type Souvenir } from "@/lib/souvenirs/types";
import Card from "./Card";
import { DEV, useChoice, type Fill } from "./choice";
import { whenOf } from "./when";

/** what a design's given to show */
export type ShowProps = {
  /** this page's, newest first — or in the order they came, if it `stays` */
  items: Souvenir[];
  /** how many there are before this page's first, in that order */
  before: number;
  /** how many there are on every page */
  total: number;
  /** the id of the one just left, until it's been played in */
  fresh: string | null;
  /** it's been played in */
  played: () => void;
  reduced: boolean;
  /** opens the form, for a design with something to press */
  leave: () => void;
};

export type DesignSpec = {
  kind: Kind;
  /** what the button says */
  leave: string;
  /** how many fit at once */
  per: number;
  /** each keeps the place it was put in, and pages fill up in order; the
   *  rest show the newest first */
  stays?: boolean;
  /** what a page is called, if not by number */
  page?: (n: number) => string;
  Show: ComponentType<ShowProps>;
  /** the form's fields: `name`, `message` and `data`, as `parse` wants them */
  Form: ComponentType<{ busy: boolean }>;
};

/** what's been left, newest first; null until it's known */
function useSouvenirs(kind: Kind, fill: Fill) {
  const [kept, setKept] = useState<Souvenir[] | null>(null);
  const [extra, setExtra] = useState<{ fill: Fill; items: Souvenir[] } | null>(null);
  useEffect(() => {
    const stop = new AbortController();
    fetch(`/api/souvenirs?kind=${kind}`, { signal: stop.signal })
      .then((r) => (r.ok ? (r.json() as Promise<Souvenir[]>) : []))
      .catch(() => [])
      .then((all) => stop.signal.aborted || setKept(all));
    return () => stop.abort();
  }, [kind]);
  useEffect(() => {
    let gone = false;
    // spelt out, so a build leaves them out altogether
    if (process.env.NODE_ENV === "development")
      void import("./samples").then(({ samples }) => gone || setExtra({ fill, items: samples(kind, fill, Date.now()) }));
    return () => {
      gone = true;
    };
  }, [kind, fill]);

  const ready = kept && (!DEV || extra);
  const items = ready ? [...kept, ...(extra?.items ?? [])].sort((a, b) => b.at.localeCompare(a.at)) : null;
  return { items, add: (s: Souvenir) => setKept((all) => [s, ...(all ?? [])]) };
}

/**
 * What every souvenir shares: the spot beside the sign-off with the design's
 * `Show` in it, the button under it that opens the design's `Form`, the way
 * back through older ones, and sending a new one off.
 */
export default function Frame({ kind, leave, per, stays, page: called, Show, Form }: DesignSpec) {
  const { fill } = useChoice();
  const reduced = usePrefersReducedMotion();
  const { items, add } = useSouvenirs(kind, fill);
  /** pages back from the newest */
  const [back, setBack] = useState(0);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const box = useRef<HTMLDivElement>(null);

  if (!items) return null;

  const total = items.length;
  const pages = Math.max(1, Math.ceil(total / per));
  const at = Math.min(back, pages - 1);
  const ordered = stays ? [...items].reverse() : items;
  const before = Number.isFinite(per) ? (stays ? pages - 1 - at : at) * per : 0;
  const shown = ordered.slice(before, before + per);

  const start = () => {
    setError(null);
    setOpen(true);
  };
  const send = async (form: HTMLFormElement) => {
    const f = new FormData(form);
    const draft = parse({ kind, name: f.get("name"), message: f.get("message") ?? "", data: f.get("data") ?? "" });
    if (typeof draft === "string") return setError(draft);
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/souvenirs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(draft) });
      const got = (await r.json()) as Souvenir & { error?: string };
      if (!r.ok) return setError(got.error ?? "That didn't send. Try again?");
      setOpen(false);
      setBack(0);
      add(got);
      setFresh(got.id);
      setSaid(`Thanks, ${got.name}. It's up.`);
    } catch {
      setError("That didn't send. Try again?");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div ref={box} className="sv-box" data-kind={kind}>
      <div className="sv-stage">
        <Show items={shown} before={before} total={total} fresh={fresh} played={() => setFresh(null)} reduced={reduced} leave={start} />
      </div>
      <div className="sv-row">
        <button type="button" className="sv-leave pixel-corners" onClick={start}>
          {leave}
        </button>
        {pages > 1 && (
          <span className="sv-pages">
            <button type="button" aria-label="Older" disabled={at >= pages - 1} onClick={() => setBack(at + 1)}>
              ‹
            </button>
            {called ? called(pages - 1 - at) : `${at + 1}/${pages}`}
            <button type="button" aria-label="Newer" disabled={at <= 0} onClick={() => setBack(at - 1)}>
              ›
            </button>
          </span>
        )}
      </div>
      {/* the same, read out: what's on show is mostly pictures */}
      <ul className="sr-only">
        {shown.slice(0, 40).map((s) => (
          <li key={s.id}>
            {s.name}, {whenOf(s.at)}
            {s.message && `: ${s.message}`}
          </li>
        ))}
      </ul>
      <p aria-live="polite" className="sr-only">
        {said}
      </p>
      {open && (
        <Card over={box} label={leave} error={error} onClose={() => setOpen(false)} onEdit={() => setError(null)} onSend={send}>
          <Form busy={busy} />
        </Card>
      )}
    </div>
  );
}

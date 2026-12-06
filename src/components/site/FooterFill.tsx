"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import FooterBlocks, { FooterScatter } from "./FooterBlocks";
import FooterEqualizer from "./FooterEqualizer";
import FooterWiring from "./FooterWiring";

/**
 * What fills the footer round its text. The keycaps are what the site
 * shows; on the dev server a small board in the bottom-left corner swaps in
 * the ones tried in their place — the same blocks filled with contribution
 * squares instead, an equalizer that
 * moves to the desk speaker, and the room's wiring — so Jayden can pick one.
 * The pick is kept in `localStorage`, and set on the footer as `data-fill`
 * for the CSS that goes with it.
 *
 * The dev check lives in here, a client component: read in the server's
 * `SiteFooter` it would always come out true.
 */

const FILLS = {
  keycaps: "Keycaps",
  squares: "Squares",
  equalizer: "Equalizer",
  wiring: "Wiring",
} as const;
type Fill = keyof typeof FILLS;
const STORE = "footer-fill";
const DEV = process.env.NODE_ENV === "development";

const isFill = (v: string | null): v is Fill => v !== null && v in FILLS;

/** the pick, kept in `localStorage` — the keycaps on the server, off the
 *  dev server, and until something's picked */
const picked = new Set<() => void>();
function subscribe(fn: () => void) {
  picked.add(fn);
  return () => {
    picked.delete(fn);
  };
}
function readFill(): Fill {
  if (!DEV) return "keycaps";
  const saved = localStorage.getItem(STORE);
  return isFill(saved) ? saved : "keycaps";
}
function pick(f: Fill) {
  localStorage.setItem(STORE, f);
  for (const fn of picked) fn();
}

export default function FooterFill() {
  const ref = useRef<HTMLSpanElement>(null);
  const fill = useSyncExternalStore(subscribe, readFill, () => "keycaps" as Fill);

  useEffect(() => {
    const footer = ref.current?.closest("footer");
    if (footer) footer.dataset.fill = fill;
  }, [fill]);

  return (
    <>
      <span ref={ref} hidden />
      {fill === "keycaps" && (
        <>
          <FooterBlocks side="left" />
          <FooterBlocks side="right" />
          <FooterScatter />
        </>
      )}
      {fill === "squares" && (
        <>
          <FooterBlocks side="left" look="squares" />
          <FooterBlocks side="right" look="squares" />
          <FooterScatter look="squares" />
        </>
      )}
      {fill === "equalizer" && <FooterEqualizer />}
      {fill === "wiring" && <FooterWiring />}

      {DEV && (
        <div className="fixed bottom-24 left-3 z-[70] rounded-xl border border-line bg-[#0c0e12]/90 p-2 text-xs text-ink-soft backdrop-blur">
          <p className="px-1 pb-1.5 font-semibold tracking-wide text-ink-faint uppercase">Footer fill · dev</p>
          <div className="flex gap-1">
            {(Object.keys(FILLS) as Fill[]).map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={fill === f}
                onClick={() => pick(f)}
                className="rounded-md px-2 py-1 transition-colors hover:bg-white/10 hover:text-ink aria-pressed:bg-[var(--glow)] aria-pressed:text-black"
              >
                {FILLS[f]}
              </button>
            ))}
          </div>
          {fill === "equalizer" && (
            <p className="max-w-[17rem] px-1 pt-1.5 text-ink-faint">
              Press play on the desk speaker, then scroll down. Already playing? Pause and play once.
            </p>
          )}
          {fill === "wiring" && (
            <p className="max-w-[17rem] px-1 pt-1.5 text-ink-faint">
              Hover Explore, GitHub or Résumé to light a cable.
            </p>
          )}
        </div>
      )}
    </>
  );
}

"use client";

import { useEffect, useRef, useSyncExternalStore, type ComponentType } from "react";
import FooterBlocks, { FooterScatter } from "./FooterBlocks";
import { SPEC as AIRFLOW } from "./footer-fills/art/airflow";
import { SPEC as LIFE } from "./footer-fills/art/life";
import { SPEC as POND_SIDE } from "./footer-fills/art/pondSide";
import { SPEC as POND_TOP } from "./footer-fills/art/pondTop";
import { SPEC as SPARKS } from "./footer-fills/art/sparks";
import Sand from "./footer-fills/Sand";
import SimLayer from "./footer-fills/SimLayer";

/**
 * What fills the footer. The keycaps are what the site shows; on the dev
 * server a small board in the top-left corner swaps in the pixel-art fills
 * on trial in their place (`footer-fills/`) so Jayden can pick one: the
 * falling sand in the gutters (his favourite of the last round); three
 * that never stop moving and run right across the footer, thinning in
 * behind the text the way the keycaps do (`SimLayer`, `art/field`); and the
 * whole bottom of the page as the lotus's pond, from above and side on
 * (`art/pondTop`, `art/pondSide`). The pick is kept in `localStorage`, and
 * set on the footer as `data-fill`.
 *
 * The dev check lives in here, a client component: read in the server's
 * `SiteFooter` it would always come out true.
 */

function Keycaps() {
  return (
    <>
      <FooterBlocks side="left" />
      <FooterBlocks side="right" />
      <FooterScatter />
    </>
  );
}

const Sparks = () => <SimLayer spec={SPARKS} />;
const Life = () => <SimLayer spec={LIFE} />;
const Airflow = () => <SimLayer spec={AIRFLOW} />;
const PondTop = () => <SimLayer spec={POND_TOP} />;
const PondSide = () => <SimLayer spec={POND_SIDE} />;

const FILLS = {
  keycaps: { name: "Keycaps", view: Keycaps, hint: "The live design, for comparison." },
  sand: { name: "Falling sand", view: Sand, hint: "Sweep the pointer through the dunes. Scroll away and back to pour again." },
  sparks: { name: "Sparks", view: Sparks, hint: "A grinder off each edge. Sparks ricochet off the pointer; swipe to fling them." },
  life: { name: "Life", view: Life, hint: "Conway's Game of Life. Move the pointer to draw live cells." },
  airflow: { name: "Airflow", view: Airflow, hint: "The PC's fans. The air parts round the pointer." },
  pondTop: { name: "Pond, above", view: PondTop, hint: "The lotus's pond from overhead. Rest the pointer on the water and the koi come to see." },
  pondSide: { name: "Pond, side", view: PondSide, hint: "The lotus's pond cut through. Rest the pointer in the water for the koi; skim the surface." },
} satisfies Record<string, { name: string; view: ComponentType; hint: string }>;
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
  const View = FILLS[fill].view;

  useEffect(() => {
    const footer = ref.current?.closest("footer");
    if (footer) footer.dataset.fill = fill;
  }, [fill]);

  return (
    <>
      <span ref={ref} hidden />
      <View key={fill} />

      {DEV && (
        <div className="fixed top-3 left-3 z-[70] w-[19rem] rounded-xl border border-line bg-[#0c0e12]/90 p-2 text-xs text-ink-soft backdrop-blur">
          <p className="px-1 pb-1.5 font-semibold tracking-wide text-ink-faint uppercase">Footer fill · dev</p>
          <div className="grid grid-cols-3 gap-1">
            {(Object.keys(FILLS) as Fill[]).map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={fill === f}
                onClick={() => pick(f)}
                className="rounded-md px-1.5 py-1 transition-colors hover:bg-white/10 hover:text-ink aria-pressed:bg-[var(--glow)] aria-pressed:text-black"
              >
                {FILLS[f].name}
              </button>
            ))}
          </div>
          <p className="px-1 pt-1.5 text-ink-faint">{FILLS[fill].hint}</p>
        </div>
      )}
    </>
  );
}

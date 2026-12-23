"use client";

import { choose, DESIGNS, DEV, useDesign } from "./choice";

/** the dev-only panel that swaps the footer's design (`choice.ts`) */
export default function FooterSwitch() {
  const on = useDesign();
  if (!DEV) return null;
  return (
    <div
      role="group"
      aria-label="Footer design"
      data-footer-switch=""
      className="fixed top-3 left-3 z-[80] flex gap-1.5 rounded-lg border border-line bg-card/90 p-2 text-xs"
    >
      {DESIGNS.map((d) => (
        <button
          key={d.id}
          type="button"
          aria-pressed={d.id === on}
          onClick={() => choose(d.id)}
          className="cursor-pointer rounded border border-line px-2 py-0.5 text-ink-soft hover:text-ink aria-pressed:border-[var(--glow)] aria-pressed:text-ink"
        >
          {d.label}
        </button>
      ))}
    </div>
  );
}

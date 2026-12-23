"use client";

import { choose, DEV, SCENES, useFooterChoice, WORDS } from "./choice";

/** one row of the panel: the options, the one that's on ringed in the light */
function Row<T extends string>({
  title,
  options,
  on,
  pick,
}: {
  title: string;
  options: readonly { id: T; label: string }[];
  on: T;
  pick: (id: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="w-20 text-ink-soft">{title}</span>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={o.id === on}
          onClick={() => pick(o.id)}
          className="cursor-pointer rounded border border-line px-2 py-0.5 text-ink-soft hover:text-ink aria-pressed:border-[var(--glow)] aria-pressed:text-ink"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** the dev-only panel that swaps the footer's scene and words (`choice.ts`) */
export default function FooterBoard() {
  const choice = useFooterChoice();
  if (!DEV) return null;
  return (
    <div
      data-footer-board=""
      className="fixed top-3 left-3 z-[80] space-y-1.5 rounded-lg border border-line bg-card/90 p-2.5 text-xs"
    >
      <Row title="Background" options={SCENES} on={choice.scene} pick={(scene) => choose({ scene })} />
      <Row title="Text" options={WORDS} on={choice.words} pick={(words) => choose({ words })} />
    </div>
  );
}

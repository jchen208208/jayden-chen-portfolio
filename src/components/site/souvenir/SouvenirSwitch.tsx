"use client";

import { createPortal } from "react-dom";
import { KINDS } from "@/lib/souvenirs/types";
import { choose, FILLS, KIND_NAMES, useChoice } from "./choice";

const BUTTON =
  "cursor-pointer rounded border border-line px-2 py-0.5 text-ink-soft hover:text-ink aria-pressed:border-[var(--glow)] aria-pressed:text-ink";

function Row<T extends string>({ name, of, names, now, pick }: { name: string; of: readonly T[]; names: Record<T, string>; now: T | null; pick: (id: T) => void }) {
  return (
    <div role="group" aria-label={name} className="flex gap-1.5">
      {of.map((id) => (
        <button key={id} type="button" data-pick={id} aria-pressed={id === now} onClick={() => pick(id)} className={BUTTON}>
          {names[id]}
        </button>
      ))}
    </div>
  );
}

/** the dev-only panel that swaps the souvenir, and how it's shown
 *  (`choice.ts`). On the body: the sign-off it'd be in moves as it's scrolled
 *  to, and would take it along. */
export default function SouvenirSwitch() {
  const { kind, fill } = useChoice();
  return createPortal(
    <div data-souvenir-switch="" className="fixed top-3 left-3 z-[80] flex flex-col gap-1.5 rounded-lg border border-line bg-card/90 p-2 text-xs">
      <Row name="Souvenir" of={KINDS} names={KIND_NAMES} now={kind} pick={(id) => choose({ kind: id })} />
      <Row name="Made-up visitors" of={FILLS} names={{ empty: "Empty", few: "Few", full: "Full" }} now={fill} pick={(id) => choose({ fill: id })} />
    </div>,
    document.body,
  );
}

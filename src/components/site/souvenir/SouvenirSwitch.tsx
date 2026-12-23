"use client";

import { createPortal } from "react-dom";
import { choose, COLLAGES, FILLS, TEXTS, useChoice } from "./choice";

const BUTTON =
  "cursor-pointer rounded border border-line px-2 py-0.5 text-ink-soft hover:text-ink aria-pressed:border-[var(--glow)] aria-pressed:text-ink";

function Row<T extends string>({ name, of, names, now, pick }: { name: string; of: readonly T[]; names: Record<T, string>; now: T; pick: (id: T) => void }) {
  return (
    <div role="group" aria-label={name} className="flex items-center gap-1.5">
      <span className="w-14">{name}</span>
      {of.map((id) => (
        <button key={id} type="button" data-pick={id} aria-pressed={id === now} onClick={() => pick(id)} className={BUTTON}>
          {names[id]}
        </button>
      ))}
    </div>
  );
}

/** the dev-only panel that swaps the collage, and how it's shown
 *  (`choice.ts`). On the body: the sign-off it'd be in moves as it's scrolled
 *  to, and would take it along. */
export default function SouvenirSwitch() {
  const { collage, text, fill } = useChoice();
  return createPortal(
    <div data-souvenir-switch="" className="fixed top-3 left-3 z-[80] flex flex-col gap-1.5 rounded-lg border border-line bg-card/90 p-2 text-xs text-ink-soft">
      <Row name="Collage" of={COLLAGES} names={{ wall: "The wall", burst: "Burst" }} now={collage} pick={(id) => choose({ collage: id })} />
      <Row name="Text" of={TEXTS} names={{ under: "1: under", beside: "2: beside, two lines", line: "3: beside, one line", stack: "4: all beside" }} now={text} pick={(id) => choose({ text: id })} />
      <Row name="Visitors" of={FILLS} names={{ empty: "None", few: "Few", full: "Lots" }} now={fill} pick={(id) => choose({ fill: id })} />
    </div>,
    document.body,
  );
}

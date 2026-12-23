"use client";

import { createPortal } from "react-dom";
import { KINDS } from "@/lib/souvenirs/types";
import { choose, FILLS, LABELS, useChoice } from "./choice";

const BUTTON =
  "cursor-pointer rounded border border-line px-2 py-0.5 text-ink-soft hover:text-ink aria-pressed:border-[var(--glow)] aria-pressed:text-ink";

/** the dev-only panel that swaps the souvenir, and how full it is
 *  (`choice.ts`). On the body: the sign-off it'd be in moves as it's scrolled
 *  to, and would take it along. */
export default function SouvenirSwitch() {
  const { kind, fill } = useChoice();
  return createPortal(
    <div
      role="group"
      aria-label="Souvenir design"
      data-souvenir-switch=""
      className="fixed top-3 left-3 z-[80] flex flex-col gap-1.5 rounded-lg border border-line bg-card/90 p-2 text-xs"
    >
      <div className="flex gap-1.5">
        {KINDS.map((k) => (
          <button key={k} type="button" aria-pressed={k === kind} onClick={() => choose({ kind: k })} className={BUTTON}>
            {LABELS[k]}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-1.5">
        {FILLS.map((f) => (
          <button key={f} type="button" aria-pressed={f === fill} onClick={() => choose({ fill: f })} className={`${BUTTON} capitalize`}>
            {f}
          </button>
        ))}
        <span className="ml-1 text-ink-faint">made-up visitors</span>
      </div>
    </div>,
    document.body,
  );
}

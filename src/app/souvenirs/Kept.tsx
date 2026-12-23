"use client";

import dynamic from "next/dynamic";
import type { CSSProperties } from "react";
import Note from "@/components/site/souvenir/Note";
import { Print } from "@/components/site/souvenir/Stack";
import { whenOf } from "@/components/site/souvenir/when";
import type { Kept as One } from "@/lib/souvenirs/types";
import { letUp, remove } from "./actions";

const BUTTON = "cursor-pointer rounded px-3 py-1.5 text-sm font-semibold";

function Group({ title, none, of }: { title: string; none: string; of: One[] }) {
  return (
    <section className="mb-12">
      <h2 className="mb-5 font-title text-xl font-semibold text-ink">
        {title} ({of.length})
      </h2>
      {!of.length && <p>{none}</p>}
      <ul className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {of.map((s) => (
          <li key={s.id} className="flex items-start gap-4">
            {/* what's written on them is in their own ink, not the page's */}
            <div className="shrink-0" style={{ "--ink": "#26262b" } as CSSProperties}>
              {s.kind === "note" ? <Note of={s} /> : <Print of={s} />}
            </div>
            <div className="min-w-0 space-y-2 text-sm">
              <p className="font-semibold break-words text-ink">{s.name}</p>
              <p>{whenOf(s.at)}</p>
              {s.message && <p className="break-words">{s.message}</p>}
              <div className="flex gap-2 pt-1">
                {!s.up && (
                  <form action={letUp.bind(null, s.id)}>
                    <button type="submit" className={`${BUTTON} bg-[var(--glow)] text-[#17171b] hover:bg-[var(--glow-pale)]`}>
                      Approve
                    </button>
                  </form>
                )}
                <form action={remove.bind(null, s.id)} onSubmit={(e) => window.confirm(`Delete what ${s.name} left? It can't be undone.`) || e.preventDefault()}>
                  <button type="submit" className={`${BUTTON} border border-line hover:text-ink`}>
                    Delete
                  </button>
                </form>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function List({ all }: { all: One[] }) {
  return (
    <>
      <Group title="Waiting for you" none="Nothing's waiting." of={all.filter((s) => !s.up)} />
      <Group title="On the site" none="Nothing's up yet." of={all.filter((s) => s.up)} />
    </>
  );
}

/** only in the browser: its dates are Jayden's, not the server's */
export default dynamic(() => Promise.resolve(List), { ssr: false });

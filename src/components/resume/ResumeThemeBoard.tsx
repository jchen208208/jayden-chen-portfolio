"use client";

import { useEffect, useState } from "react";
import ResumeBody from "./ResumeBody";
import type { ResumeTheme } from "./theme";
import { GROVE } from "./themes/grove";
import { MYCELIUM } from "./themes/mycelium";
import { OVERGROWN } from "./themes/overgrown";
import { PLANTERS } from "./themes/planters";
import { POND } from "./themes/pond";
import { TRAILHEAD } from "./themes/trailhead";

/**
 * Dev only (`/dev/resume-themes`): the résumé page as it is now, and in each
 * theme on trial, a tab apiece. Keys 1–7 switch tabs; `?t=<id>` keeps the
 * choice across reloads. The theme bar still floats bottom-right, so each can
 * be seen in every light.
 */

const THEMES: readonly ResumeTheme[] = [OVERGROWN, GROVE, MYCELIUM, TRAILHEAD, POND, PLANTERS];
const TABS = [{ id: "current", name: "Current" }, ...THEMES] as const;

export default function ResumeThemeBoard({ initial }: { initial?: string }) {
  const [id, setId] = useState(() => (TABS.some((t) => t.id === initial) ? initial! : "current"));
  const theme = THEMES.find((t) => t.id === id);

  useEffect(() => {
    window.history.replaceState(null, "", `?t=${id}`);
  }, [id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea")) return;
      const tab = TABS[Number(e.key) - 1];
      if (tab) setId(tab.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <nav
        aria-label="Résumé themes"
        className="fixed inset-x-0 top-0 z-50 flex flex-wrap items-center justify-center gap-1 border-b border-line bg-black/85 px-3 py-2 backdrop-blur"
      >
        <span className="mr-2 font-mono text-[10px] uppercase tracking-[0.25em] text-ink-faint">dev · résumé themes</span>
        {TABS.map((t, i) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setId(t.id)}
            aria-pressed={t.id === id}
            className={`rounded-full px-3 py-1 font-mono text-xs transition-colors ${
              t.id === id ? "bg-white text-black" : "text-ink-soft hover:text-ink"
            }`}
          >
            <span className="opacity-50">{i + 1}</span> {t.name}
          </button>
        ))}
      </nav>
      {/* keyed, so each theme starts fresh rather than morphing out of the last */}
      <ResumeBody key={id} theme={theme} />
    </>
  );
}

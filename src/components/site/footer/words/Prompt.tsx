"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FocusEvent, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { PROFILE, SECTION_ORDER, SECTIONS } from "@/lib/site";
import { Icon } from "../../icons";
import { complete, run } from "./promptCommands";
import "./prompt.css";

/** a letter of a link's command, every so many ms */
const KEY_MS = 32;

const LINK =
  "rounded-sm text-ink underline decoration-line decoration-2 underline-offset-4 transition-colors hover:text-[var(--glow-pale)] hover:decoration-[var(--glow)] focus-visible:text-[var(--glow-pale)] focus-visible:decoration-[var(--glow)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--glow)]";

function Sign() {
  return (
    <span aria-hidden className="mr-[1ch] text-[var(--glow)]">
      $
    </span>
  );
}

/** a command that's already been run, over its output */
function Ran({ command, children }: { command: string; children: ReactNode }) {
  return (
    <div>
      <p>
        <Sign />
        {command}
      </p>
      {children}
    </div>
  );
}

/**
 * The footer's words as a shell session (his own shell's a project of his):
 * three commands already run, so everything's there to read and click without
 * typing, and under them a live prompt. Pointing at a link types the command
 * that would go there; the prompt takes the same commands for real
 * (`promptCommands.ts`). The output keeps a fixed height, so the footer never
 * moves.
 */
export default function Prompt() {
  const router = useRouter();
  const reduced = usePrefersReducedMotion();
  const [value, setValue] = useState("");
  const [caret, setCaret] = useState(0);
  const [last, setLast] = useState("");
  const [out, setOut] = useState<string | null>(null);
  // the command of the link under the pointer, or else holding the focus
  const [hover, setHover] = useState("");
  const [focus, setFocus] = useState("");
  // …but not while someone's at the prompt itself: it's theirs to type in
  const [typing, setTyping] = useState(false);
  const preview = typing ? "" : hover || focus;
  const [typed, setTyped] = useState({ of: "", n: 0 });

  useEffect(() => {
    if (!preview || reduced) return;
    let n = 0;
    const timer = setInterval(() => {
      setTyped({ of: preview, n: ++n });
      if (n >= preview.length) clearInterval(timer);
    }, KEY_MS);
    return () => {
      clearInterval(timer);
      // so pointing at the same link again starts from its first letter
      setTyped({ of: "", n: 0 });
    };
  }, [preview, reduced]);

  // a preview never writes over what's been typed by hand
  const ghost = value ? "" : reduced ? preview : typed.of === preview ? preview.slice(0, typed.n) : "";

  /** what a link needs so the prompt answers to it */
  const answers = (id: string, command: string) => ({
    "data-link": id,
    onPointerEnter: () => setHover(command),
    onPointerLeave: () => setHover(""),
    // a click leaves the focus behind too, which shouldn't keep it there
    onFocus: (e: FocusEvent) => e.currentTarget.matches(":focus-visible") && setFocus(command),
    onBlur: () => setFocus(""),
  });

  const put = (next: string) => {
    setValue(next);
    setCaret(next.length);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const { out, go } = run(value);
    if (value.trim()) setLast(value);
    setOut(out);
    put("");
    if (go?.kind === "page") router.push(go.href);
    else if (go?.kind === "tab") window.open(go.href, "_blank", "noopener,noreferrer");
    else if (go) window.location.assign(go.href);
  };

  const keys = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Tab" && !e.shiftKey) {
      const next = complete(value);
      if (next === null) return;
      e.preventDefault();
      put(next);
    } else if (e.key === "ArrowUp" && last) {
      e.preventDefault();
      put(last);
    }
  };

  const external = (id: "github" | "linkedin", label: string) => (
    <a href={PROFILE[id]} target="_blank" rel="noreferrer" className={LINK} {...answers(id, `open ${id}`)}>
      {label}
      <Icon name="openInNew" size={13} className="ml-0.5 inline align-[-0.05em] opacity-70" />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );

  return (
    // room under the prompt, for what the scene has along the page's foot
    <div className="pb-7 font-screen text-[22px] leading-6 text-ink-soft">
      <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-4">
        <Ran command="whoami">
          <p className="text-[34px] leading-8 text-ink">{PROFILE.name}</p>
          <p className="max-w-[31ch]">
            {PROFILE.program} at the {PROFILE.school}
          </p>
        </Ran>

        <Ran command="ls">
          <nav aria-label="Footer">
            <ul className="grid grid-cols-[auto_auto] justify-start gap-x-[3ch]">
              {SECTION_ORDER.map((id) => (
                <li key={id}>
                  <Link href={SECTIONS[id].route} className={LINK} {...answers(id, `cd ${id}`)}>
                    <span className="lowercase">{SECTIONS[id].deskLabel}</span>
                    <span aria-hidden>/</span>
                  </Link>
                </li>
              ))}
            </ul>
            <ul className="flex gap-x-[3ch]">
              <li>{external("github", "GitHub")}</li>
              <li>{external("linkedin", "LinkedIn")}</li>
              <li>
                <Link href={PROFILE.resume} className={LINK} {...answers("resume", "open resume")}>
                  Résumé
                </Link>
              </li>
            </ul>
          </nav>
        </Ran>

        <Ran command="cat contact.txt">
          <p className="max-w-[32ch]">Got a role, a project or a question? Get in touch.</p>
          <p>
            <a href={`mailto:${PROFILE.email}`} className={LINK} {...answers("email", "mail jayden")}>
              {PROFILE.email}
            </a>
          </p>
        </Ran>
      </div>

      <div data-box="" className="mt-4 max-w-2xl">
        <form onSubmit={submit} className="flex border-b border-transparent focus-within:border-[var(--glow)]/60">
          <label htmlFor="footer-prompt" className="sr-only">
            Command line. Type help for the list of commands.
          </label>
          <Sign />
          <span className="relative min-w-0 flex-1">
            <input
              id="footer-prompt"
              type="text"
              value={value}
              maxLength={40}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
              onChange={(e) => {
                setValue(e.target.value);
                setCaret(e.target.selectionStart ?? e.target.value.length);
              }}
              onSelect={(e) => setCaret(e.currentTarget.selectionStart ?? 0)}
              onKeyDown={keys}
              onFocus={() => setTyping(true)}
              onBlur={() => setTyping(false)}
              // the block below is the cursor, so the thin one is hidden
              className="block w-full bg-transparent p-0 leading-6 text-ink caret-transparent outline-none"
            />
            <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 whitespace-pre text-ink">
              {ghost}
            </span>
            <span
              aria-hidden
              className="prompt-cursor pointer-events-none absolute top-0.5 h-5 w-[1ch] bg-[var(--glow)] mix-blend-difference"
              style={{ left: `${value ? caret : ghost.length}ch` }}
            />
          </span>
        </form>
        {/* one line, whatever's in it: every answer fits */}
        <div aria-live="polite" className="mt-1 h-6 overflow-hidden whitespace-nowrap">
          {out ?? "it works, too: type help"}
        </div>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { PROFILE, SECTION_ORDER, SECTIONS } from "@/lib/site";
import { Icon } from "../../../icons";

/** `twin`: this is the lit copy (`Wall`), so nothing in it may claim a name
 *  the real one has */
export type WordsProps = { twin: boolean; said: string; onCopy: () => void };

function List({ title, twin, children }: { title: string; twin: boolean; children: ReactNode }) {
  const id = `footer-${title.toLowerCase()}`;
  return (
    <nav aria-labelledby={twin ? undefined : id}>
      <h2 id={twin ? undefined : id} className="ll-title">
        {title}
      </h2>
      {children}
    </nav>
  );
}

function Out({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="ll-link">
      {children}
      <Icon name="openInNew" size={13} className="ml-1.5 inline align-[-0.05em] opacity-70" />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

export function Who() {
  return (
    <>
      <p className="ll-name">{PROFILE.name}</p>
      <p className="ll-study">
        {PROFILE.program} at the
        <br />
        University of Waterloo
      </p>
    </>
  );
}

export function Explore({ twin }: WordsProps) {
  return (
    <List title="Explore" twin={twin}>
      <ul className="ll-links">
        {SECTION_ORDER.map((id) => (
          <li key={id}>
            <Link href={SECTIONS[id].route} className="ll-link">
              {SECTIONS[id].deskLabel}
            </Link>
          </li>
        ))}
      </ul>
    </List>
  );
}

export function Elsewhere({ twin }: WordsProps) {
  return (
    <List title="Elsewhere" twin={twin}>
      <ul className="ll-links">
        <li>
          <Out href={PROFILE.github}>GitHub</Out>
        </li>
        <li>
          <Out href={PROFILE.linkedin}>LinkedIn</Out>
        </li>
        <li>
          <Link href={PROFILE.resume} className="ll-link">
            Résumé
          </Link>
        </li>
      </ul>
    </List>
  );
}

export function Contact({ twin, said, onCopy }: WordsProps) {
  return (
    <List title="Contact" twin={twin}>
      <p className="ll-ask">Got a role or a question?</p>
      <a href={`mailto:${PROFILE.email}`} className="ll-link ll-mail">
        {PROFILE.email}
      </a>
      {/* it says it's done on the button: there's someone standing beside it */}
      <button type="button" onClick={onCopy} className="ll-copy">
        <span aria-live={twin ? undefined : "polite"}>{said || "Copy email"}</span>
      </button>
    </List>
  );
}

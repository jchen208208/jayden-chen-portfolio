import type { ReactNode } from "react";
import type { ResearchPaper } from "@/lib/research";

/** a link out of the page: always a new tab, PDFs included (`CardLink`
 *  only opens a new tab for another site) */
export function OutLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="underline decoration-white/30 underline-offset-4 transition-colors hover:decoration-white"
    >
      {children}
    </a>
  );
}

/**
 * The paper behind the role: its title, the authors (the user picked out in
 * the theme's light, * for corresponding), their affiliations, the venue in
 * the desk screens' face, and links to the PDFs and the code.
 */
export function PaperHeader({ paper }: { paper: ResearchPaper }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="rs-label">The paper</h2>
      <p className="font-title text-[clamp(1.45rem,3.4vw,2.1rem)] leading-[1.15] text-white">
        {paper.title}
      </p>

      <p className="text-base leading-relaxed text-white/75">
        {paper.authors.map((a, i) => (
          <span key={a.name}>
            <span className={a.me ? "rs-me" : undefined}>{a.name}</span>
            <sup className="rs-mark">
              {a.marks}
              {a.corresponding && "*"}
            </sup>
            {i < paper.authors.length - 1 && ", "}
          </span>
        ))}
      </p>
      <p className="text-xs leading-relaxed text-white/45">
        {paper.affiliations.map((f) => (
          <span key={f.mark} className="mr-3 inline-block">
            <sup className="rs-mark">{f.mark}</sup>
            {f.name}
          </span>
        ))}
        {(paper.footnotes ?? ["* corresponding author"]).map((n) => (
          <span key={n} className="mr-3 inline-block">
            {n}
          </span>
        ))}
      </p>

      <div className="flex flex-col gap-1">
        <p className="rs-venue font-screen uppercase">{paper.venue}</p>
        {paper.venueFull && <p className="text-xs text-white/50">{paper.venueFull}</p>}
      </div>

      <p className="flex flex-wrap gap-x-5 gap-y-2 text-sm uppercase tracking-wide">
        {paper.links.map((l) => (
          <OutLink key={l.href} href={l.href}>
            {l.label} ↗
          </OutLink>
        ))}
      </p>
    </section>
  );
}

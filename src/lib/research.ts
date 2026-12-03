import type { StaticImageData } from "next/image";
import type { Figure } from "@/lib/site";

/**
 * A research role's paper, for the sections its page (`/experience/{slug}`)
 * shows after "What I did" (`sections/research/`). FinDVer's is in
 * `findver.ts`.
 */

export type Author = {
  name: string;
  /** the affiliation numbers, as printed after the name */
  marks: string;
  corresponding?: boolean;
  /** the user, picked out in the theme's light */
  me?: boolean;
};

/** a big figure in the headline band: it spins in like the desk screens'
 *  names. `value` is what lands; `label` says what it is, `note` qualifies it */
export type HeadlineFigure = { value: string; label: string; note: string };

export type ResearchPaper = {
  title: string;
  authors: Author[];
  affiliations: { mark: string; name: string }[];
  /** short, for the venue line: NEURIPS 2026 · ODI WORKSHOP · … */
  venue: string;
  /** the workshop's full name */
  venueFull: string;
  links: { label: string; href: string }[];
  lede: string;
  headline: HeadlineFigure[];
  benchmark: {
    text: string;
    types: { code: string; name: string }[];
    example: { claim: string; highlight: string; answer: "REFUTED" | "ENTAILED"; why: string };
  };
  /** the paper's own figures, shown like a project's build */
  figures: Figure[];
  /** what's next, in one sentence: the last bullet under "What I did" */
  next: string;
  /** the work, as lines of a run log */
  milestones: { date: string; what: string; result: string }[];
  poster: { image: StaticImageData; pdf: string; caption: string };
};

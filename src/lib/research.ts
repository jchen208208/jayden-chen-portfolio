import type { StaticImageData } from "next/image";
import type { Figure } from "@/lib/site";

/**
 * A research role's paper, for the sections its page (`/experience/{slug}`)
 * shows after "What I did" (`sections/research/`). FinDVer's is in
 * `findver.ts`, C3M's in `c3m.ts`. A section whose field is left out isn't
 * shown.
 */

export type Author = {
  name: string;
  /** the affiliation numbers, as printed after the name, with any of the
   *  paper's own symbols (`1*`, `1†`) when it has `footnotes` */
  marks: string;
  /** adds `*`, for a paper that keeps the site's own `* corresponding author` */
  corresponding?: boolean;
  /** the user, picked out in the theme's light */
  me?: boolean;
};

/** a big figure in the headline band: it spins in like the desk screens'
 *  names. `value` is what lands; `label` says what it is, `note` qualifies it */
export type HeadlineFigure = { value: string; label: string; note: string };

export type Poster = { image: StaticImageData; pdf: string; caption: string };

export type ResearchPaper = {
  title: string;
  authors: Author[];
  affiliations: { mark: string; name: string }[];
  /** the notes under the affiliations, for the symbols in `marks`; without
   *  them it's `* corresponding author` */
  footnotes?: string[];
  /** short, for the venue line: NEURIPS 2026 · ODI WORKSHOP · … */
  venue: string;
  /** the workshop's full name */
  venueFull?: string;
  links: { label: string; href: string }[];
  lede: string;
  headline: HeadlineFigure[];
  /** how the method works, in a few plain paragraphs */
  method?: string[];
  benchmark?: {
    text: string;
    types: { code: string; name: string }[];
    example?: { claim: string; highlight: string; answer: "REFUTED" | "ENTAILED"; why: string };
  };
  /** the paper's own figures, shown like a project's build */
  figures: Figure[];
  /** what's next, in one sentence: the last bullet under "What I did" */
  next?: string;
  /** the work, as lines of a run log */
  milestones?: { date: string; what: string; result: string }[];
  poster?: Poster;
};

import type { StaticImageData } from "next/image";

/**
 * A research role's paper, for the sections its page (`/experience/{slug}`)
 * shows between the lead and "What I did" (`sections/research/`). FinDVer's
 * is in `findver.ts`.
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

/** one system in the results: accuracy overall and by claim type, and how
 *  much of the benchmark it sends to the cloud */
export type ResultRow = {
  system: string;
  all: number;
  ie: number;
  math: number;
  know: number;
  /** % of claims sent to the cloud */
  toCloud: number;
  /** the paper's own system, picked out in the light */
  ours?: boolean;
  /** against cloud only (McNemar), where the paper gives one */
  p?: string;
};

/** a routing rule's measured worth: accuracy on the claims it acts on,
 *  keeping the local answer against asking the cloud */
export type RuleRow = {
  rule: string;
  to: "cloud" | "local";
  claims: number;
  local: string;
  cloud: string;
  gain: string;
};

/* ── the pipeline, for "How it works" ──────────────────────────────────────── */

export type FlowNodeId =
  | "claim"
  | "filing"
  | "bm25"
  | "trigger"
  | "q3b"
  | "q7b"
  | "router"
  | "disagree"
  | "agree"
  | "cloud"
  | "verdict";

/** a step of the pipeline, placed on a 1200 × 520 board (its centre) */
export type FlowNode = {
  id: FlowNodeId;
  label: string;
  sub?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** where it runs: on the device, in the cloud, or neither (the inputs and
   *  the verdict) */
  where: "device" | "cloud" | "io";
};

/** a wire between two steps, as its corner points on the board */
export type FlowEdge = {
  id: string;
  from: FlowNodeId;
  to: FlowNodeId;
  pts: [number, number][];
  /** what the wire carries, printed beside it… */
  label?: string;
  /** …here, placed by hand so it clears the other wires */
  at?: [number, number];
  anchor?: "start" | "middle" | "end";
};

/** one of the ways a claim can go through the pipeline, and how many of the
 *  held-out claims went that way */
export type FlowRoute = {
  id: string;
  title: string;
  to: "local" | "cloud";
  claims: number;
  /** the wires it runs along, in order; wires run at the same time share a
   *  step (the two local models) */
  stages: string[][];
  note: string;
  /** what the route is worth, where the paper measured it */
  stat?: string;
};

export type Pipeline = {
  total: number;
  nodes: FlowNode[];
  edges: FlowEdge[];
  routes: FlowRoute[];
  caption: string;
};

/* ── the paper ─────────────────────────────────────────────────────────────── */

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
  pipeline: Pipeline;
  results: {
    rows: ResultRow[];
    note: string;
    rules: RuleRow[];
    rulesNote: string;
  };
  finding: {
    title: string;
    text: string;
    before: { gap: number; p: string };
    after: { gap: number; p: string };
  };
  lessons: { title: string; items: string[] }[];
  /** the work, as lines of a run log */
  milestones: { date: string; what: string; result: string }[];
  poster: { image: StaticImageData; pdf: string; caption: string };
};

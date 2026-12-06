import casesFigure from "@/assets/experience/c3m-cases.webp";
import problemFigure from "@/assets/experience/c3m-problem.webp";
import resultsFigure from "@/assets/experience/c3m-results.webp";
import type { ResearchPaper } from "@/lib/research";

/**
 * C3M's page (`/experience/c3m`): the paper behind the role, "C3M:
 * Cross-Session Multimodal Memory Maintenance for Long-Horizon Tasks"
 * (arXiv 2609.29735, Sept 24 2026).
 *
 * Every number is the paper's own (Table 1, §3.1–3.2), and the tools are the
 * released code's (github.com/HuzhouNLP/C3M). Don't add one that isn't in
 * them. The pictures are the paper's own figures, rendered from its PDF on
 * white: Fig. 1, Table 1 and Fig. 4. Fig. 2, the overview, is the role's
 * picture (`c3m-overview.webp`, made 16:10 with white above and below).
 */

const ARXIV = "https://arxiv.org/abs/2609.29735";
const PDF = "https://arxiv.org/pdf/2609.29735";
const REPO = "https://github.com/HuzhouNLP/C3M";

export const C3M_PAPER: ResearchPaper = {
  title: "C3M: Cross-Session Multimodal Memory Maintenance for Long-Horizon Tasks",
  // the paper's own symbols: * equal contribution, † corresponding
  authors: [
    { name: "Xueshu Chen", marks: "1*" },
    { name: "Yan Wang", marks: "2*" },
    { name: "Zihao Xue", marks: "1" },
    { name: "Jiefu Li", marks: "1" },
    { name: "Zhenfang Liu", marks: "1" },
    { name: "Jayden Chen", marks: "3", me: true },
    { name: "Zhen Bi", marks: "1†" },
    { name: "Jungang Lou", marks: "1" },
  ],
  affiliations: [
    { mark: "1", name: "Huzhou Normal University" },
    { mark: "2", name: "Alibaba Group" },
    { mark: "3", name: "University of Waterloo" },
  ],
  footnotes: ["* equal contribution", "† corresponding author"],
  venue: "arXiv preprint · cs.AI · Sept 24, 2026",
  links: [
    { label: "Paper (arXiv)", href: ARXIV },
    { label: "PDF", href: PDF },
    { label: "Code", href: REPO },
  ],

  lede: "A small memory index that links back to the original text and images beats four compression methods at 32K and 64K tokens of history.",
  headline: [
    {
      value: "73.3%",
      label: "of MemLens questions answered correctly at 32K tokens",
      note: "with GPT-5.6 Sol, against 68.2% for the next best method, MemRefine",
    },
    {
      value: "68.2%",
      label: "answered correctly at 64K tokens",
      note: "against 64.6% for MemRefine. At 128K, CDRs leads, 65.6% to 63.1%",
    },
    {
      value: "36",
      label: "entries in the active index",
      note: "over 6 pages and 6,144 tokens, the same limits every method gets",
    },
  ],

  method: [
    "C3M is memory for AI agents that work across many sessions of text and images, where a question can depend on a detail from much earlier. It keeps every session's original text and images in a cold store and never overwrites them. On top sits a small active index, 36 entries over 6 pages and 6,144 tokens, of short notes that point back to those originals. The index is kept up before the agent knows what it will be asked.",
    "When a session arrives, C3M finds the closest entries already in the index and compares the new one with each: the entity, its state, the time, the action and scope, and whether the text and image agree. If it's confident the two describe the same fact, it merges them. A later state of the same thing becomes an update linked to the earlier one, something with no match gets its own entry, and anything related but different, or uncertain, is kept separate. That way records that only look alike aren't blurred together.",
    "At question time, C3M picks the most useful pages of the index, then the best entries on them, and reads back the original text and images they point to. Everything it reads counts against a fixed budget of 3 pages, 12 source records, 8 images and 12K tokens of text.",
  ],

  benchmark: {
    text: "MemLens tests long-term memory in vision-language models, with questions that can depend on text and images from many sessions back. Of its 789 questions, the paper reports on the official 195-question agent subset, at 32K, 64K and 128K tokens of history. The sessions are replayed in order, so memory is written without seeing future sessions, the question, its answer or its type. C3M is compared with ReSum, MovieChat, MemRefine and CDRs under the same memory and reading limits.",
    types: [
      { code: "IE", name: "information extraction" },
      { code: "MSR", name: "multi-session reasoning" },
      { code: "TR", name: "temporal reasoning" },
      { code: "KU", name: "knowledge update" },
      { code: "AR", name: "answer refusal" },
    ],
  },

  figures: [
    {
      image: problemFigure,
      caption:
        "The problem, from the paper: memory written before the question is known can (a) merge records that look alike but differ, (b) lose visual details or the link to the source when compressing, or (c) store the right evidence and never find it.",
    },
    {
      image: resultsFigure,
      caption:
        "The results table: accuracy (%) on MemLens by task type and history length. C3M leads overall at 32K and 64K with both GPT-5.6 Sol and Qwen 3.8 Flash; at 128K, CDRs leads.",
    },
    {
      image: casesFigure,
      caption:
        "Three questions answered from the original photos: C3M finds the arched window tops, the water bottles on the cooler's right side and the McDonald's sign above WEGO, where a baseline answers triangular, unclear and unknown.",
    },
  ],
};

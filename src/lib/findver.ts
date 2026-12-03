import methodFigure from "@/assets/experience/findver-method.webp";
import posterImage from "@/assets/experience/findver-poster.webp";
import resultsFigure from "@/assets/experience/findver-results.webp";
import type { ResearchPaper } from "@/lib/research";

/**
 * FinDVer's page (`/experience/findver`): the paper behind the role,
 * "Verifying Financial Claims with On-Device Models" (ODI @ NeurIPS 2026).
 *
 * Every number is the paper's own, from the repo
 * (github.com/jchen208208/claim-verification-agentic-pipeline):
 * `paper/numbers.tex`, `poster/poster.html` and `README.md`. Don't add one
 * that isn't in them. The two figures are the paper's own: `paper/model_diagram.png`
 * on white, and Table 1 cut from page 4 of the accepted PDF.
 */

const REPO = "https://github.com/jchen208208/claim-verification-agentic-pipeline";
const PAPER_PDF = "/findver/Verifying_Financial_Claims_with_On-Device_Models.pdf";
const POSTER_PDF = "/findver/Verifying_Financial_Claims_with_On-Device_Models_poster.pdf";

export const FINDVER_PAPER: ResearchPaper = {
  title: "Verifying Financial Claims with On-Device Models",
  authors: [
    { name: "Jayden Chen", marks: "1", me: true },
    { name: "Yan Wang", marks: "2" },
    { name: "Jinnan Yang", marks: "4" },
    { name: "Zhen Bi", marks: "3", corresponding: true },
    { name: "Haihong Yang", marks: "5", corresponding: true },
  ],
  affiliations: [
    { mark: "1", name: "University of Waterloo" },
    { mark: "2", name: "Alibaba Group" },
    { mark: "3", name: "Huzhou Normal University" },
    { mark: "4", name: "Nanjing University of Science and Technology" },
    { mark: "5", name: "Zhejiang University" },
  ],
  venue: "NeurIPS 2026 · ODI workshop · Sydney · Dec 12",
  venueFull: "On-Device Intelligence: Foundation Models under Real-World Constraints",
  links: [
    { label: "Paper (PDF)", href: PAPER_PDF },
    { label: "Poster (PDF)", href: POSTER_PDF },
    { label: "Code", href: REPO },
  ],

  lede: "Small on-device models with a cloud fallback match cloud-only accuracy at about half the cloud cost.",
  headline: [
    {
      value: "76.8%",
      label: "of claims verified correctly",
      note: "against 77.4% for the cloud model alone (p = 0.583, not significant)",
    },
    {
      value: "55.1%",
      label: "answered entirely on the device",
      note: "so their filings are never sent to the cloud",
    },
    {
      value: "51.9%",
      label: "of the cloud-only cost",
      note: "since only 764 of the 1,700 claims go to the cloud",
    },
  ],

  benchmark: {
    text: "Each FINDVER claim comes with a company's SEC filing of about 41,000 words, and the system decides whether the filing supports or contradicts it. We tuned on 700 development claims and tested on 1,700 held-out ones. No model is trained or fine-tuned.",
    types: [
      { code: "IE", name: "fact lookup" },
      { code: "MATH", name: "calculation" },
      { code: "KNOW", name: "finance knowledge" },
    ],
    example: {
      claim:
        "ACCO Brands aims to increase its female leadership to 40% while facing challenges in competitive markets and foreign currency exposure.",
      highlight: "40%",
      answer: "REFUTED",
      why: "The filing gives the goal as 33%.",
    },
  },

  figures: [
    {
      image: methodFigure,
      caption:
        "The method, from the paper: retrieval and two small Qwen models on the device, and the cloud only when a claim needs arithmetic or a recheck can’t confirm the local answer.",
    },
    {
      image: resultsFigure,
      caption:
        "The results table from the paper: on 1,700 held-out claims the full system reaches 76.8% against 77.4% for the cloud alone, while sending 44.9% of claims to it.",
    },
  ],
  next: "Next: pairing local models from two different families, such as Qwen with Llama or Gemma, and testing on a second benchmark to see whether the results generalize.",

  // from the repo's commits; the last is the presentation (README)
  milestones: [
    { date: "2026-06", what: "started on FinDVer", result: "ok" },
    { date: "2026-08-21", what: "began writing the paper", result: "ok" },
    { date: "2026-08-31", what: "built both rechecks into the router", result: "ok" },
    { date: "2026-09-05", what: "submitted to ODI @ NeurIPS 2026", result: "ok" },
    { date: "2026-09-29", what: "accepted as a poster", result: "ok" },
    { date: "2026-11-27", what: "finished the poster", result: "ok" },
    { date: "2026-12-12", what: "presenting in Sydney", result: "upcoming" },
  ],

  poster: {
    image: posterImage,
    pdf: POSTER_PDF,
    caption: "The poster, printed at 610 × 850 mm for the workshop.",
  },
};

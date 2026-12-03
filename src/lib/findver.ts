import posterImage from "@/assets/experience/findver-poster.webp";
import type { ResearchPaper } from "@/lib/research";

/**
 * FinDVer's page (`/experience/findver`): the paper behind the role,
 * "Verifying Financial Claims with On-Device Models" (ODI @ NeurIPS 2026).
 *
 * Every number is the paper's own, from the repo
 * (github.com/jchen208208/claim-verification-agentic-pipeline):
 * `paper/numbers.tex`, `poster/poster.html`, `README.md`, and, for how the
 * 1,700 held-out claims went through the full system,
 * `docs/paper_numbers.md` §2.31 ("How the two components actually fired").
 * Don't add one that isn't in them.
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

  pipeline: {
    total: 1700,
    // a 1200 × 520 board, laid out after the paper's own figure
    // (paper/model_diagram.png): left to right, retrieval, the arithmetic
    // trigger, the two local models, the routing rule, the two rechecks,
    // the cloud, the verdict
    nodes: [
      { id: "claim", label: "Claim", x: 75, y: 64, w: 120, h: 48, where: "io" },
      { id: "filing", label: "10-K filing", sub: "~41,000 words", x: 75, y: 300, w: 120, h: 56, where: "io" },
      { id: "bm25", label: "BM25", sub: "10 passages", x: 225, y: 300, w: 110, h: 56, where: "device" },
      { id: "trigger", label: "Arithmetic?", sub: "regex", x: 375, y: 300, w: 120, h: 56, where: "device" },
      { id: "q3b", label: "Qwen 3B", sub: "on device", x: 530, y: 172, w: 120, h: 56, where: "device" },
      { id: "q7b", label: "Qwen 7B", sub: "on device", x: 530, y: 428, w: 120, h: 56, where: "device" },
      { id: "router", label: "Agree?", sub: "routing rule", x: 680, y: 300, w: 110, h: 56, where: "device" },
      { id: "disagree", label: "Recheck", sub: "7B asked again", x: 840, y: 172, w: 140, h: 56, where: "device" },
      { id: "agree", label: "Recheck", sub: "numbers in the filing?", x: 840, y: 428, w: 140, h: 56, where: "device" },
      { id: "cloud", label: "DeepSeek", sub: "cloud", x: 1000, y: 300, w: 120, h: 56, where: "cloud" },
      { id: "verdict", label: "Verdict", sub: "entailed / refuted", x: 1135, y: 300, w: 110, h: 56, where: "io" },
    ],
    edges: [
      { id: "claim_bm25", from: "claim", to: "bm25", pts: [[135, 64], [225, 64], [225, 272]] },
      { id: "claim_trigger", from: "claim", to: "trigger", pts: [[225, 64], [355, 64], [355, 272]] },
      { id: "filing_bm25", from: "filing", to: "bm25", pts: [[135, 300], [170, 300]] },
      { id: "bm25_trigger", from: "bm25", to: "trigger", pts: [[280, 300], [315, 300]] },
      { id: "trigger_cloud", from: "trigger", to: "cloud", label: "arithmetic", at: [405, 130], anchor: "start", pts: [[395, 272], [395, 24], [1000, 24], [1000, 272]] },
      { id: "trigger_q3b", from: "trigger", to: "q3b", label: "no", at: [460, 250], anchor: "start", pts: [[435, 300], [452, 300], [452, 172], [470, 172]] },
      { id: "trigger_q7b", from: "trigger", to: "q7b", pts: [[435, 300], [452, 300], [452, 428], [470, 428]] },
      { id: "q3b_router", from: "q3b", to: "router", pts: [[590, 172], [607, 172], [607, 300], [625, 300]] },
      { id: "q7b_router", from: "q7b", to: "router", pts: [[590, 428], [607, 428], [607, 300], [625, 300]] },
      { id: "router_disagree", from: "router", to: "disagree", label: "disagree", at: [760, 250], anchor: "start", pts: [[735, 300], [752, 300], [752, 172], [770, 172]] },
      { id: "router_agree", from: "router", to: "agree", label: "agree", at: [760, 362], anchor: "start", pts: [[735, 300], [752, 300], [752, 428], [770, 428]] },
      { id: "disagree_verdict", from: "disagree", to: "verdict", label: "agrees with 7B", at: [1068, 150], anchor: "middle", pts: [[910, 158], [1135, 158], [1135, 272]] },
      { id: "disagree_cloud", from: "disagree", to: "cloud", label: "agrees with 3B", at: [962, 240], anchor: "end", pts: [[910, 186], [970, 186], [970, 272]] },
      { id: "agree_cloud", from: "agree", to: "cloud", label: "unconfirmed", at: [978, 380], anchor: "start", pts: [[910, 414], [970, 414], [970, 328]] },
      { id: "agree_verdict", from: "agree", to: "verdict", label: "confirmed", at: [1022, 462], anchor: "middle", pts: [[910, 442], [1135, 442], [1135, 328]] },
      { id: "cloud_verdict", from: "cloud", to: "verdict", pts: [[1060, 300], [1080, 300]] },
    ],
    // §2.31: kept local 936, numeric_detector 449, disagreement 213,
    // audit_detector 102 (sum 1,700). The disagreement recheck ran on 482
    // claims and kept 269; the agreement recheck ran on the 351 where both
    // said entailed and sent 102. The 418 where both said refuted is what's
    // left (1,700 − 449 − 482 − 351).
    routes: [
      {
        id: "agree-local",
        title: "Both agree, so it stays local",
        to: "local",
        claims: 667,
        stages: [["filing_bm25"], ["bm25_trigger"], ["trigger_q3b", "trigger_q7b"], ["q3b_router", "q7b_router"], ["router_agree"], ["agree_verdict"]],
        note: "When both models say REFUTED (418 claims), the answer stands. When both say ENTAILED (351), the agreement recheck makes sure every number in the claim is in the filing and the 7B finds no unsupported detail. 249 pass.",
        stat: "Where the recheck passed, the local answer was right 83.5% of the time.",
      },
      {
        id: "arithmetic",
        title: "Arithmetic goes straight to the cloud",
        to: "cloud",
        claims: 449,
        stages: [["filing_bm25"], ["bm25_trigger"], ["trigger_cloud"], ["cloud_verdict"]],
        note: "A Python regex flags claims that need a calculation. Both local models fail these the same way, so they skip the device entirely.",
        stat: "On these claims: 7B 64.4% → cloud 78.2% (+13.8 points).",
      },
      {
        id: "disagree-local",
        title: "They disagree, and the 7B stands by its answer",
        to: "local",
        claims: 269,
        stages: [["filing_bm25"], ["bm25_trigger"], ["trigger_q3b", "trigger_q7b"], ["q3b_router", "q7b_router"], ["router_disagree"], ["disagree_verdict"]],
        note: "The 3B and 7B disagree, so the 7B is asked again, this time to look for contradicting evidence. If it agrees with its first answer, that answer is kept on the device.",
        stat: "The kept answers were right 74.7% of the time, against 73.2% for the cloud on the same claims.",
      },
      {
        id: "disagree-cloud",
        title: "They disagree, and the cloud decides",
        to: "cloud",
        claims: 213,
        stages: [["filing_bm25"], ["bm25_trigger"], ["trigger_q3b", "trigger_q7b"], ["q3b_router", "q7b_router"], ["router_disagree"], ["disagree_cloud"], ["cloud_verdict"]],
        note: "When the recheck sides with the 3B (199 claims) or can't be read (14), the claim goes to the cloud.",
      },
      {
        id: "agree-cloud",
        title: "They agree, but the recheck isn't sure",
        to: "cloud",
        claims: 102,
        stages: [["filing_bm25"], ["bm25_trigger"], ["trigger_q3b", "trigger_q7b"], ["q3b_router", "q7b_router"], ["router_agree"], ["agree_cloud"], ["cloud_verdict"]],
        note: "Both say ENTAILED, but a number in the claim is missing from the filing or the 7B finds an unsupported detail, so the cloud decides.",
        stat: "On these claims: local 57.8% → cloud 66.7% (+8.9 points).",
      },
    ],
    caption: "How the 1,700 held-out claims went through the full system: 936 (55.1%) answered on the device, 764 (44.9%) by the cloud.",
  },

  results: {
    rows: [
      { system: "3B alone", all: 59.8, ie: 63.3, math: 57.3, know: 58.4, toCloud: 0 },
      { system: "7B alone", all: 67.8, ie: 68.5, math: 66.5, know: 68.6, toCloud: 0 },
      { system: "Gate only", all: 75.8, ie: 77.5, math: 77.3, know: 72.0, toCloud: 53.4, p: "0.119" },
      { system: "Full system", all: 76.8, ie: 78.8, math: 77.3, know: 73.6, toCloud: 44.9, p: "0.583", ours: true },
      { system: "Cloud only", all: 77.4, ie: 82.3, math: 77.2, know: 71.6, toCloud: 100 },
    ],
    note: "Accuracy in %, on all 1,700 held-out claims. Neither routed system differs significantly from cloud only (p = 0.119 for the gate only, p = 0.583 for the full system).",
    rules: [
      { rule: "Local models disagree", to: "cloud", claims: 459, local: "57.3%", cloud: "73.4%", gain: "+16.1" },
      { rule: "Arithmetic claim", to: "cloud", claims: 449, local: "64.4%", cloud: "78.2%", gain: "+13.8" },
      { rule: "Agreement recheck", to: "cloud", claims: 102, local: "57.8%", cloud: "66.7%", gain: "+8.9" },
      { rule: "Disagreement recheck", to: "local", claims: 269, local: "74.7%", cloud: "73.2%", gain: "−1.5" },
    ],
    rulesNote: "Accuracy on the claims each rule acts on, keeping the local answer against asking the cloud.",
  },

  finding: {
    title: "Agreement can hide shared mistakes",
    text: "Both local models are Qwen, so they can agree on the same wrong answer. With the gate alone, fact-lookup (IE) claims kept on the device scored 76.9% against 85.6% for the cloud, which left IE significantly below the cloud overall. The agreement recheck closes most of that gap.",
    before: { gap: 8.7, p: "0.007" },
    after: { gap: 4.1, p: "0.055" },
  },

  lessons: [
    {
      title: "What didn't work",
      items: [
        "Arithmetic on the device: the small model often picked the wrong numbers as operands. Given the right ones, the code reaches 91.2%.",
        "Splitting claims into sub-claims.",
        "Embedding search, 20 passages instead of 10, and Qwen3 4B as the local model.",
      ],
    },
    {
      title: "Limits",
      items: [
        "One benchmark, of English SEC filings.",
        "Both local models come from one family.",
        "Slower: a median of 26.7 s per claim against 8.0 s for the cloud alone, on a consumer GPU.",
      ],
    },
    {
      title: "Next",
      items: [
        "Pair local models from two families, such as Qwen with Llama or Gemma.",
        "Test on a second benchmark to see whether the results generalize.",
      ],
    },
  ],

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

"use client";

import type { ResearchPaper } from "@/lib/research";
import { FigureList } from "../FigureList";
import { BenchmarkCard } from "./BenchmarkCard";
import { HeadlineBand } from "./HeadlineBand";
import { PaperHeader } from "./PaperHeader";
import { PosterFigure } from "./PosterFigure";
import { RunLog } from "./RunLog";

/**
 * A research role's paper, after what the user did in it: what the paper is,
 * what it found, how it works, what it's tested on, the paper's own figures
 * (shown like a project's build), how the work got here, and the poster. A
 * paper without one of these skips it. The headline reaches past the column
 * (`.rs-wide`).
 */
export function ResearchSections({ paper }: { paper: ResearchPaper }) {
  return (
    <>
      <PaperHeader paper={paper} />
      <HeadlineBand lede={paper.lede} figures={paper.headline} />
      {paper.method && (
        <section className="flex flex-col gap-3">
          <h2 className="rs-label">How it works</h2>
          {paper.method.map((p) => (
            <p key={p} className="text-base leading-relaxed text-white/75">
              {p}
            </p>
          ))}
        </section>
      )}
      {paper.benchmark && <BenchmarkCard benchmark={paper.benchmark} />}
      <section className="flex flex-col gap-4">
        <h2 className="rs-label">From the paper</h2>
        <FigureList figures={paper.figures} />
      </section>
      {paper.milestones && <RunLog milestones={paper.milestones} />}
      {paper.poster && <PosterFigure paper={paper} poster={paper.poster} />}
    </>
  );
}

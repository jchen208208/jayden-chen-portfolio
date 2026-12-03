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
 * what it found, what it's tested on, the paper's own figures (its method and
 * its results, shown like a project's build), how the work got here, and the
 * poster. The headline reaches past the column (`.rs-wide`).
 */
export function ResearchSections({ paper }: { paper: ResearchPaper }) {
  return (
    <>
      <PaperHeader paper={paper} />
      <HeadlineBand lede={paper.lede} figures={paper.headline} />
      <BenchmarkCard benchmark={paper.benchmark} />
      <section className="flex flex-col gap-4">
        <h2 className="rs-label">From the paper</h2>
        <FigureList figures={paper.figures} />
      </section>
      <RunLog milestones={paper.milestones} />
      <PosterFigure paper={paper} />
    </>
  );
}

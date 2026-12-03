"use client";

import type { ResearchPaper } from "@/lib/research";
import { BenchmarkCard } from "./BenchmarkCard";
import { Finding, Lessons } from "./Finding";
import { HeadlineBand } from "./HeadlineBand";
import { PaperHeader } from "./PaperHeader";
import { PipelineSection } from "./PipelineSection";
import { PosterFigure } from "./PosterFigure";
import { AccuracyTable, RulesTable } from "./ResultsTables";
import { ResultsChart } from "./ResultsChart";
import { RunLog } from "./RunLog";

/**
 * A research role's paper, in the order a reader wants it: what the paper
 * is, what it found, what it's tested on, how it works, the results in full,
 * the finding that matters most, what didn't work, how the work got here, and
 * the poster. The headline, the diagram and the results reach past the
 * column (`.rs-wide`); the rest keeps to it.
 */
export function ResearchSections({ paper }: { paper: ResearchPaper }) {
  return (
    <>
      <PaperHeader paper={paper} />
      <HeadlineBand lede={paper.lede} figures={paper.headline} />
      <BenchmarkCard benchmark={paper.benchmark} />
      <PipelineSection pipeline={paper.pipeline} />

      <section className="rs-wide flex flex-col gap-5">
        <h2 className="rs-label">Results · 1,700 held-out claims</h2>
        <div className="rs-results">
          <div className="rs-stage">
            <ResultsChart rows={paper.results.rows} />
          </div>
          <div className="rs-stage">
            <AccuracyTable rows={paper.results.rows} note={paper.results.note} />
          </div>
        </div>
        <div className="rs-results">
          <div className="rs-stage">
            <RulesTable rules={paper.results.rules} note={paper.results.rulesNote} />
          </div>
          <Finding finding={paper.finding} />
        </div>
      </section>

      <Lessons lessons={paper.lessons} />
      <RunLog milestones={paper.milestones} />
      <PosterFigure paper={paper} />
    </>
  );
}

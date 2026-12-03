import Image from "next/image";
import type { Figure } from "@/lib/site";
import { ShotPlaceholder } from "./shared";

/**
 * Pictures down a page, each numbered in the theme's light beside its
 * caption: a project's build (`ProjectPage`) and a paper's own figures
 * (`research/ResearchSections`). A picture still to come shows the file it's
 * waiting for (`ShotPlaceholder`).
 */
export function FigureList({ figures, sizes = "(min-width: 768px) 46rem, 100vw" }: { figures: Figure[]; sizes?: string }) {
  return (
    <ol className="flex flex-col gap-8">
      {figures.map((fig, i) => (
        <li key={fig.caption}>
          <figure className="flex flex-col gap-3">
            <div className="proj-figure">
              {fig.image ? (
                <Image src={fig.image} alt={fig.caption} sizes={sizes} className="h-auto w-full" />
              ) : (
                <div className="aspect-[16/10]">
                  <ShotPlaceholder slug={fig.pending} />
                </div>
              )}
            </div>
            <figcaption className="flex items-baseline gap-3 text-sm text-white/75">
              <span className="font-screen text-xl leading-none text-[var(--glow)]">
                {String(i + 1).padStart(2, "0")}
              </span>
              {fig.caption}
            </figcaption>
          </figure>
        </li>
      ))}
    </ol>
  );
}

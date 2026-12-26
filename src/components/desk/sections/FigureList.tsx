import Image from "next/image";
import { ZoomButton } from "@/components/focus/ZoomButton";
import type { Figure, Gallery } from "@/lib/site";
import { CardLink, ShotPlaceholder } from "./shared";

/** a titled set of pictures on a project's or a role's own page, with its
 *  line or two and its link out over them */
export function GallerySection({ gallery }: { gallery: Gallery }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xs uppercase tracking-wide text-white/50">{gallery.title}</h2>
      {gallery.intro && <p className="text-base leading-relaxed text-white/75">{gallery.intro}</p>}
      {gallery.link && (
        <p className="text-sm uppercase tracking-wide">
          <CardLink href={gallery.link.href}>{gallery.link.label}</CardLink>
        </p>
      )}
      <FigureList figures={gallery.figures} />
    </section>
  );
}

/**
 * Pictures down a page, each numbered in the theme's light beside its
 * caption: a project's build (`ProjectPage`) and a paper's own figures
 * (`research/ResearchSections`). A click opens one over the page
 * (`ZoomButton`). A picture still to come shows the file it's waiting for
 * (`ShotPlaceholder`).
 */
export function FigureList({ figures, sizes = "(min-width: 768px) 46rem, 100vw" }: { figures: Figure[]; sizes?: string }) {
  return (
    <ol className="flex flex-col gap-8">
      {figures.map((fig, i) => (
        <li key={fig.caption}>
          <figure className="flex flex-col gap-3">
            {fig.image ? (
              <ZoomButton image={fig.image} alt={fig.caption} caption={fig.caption} className="proj-figure">
                <Image src={fig.image} alt="" sizes={sizes} className="h-auto w-full" />
              </ZoomButton>
            ) : (
              <div className="proj-figure">
                <div className="aspect-[16/10]">
                  <ShotPlaceholder slug={fig.pending} />
                </div>
              </div>
            )}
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

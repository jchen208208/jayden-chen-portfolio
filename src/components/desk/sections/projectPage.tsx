"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import FocusFrame from "@/components/focus/FocusFrame";
import { ZoomButton } from "@/components/focus/ZoomButton";
import { PROJECTS } from "@/lib/site";
import { takeFromList } from "@/lib/experienceNav";
import { GallerySection } from "./FigureList";
import { ProjectTimeline } from "./timeline/ProjectTimeline";
import { ProjectVideo } from "./projectVideo";
import { ProjectWindow } from "./projects";
import { RotomWindow } from "./rotomWindow";
import { Bullets, CardLink } from "./shared";

/** the way on to the next one's page: its things are only fetched with a project's
 *  page, not with the desk */
const NextProject = dynamic(() => import("./nextProject/NextProject").then((m) => m.NextProject));

/** the window lights up this long after the page opens, once the page itself
 *  is in view */
const LIGHT_ON_DELAY_MS = 320;

/**
 * A project's own page — `/projects/{slug}`, opened from its card in the
 * Projects grid. Built like a role's page (`RolePage`): the same raised
 * `FocusFrame` over the desk's open Projects view, and leaving goes back to
 * that view when that's where the visitor came from (`experienceNav`), and to
 * `/projects` otherwise.
 *
 * The project's window comes up lit as the page opens — the card's hover
 * carried through — and a click opens its picture over the page, as with every
 * picture here (`ZoomButton`). (RotomShell's is its app's own window, the
 * Rotom Dex.) Then the name and dates, the demo video if there is one,
 * what was done, its sets of pictures, the tools, and links out if there are
 * any. At its end there's the way on to the next project (`nextProject/`).
 */
export function ProjectPage({ slug }: { slug: string }) {
  const router = useRouter();
  const project = PROJECTS.find((p) => p.slug === slug)!;

  const leave = useCallback(() => {
    if (takeFromList()) router.back();
    else router.push("/projects");
  }, [router]);

  const [lit, setLit] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setLit(true), LIGHT_ON_DELAY_MS);
    return () => window.clearTimeout(t);
  }, []);

  const picture = project.pageImage ?? project.image;

  return (
    <FocusFrame
      id="projects"
      raised
      onClose={leave}
      heading={
        <button
          type="button"
          onClick={leave}
          className="skills-heading section-title text-left text-[clamp(1.5rem,5vw,2.25rem)] uppercase leading-none transition-opacity hover:opacity-80"
        >
          ← Projects
        </button>
      }
    >
      <article className="flex flex-col gap-7 pb-6 font-mono text-white">
        <div className={`proj-card relative${lit ? " proj-lit" : ""}`}>
          {project.frame === "rotom" ? (
            <RotomWindow project={project} sizes="(min-width: 768px) 17rem, 45vw" eager />
          ) : (
            <>
              <ProjectWindow
                project={{ ...project, image: picture }}
                sizes="(min-width: 768px) 46rem, 100vw"
                eager
                file={false}
              />
              {picture && <ZoomButton image={picture} alt={project.name} />}
            </>
          )}
        </div>

        <header className="flex flex-col gap-3">
          <h1
            id="section-title"
            className="font-title text-[clamp(1.75rem,5vw,2.75rem)] uppercase leading-tight tracking-wide"
          >
            {project.name}
          </h1>
          <p className="font-screen text-2xl uppercase leading-none text-[var(--glow)]">
            {project.period}
          </p>
        </header>

        {project.abstract && (
          <section className="flex flex-col gap-3">
            <h2 className="text-xs uppercase tracking-wide text-white/50">Abstract</h2>
            <p className="text-base leading-relaxed text-white/75">{project.abstract}</p>
          </section>
        )}

        {project.video && (
          <section className="flex flex-col gap-4">
            <h2 className="text-xs uppercase tracking-wide text-white/50">Demo video</h2>
            <ProjectVideo video={project.video} name={project.name} />
          </section>
        )}

        {project.timeline ? (
          <section className="flex flex-col gap-4">
            <h2 className="text-xs uppercase tracking-wide text-white/50">How it got here</h2>
            <ProjectTimeline stages={project.timeline} />
          </section>
        ) : (
          <section className="flex flex-col gap-3">
            <h2 className="text-xs uppercase tracking-wide text-white/50">What I did</h2>
            <Bullets items={project.highlights} large />
          </section>
        )}

        {project.galleries?.map((gallery) => (
          <GallerySection key={gallery.title} gallery={gallery} />
        ))}

        <section className="flex flex-col gap-2">
          <h2 className="text-xs uppercase tracking-wide text-white/50">Tools</h2>
          <p className="text-sm uppercase tracking-wide text-white/75">{project.tags.join(" · ")}</p>
        </section>

        {(project.repo || project.demo) && (
          <p className="flex gap-4 text-sm uppercase tracking-wide">
            {project.repo && <CardLink href={project.repo}>Source ↗</CardLink>}
            {project.demo && <CardLink href={project.demo}>Demo ↗</CardLink>}
          </p>
        )}
      </article>
      <NextProject slug={slug} />
    </FocusFrame>
  );
}

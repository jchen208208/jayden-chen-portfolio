"use client";

import Link from "next/link";
import { markFromList } from "@/lib/experienceNav";
import { PROJECTS } from "@/lib/site";
import { ProjectWindow } from "../../projects";
import { Pinned } from "../../scroll/Pinned";
import { SCREENS, through } from "./throughArt";

/** the ones it goes through before there's the whole list */
const FIRST = PROJECTS.slice(0, 4);

/** the list's just after it (`ProjectsWays.tsx`) */
const begin = (stage: HTMLElement) => through(stage.closest(".projects-ways")!.querySelector<HTMLElement>(".projects-held")!)(stage);

export function Through() {
  return (
    <Pinned screens={SCREENS} begin={begin} label="Projects, one after another" className="through" last={false}>
      {FIRST.map((project) => (
        <Link key={project.slug} href={`/projects/${project.slug}`} onClick={markFromList} className="through-window">
          <span className="proj-card proj-lit block">
            <ProjectWindow project={project} sizes="100vw" eager file={false} />
          </span>
          <span className="through-name">
            <span className="font-title text-3xl uppercase leading-tight tracking-wide">{project.name}</span>
            <span className="font-screen text-2xl uppercase leading-none text-[var(--glow)]">{project.period}</span>
          </span>
        </Link>
      ))}
      <canvas aria-hidden />
    </Pinned>
  );
}

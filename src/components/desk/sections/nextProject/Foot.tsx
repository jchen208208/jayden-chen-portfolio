"use client";

import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";
import type { Project } from "@/lib/site";
import { Lettering } from "./Lettering";
import { jersey } from "./font";

/** What's at the end of a project's page: which one's next, and
 *  the thing that goes there. All of it's one link, that does what `press` does. */

export const hrefOf = (project: Project) => `/projects/${project.slug}`;

export function NextLink({
  next,
  reduced,
  press,
  className = "",
  children,
  ...hover
}: {
  next: Project;
  reduced: boolean;
  press: () => void;
  className?: string;
  children: ReactNode;
  onPointerEnter?: () => void;
  onPointerLeave?: () => void;
}) {
  const onClick = (e: MouseEvent) => {
    // (it's a link: a new tab, say, is up to them)
    if (reduced || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    press();
  };
  return (
    <Link href={hrefOf(next)} replace scroll={false} draggable={false} onClick={onClick} aria-label={`Next project: ${next.name}`} className={`next-link ${className}`} {...hover}>
      {children}
    </Link>
  );
}

/** which one's next */
export function NextWords({ next }: { next: Project }) {
  return (
    <span className={`next-words ${jersey.className}`}>
      <span className="next-label">Next project</span>
      <Lettering name={next.name} />
    </span>
  );
}

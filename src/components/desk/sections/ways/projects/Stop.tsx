"use client";

import Link from "next/link";
import { useMemo, type MouseEvent, type ReactNode } from "react";
import type { Project } from "@/lib/site";
import { DESK_FILL } from "../../../pixel/palette";
import { toPaths } from "../../pixelArt";
import { ride } from "../onward";
import { ARROW, LITTLE, LITTLE_LIT } from "./placeArt";

/** Development only: what's on the screen between one project and the next: which
 *  that is, and what to do to get there. */

/** what every way on is given: `near` once the reader's close enough for its
 *  pictures to be wanted, and `reach` to say how far it's got */
export type WayOn = { now: Project; next: Project; index: number; of: number; near: boolean; reduced: boolean; reach: (p: number) => void };

function Drawing({ rows, className }: { rows: readonly string[]; className?: string }) {
  const strokes = useMemo(() => toPaths(rows, DESK_FILL), [rows]);
  return (
    <svg viewBox={`0 0 ${rows[0].length} ${rows.length}`} shapeRendering="crispEdges" aria-hidden className={className} style={{ width: `calc(${rows[0].length} * var(--px))` }}>
      {strokes.map(({ letter, d }) => (
        <path key={letter} d={d} style={{ fill: DESK_FILL[letter] }} />
      ))}
    </svg>
  );
}

/** all of them in a row, and the next one lit */
export function Place({ index, of }: { index: number; of: number }) {
  return (
    <div className="onward-where">
      <div aria-hidden className="onward-row">
        {Array.from({ length: of }, (_, i) => (
          <Drawing key={i} rows={i === index ? LITTLE_LIT : LITTLE} />
        ))}
      </div>
      <p>
        {index + 1} of {of}
      </p>
    </div>
  );
}

/** what to do. (With reduced motion there's nothing to scroll through, and it's
 *  the link that goes there) */
export function GoOn({ reduced, children }: { reduced: boolean; children: ReactNode }) {
  return (
    <p className="onward-go-on">
      {reduced ? "Open it above" : children}
      {!reduced && <Drawing rows={ARROW} className="onward-arrow" />}
    </p>
  );
}

/** the next one's name, which goes there too: by the same way as scrolling does */
export function NextLink({ project, reduced, className, children }: { project: Project; reduced: boolean; className: string; children: ReactNode }) {
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (reduced || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    ride(e.currentTarget);
  };
  return (
    <Link href={`/projects/${project.slug}`} replace scroll={false} onClick={onClick} aria-label={project.name} className={className}>
      {children}
    </Link>
  );
}

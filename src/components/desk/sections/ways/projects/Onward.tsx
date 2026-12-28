"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { PROJECTS, type Project } from "@/lib/site";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { Board, Row } from "../../scroll/Board";
import { scrollerOf } from "../../scroll/scrolled";
import { useArrival, useOnward } from "../onward";
import { ONWARD, lab } from "./lab";
import type { WayOn } from "./Stop";
import { Across } from "./Across";
import { FillUp } from "./FillUp";
import { Grows } from "./Grows";
import { Under } from "./Under";
import "../onward.css";
import "./projects.css";

const WAYS = { under: Under, grows: Grows, across: Across, fill: FillUp };

/**
 * Development only: what's at the end of a project's page, that goes on into the
 * next: first which one that is, standing still, and then there, as the page is
 * scrolled on. The last project has none.
 */
export function Onward({ slug }: { slug: string }) {
  const { page } = lab.use();
  const ref = useRef<HTMLDivElement>(null);
  useArrival(ref);
  const index = PROJECTS.findIndex((one) => one.slug === slug) + 1;
  const next = PROJECTS.at(index);
  // (the last one's a page to be got to, all the same)
  if (!next) return <div ref={ref} />;
  return (
    <div ref={ref}>
      {page !== "none" && <Going key={page} Way={WAYS[page]} now={PROJECTS[index - 1]} next={next} index={index} />}
      <Board>
        <Row label="The next project" options={ONWARD} on={page} onPick={(id) => lab.pick({ page: id as keyof typeof ONWARD })} />
      </Board>
    </div>
  );
}

/** whether the reader's near enough to the end for its pictures to be wanted */
function useNear(ref: RefObject<HTMLElement | null>) {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    const io = new IntersectionObserver((seen) => setNear(seen.some((one) => one.isIntersecting)), { root: scrollerOf(el), rootMargin: "0px 0px 150%" });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, near]);
  return near;
}

function Going({ Way, now, next, index }: { Way: (way: WayOn) => ReactNode; now: Project; next: Project; index: number }) {
  const reduced = usePrefersReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const near = useNear(ref);
  const reach = useOnward(`/projects/${next.slug}`, ref);
  return (
    <div ref={ref}>
      <Way now={now} next={next} index={index} of={PROJECTS.length} near={near} reduced={reduced} reach={reach} />
    </div>
  );
}

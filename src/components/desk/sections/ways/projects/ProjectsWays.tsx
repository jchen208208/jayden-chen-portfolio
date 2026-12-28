"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { Board, Row } from "../../scroll/Board";
import { LIST, lab } from "./lab";
import { pile } from "./pile";
import { Through } from "./Through";
import "./projects.css";

/** Development only: ways for the project list to arrive as the page scrolls. */

export function ProjectsWays({ children }: { children: ReactNode }) {
  const reduced = usePrefersReducedMotion();
  const { list } = lab.use();
  const rootRef = useRef<HTMLDivElement>(null);
  const heldRef = useRef<HTMLDivElement>(null);
  const way = reduced ? "none" : list;

  useEffect(() => {
    const [root, held] = [rootRef.current, heldRef.current];
    const grid = held?.querySelector<HTMLElement>("ul");
    if (way !== "pile" || !root || !held || !grid) return;
    return pile(root, held, grid);
  }, [way]);

  return (
    <>
      <div ref={rootRef} data-way={way === "through" ? way : undefined} className="projects-ways">
        {way === "through" && <Through />}
        <div ref={heldRef} className="projects-held">
          {children}
        </div>
      </div>
      <Board>
        <Row label="The list" options={LIST} on={list} onPick={(id) => lab.pick({ list: id as keyof typeof LIST })} />
      </Board>
    </>
  );
}

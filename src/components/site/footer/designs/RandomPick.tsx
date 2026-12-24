"use client";

import Link from "next/link";
import { useCallback, useRef, useState, type CSSProperties } from "react";
import { DESK_GREYS } from "@/components/desk/pixel/palette";
import { ProjectWindow } from "@/components/desk/sections/projects";
import { PROJECTS, type Project } from "@/lib/site";
import CastStage, { type Stage } from "../cast/CastStage";
import { deck } from "../cast/turns";
import type { DesignProps } from "../FooterDesign";
import Peek from "../Peek";
import Foot from "./Foot";
import { makePick, PICK_ROWS, PICTURE_W, type PickScene } from "./pickScene";
import { SMALL_H, SMALL_W } from "./smallMachineArt";
import { useUp } from "./useUp";
import "../capsuleFooter.css";
import "./designs.css";

/** screen px per art pixel */
const PX = 2;

/** the ones there's a picture of to carry */
const picks = deck<Project>(PROJECTS.filter((p) => p.image));

/**
 * One plain line over the footer's words, and a small capsule machine at the
 * end of it: whoever comes out brings one of Jayden's projects along.
 */
export default function RandomPick({ copyright }: DesignProps) {
  const up = useUp();
  const scene = useRef<PickScene>(null);
  const held = useRef<HTMLDivElement>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [down, setDown] = useState(false);
  const make = useCallback((stage: Stage) => {
    const made = makePick(stage, {
      show: (on) => setProject(on ? picks.next() : null),
      at: (right, up, size) => {
        const el = held.current;
        if (el) el.style.transform = `translate(${(right - PICTURE_W) * PX}px, ${-up * PX}px) scale(${size.toFixed(2)})`;
      },
      down: setDown,
    });
    scene.current = made;
    return made;
  }, []);

  return (
    <div className="fd">
      <div className="cf" style={{ "--walk": `${PICK_ROWS * PX}px` } as CSSProperties}>
        <CastStage px={PX} rows={PICK_ROWS} make={make} className="absolute inset-x-0 top-0">
          <div ref={held} className="fd-pick proj-card" style={{ width: PICTURE_W * PX }}>
            {project && (
              <Link href={`/projects/${project.slug}`} className="proj-link block" data-down={down || undefined}>
                <span className="fd-pick-words">
                  <span className="fd-pick-kind">Random project</span>
                  <span className="proj-title fd-pick-name">{project.name}</span>
                  <span aria-hidden className="proj-go fd-pick-go">
                    View →
                  </span>
                </span>
                <ProjectWindow project={project} sizes="160px" file={false} />
              </Link>
            )}
          </div>
          <button
            type="button"
            aria-label="Turn the capsule machine's dial for a random project"
            onClick={() => scene.current?.turn()}
            onPointerEnter={() => scene.current?.point()}
            className="fd-press z-[2]"
            style={{ right: 0, bottom: 0, width: SMALL_W * PX, height: SMALL_H * PX }}
          />
        </CastStage>
        <div aria-hidden style={{ height: 3, background: DESK_GREYS.c }} />
        <div className="cf-columns pt-6">
          <Peek />
        </div>
      </div>
      <Foot up={up}>{copyright}</Foot>
    </div>
  );
}

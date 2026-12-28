"use client";

import Image from "next/image";
import { useCallback, useRef, type ReactNode } from "react";
import { PLACES } from "@/lib/site";
import { Pinned, goTo } from "../../scroll/Pinned";
import { STOPS } from "./stops";
import { planeWindow, shownAt } from "./windowArt";

export function PlaneWindow({ children }: { children?: ReactNode }) {
  const photos = useRef<HTMLDivElement>(null);
  const names = useRef<HTMLUListElement>(null);
  const plane = useRef<SVGSVGElement>(null);
  const begin = useCallback(
    (stage: HTMLElement) =>
      planeWindow({
        photos: [...photos.current!.children] as HTMLElement[],
        names: [...names.current!.querySelectorAll("button")],
        plane: plane.current as unknown as HTMLElement,
      })(stage),
    [],
  );
  return (
    <Pinned screens={4.4} begin={begin} label="Places I've been" className="next plane">
      <div ref={photos} className="plane-photos">
        {STOPS.map(({ slug, label, image }) => (
          <span key={slug} className="next-photo">
            <Image src={image} alt={label} fill sizes="60rem" className="object-cover" />
          </span>
        ))}
      </div>
      <h3 className="skills-heading next-title">{PLACES.title}</h3>
      <div className="plane-names">
        <svg ref={plane} viewBox="0 0 13 13" shapeRendering="crispEdges" aria-hidden>
          <path d="M5 13V10H2V9H1V7H0V5H1V6H5V2H6V0H7V2H8V6H12V5H13V7H12V9H11V10H8V13z" fill="var(--glow)" transform="rotate(180 6.5 6.5)" />
        </svg>
        <ul ref={names}>
          {STOPS.map(({ slug, label }, n) => (
            <li key={slug}>
              <button type="button" onClick={(e) => goTo(e.currentTarget, shownAt(n, STOPS.length))}>
                {label}
              </button>
            </li>
          ))}
        </ul>
      </div>
      {children}
    </Pinned>
  );
}

"use client";

import { useCallback, useRef, type ReactNode } from "react";
import { KITCHEN, photoOf } from "@/lib/site";
import { Pinned } from "../../scroll/Pinned";
import { Print } from "../Print";
import { oven } from "./ovenArt";

const PHOTOS = KITCHEN.photos.map(photoOf);

export function Oven({ children }: { children?: ReactNode }) {
  const clock = useRef<HTMLSpanElement>(null);
  const said = useRef<HTMLParagraphElement>(null);
  const shelf = useRef<HTMLUListElement>(null);
  const begin = useCallback((stage: HTMLElement) => oven({ clock: clock.current!, said: said.current!, photos: [...shelf.current!.children] as HTMLElement[] })(stage), []);
  return (
    <Pinned screens={3.6} begin={begin} label="In the kitchen" className="next oven">
      <h3 className="skills-heading next-title oven-title">{KITCHEN.title}</h3>
      <span ref={clock} aria-hidden className="oven-clock" />
      <p ref={said} className="next-said oven-said">
        {KITCHEN.line}
      </p>
      <ul ref={shelf} className="oven-photos">
        {PHOTOS.map((photo) => (
          <li key={photo.slug}>
            <Print {...photo} />
          </li>
        ))}
      </ul>
      {children}
    </Pinned>
  );
}

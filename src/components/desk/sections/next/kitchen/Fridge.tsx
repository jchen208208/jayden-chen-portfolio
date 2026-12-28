"use client";

import { useCallback, useRef, type ReactNode } from "react";
import { KITCHEN, photoOf } from "@/lib/site";
import { Writing, wordsIn } from "../../hand/Writing";
import { Pinned } from "../../scroll/Pinned";
import { Print } from "../Print";
import { fridge } from "./fridgeArt";

const PHOTOS = KITCHEN.photos.map(photoOf);
/** the one it starts right up against */
const FIRST = 1;

export function Fridge({ children }: { children?: ReactNode }) {
  const world = useRef<HTMLDivElement>(null);
  const said = useRef<HTMLParagraphElement>(null);
  const begin = useCallback(() => {
    const prints = [...world.current!.querySelectorAll<HTMLElement>("[data-print]")];
    return fridge({ world: world.current!, first: prints[FIRST].querySelector<HTMLElement>(".next-photo")!, prints, said: said.current! })();
  }, []);
  return (
    <Pinned screens={3} begin={begin} label="In the kitchen" className="next fridge">
      <div ref={world} className="fridge-world">
        <div className="fridge-door">
          <h3 className="skills-heading next-title">{KITCHEN.title}</h3>
          <p ref={said} className="next-said">
            {KITCHEN.line}
          </p>
          {PHOTOS.map((photo, n) => (
            <div key={photo.slug} data-print>
              <Print {...photo} sizes={n === FIRST ? "100vw" : undefined} />
            </div>
          ))}
          <div data-print className="fridge-list hand">
            <b>
              <Writing words={[{ text: KITCHEN.list.title, heavy: true }]} />
            </b>
            <ul>
              {KITCHEN.list.items.map((item, n) => (
                <li key={item}>
                  <Writing words={wordsIn(`– ${item}`)} seed={n + 1} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      {children}
    </Pinned>
  );
}

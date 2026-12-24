"use client";

import { useCallback, useRef, useState } from "react";
import { Grid } from "@/components/desk/pixel/grid";
import { DESK_FILL } from "@/components/desk/pixel/palette";
import { toPaths } from "@/components/desk/sections/pixelArt";
import { PROFILE } from "@/lib/site";
import type { Stage } from "../cast/CastStage";
import type { Name } from "../cast/sprites";
import type { DesignProps } from "../FooterDesign";
import Corner, { STAND } from "./Corner";
import { makeSign, SIGN_ROWS } from "./signScene";
import { useUp } from "./useUp";

/** what's on each one's sign, a line at a time. TODO — user: check the words */
const WORDS: Record<Name, readonly string[]> = {
  wick: ["bright guy"],
  drizzle: ["hire him.", "achoo"],
  tock: ["Summer 2027?"],
  crumb: ["will work for", "pineapple buns"],
  fathom: ["he's into", "deep learning"],
  cinder: ["warm intro?"],
  naruto: ["hire him"],
  edward: ["he fixes", "printers"],
  mob: ["say hi"],
  kaneki: ["ask about", "SPARC"],
  eren: ["email him"],
};

/** the board, and the stick it's on: how far left of their middle, and how
 *  far off the floor their hand has it */
const BOARD = { w: 64, h: 24 } as const;
const STICK = { left: 12, hand: 11 } as const;
/** from the top of their head to the board */
const OVER = 4;

const board = toPaths(
  new Grid(BOARD.w, BOARD.h)
    .box(0, 0, BOARD.w, BOARD.h, "e", { cut: 1 })
    .set(3, 3, "a")
    .set(BOARD.w - 4, 3, "a")
    .set(3, BOARD.h - 4, "b")
    .set(BOARD.w - 4, BOARD.h - 4, "b")
    .rows(),
  DESK_FILL,
);

/** someone in the corner with a sign for Jayden, which emails him */
export default function Sign({ copyright }: DesignProps) {
  const up = useUp();
  const held = useRef<HTMLDivElement>(null);
  const [who, setWho] = useState<{ name: Name; tall: number } | null>(null);
  const make = useCallback(
    (stage: Stage) =>
      makeSign(stage, {
        name: (name, tall) => setWho({ name, tall }),
        at: (down) => held.current?.style.setProperty("--down", String(down)),
      }),
    [],
  );
  return (
    <Corner copyright={copyright} walk={112} rows={SIGN_ROWS} make={make} up={up}>
      {(px) =>
        who && (
          <div className="fd-held" style={{ "--px": `${px}px` } as React.CSSProperties}>
            <div ref={held} className="fd-sign" style={{ left: (STAND - BOARD.w / 2) * px, bottom: (who.tall + OVER) * px, width: BOARD.w * px }}>
              <span aria-hidden className="fd-stick" style={{ left: (BOARD.w / 2 - STICK.left) * px, width: 2 * px, height: (who.tall + OVER - STICK.hand) * px }} />
              <a href={`mailto:${PROFILE.email}`} className="fd-board" style={{ height: BOARD.h * px, fontSize: px * 9 + 1 }}>
                <svg aria-hidden viewBox={`0 0 ${BOARD.w} ${BOARD.h}`} shapeRendering="crispEdges" className="absolute inset-0 h-full w-full">
                  {board.map(({ letter, d }) => (
                    <path key={letter} d={d} fill={DESK_FILL[letter]} />
                  ))}
                </svg>
                <span className="relative">
                  {WORDS[who.name].map((line) => (
                    <span key={line} className="block">
                      {line}{" "}
                    </span>
                  ))}
                </span>
                <span className="sr-only">(email {PROFILE.name})</span>
              </a>
            </div>
          </div>
        )
      }
    </Corner>
  );
}

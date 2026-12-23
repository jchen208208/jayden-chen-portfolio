"use client";

import Link from "next/link";
import { useRef } from "react";
import { SECTION_ORDER, SECTIONS } from "@/lib/site";
import CastStage from "../cast/CastStage";
import FooterLinks from "../FooterLinks";
import { Peeking, WORD } from "../Peek";
import type { ThingId } from "../peekArt";
import { useUp } from "../useUp";
import { BOARD_HEAD, BOARD_ROW, BOARD_W, LIFT_H, LIFT_W, PANEL_W } from "./liftArt";
import { BOARD_AT, LIFT_RIGHT, makeLift, PANEL_GAP, type LiftScene } from "./liftScene";

const BELOW = 21;

/** a lobby with the cast waiting for the lift (`liftScene`); the desk's
 *  sections are its directory */
export default function Lift() {
  const scene = useRef<LiftScene>(null);
  const up = useUp(scene);
  return (
    <>
      <FooterLinks sections={false} />
      <CastStage rows={118} below={BELOW} make={makeLift} ref={scene}>
        <nav
          aria-label="Explore"
          className="ft-directory absolute text-[17px]"
          style={{ left: BOARD_AT.x * 3, top: BOARD_AT.y * 3, width: BOARD_W * 3, paddingInline: 24 }}
        >
          <p className="flex items-center text-xs text-ink-soft" style={{ height: (BOARD_HEAD - 2) * 3, marginTop: 9 }}>
            Directory
          </p>
          <ol>
            {SECTION_ORDER.map((id, i) => (
              <li key={id} className="flex items-center gap-4" style={{ height: BOARD_ROW * 3 }}>
                <span aria-hidden className="w-3 font-title text-[var(--glow)]">
                  {SECTION_ORDER.length - i}
                </span>
                <Peeking id={id as ThingId}>
                  <Link href={SECTIONS[id].route} className={WORD}>
                    {SECTIONS[id].deskLabel}
                  </Link>
                </Peeking>
              </li>
            ))}
          </ol>
        </nav>
        {/* over the button and the doors both */}
        <button
          type="button"
          onClick={up}
          className="ft-up ft-call"
          style={{ width: (LIFT_W + PANEL_GAP + PANEL_W + 6) * 3, height: (LIFT_H + 9) * 3, right: LIFT_RIGHT * 3, bottom: (BELOW + 1) * 3 }}
        >
          <span style={{ width: LIFT_W * 3 }}>Back to top</span>
        </button>
      </CastStage>
    </>
  );
}

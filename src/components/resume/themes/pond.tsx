"use client";

import type { ReactNode } from "react";
import { SOCIALS } from "@/lib/site";
import {
  LOTUS,
  LOTUS_H,
  LOTUS_STEM,
  POND_PAD,
  SHORE,
  WATER,
  lilyPad,
  paintPond,
  paintWater,
} from "../art/pond";
import Drift from "../Drift";
import { Art, PX, PixelArea, at, linkProps, useLit, useStep, type Size } from "../pixel";
import type { ResumeTheme } from "../theme";

/**
 * "Lotus pond" — the résumé at the edge of a pond at night, reeds either
 * side and its reflection in the water; the links lily pads out on the water,
 * each with the hero's lotus, which blooms when it's hovered.
 */

const PAD = { w: 44, h: 8 };
const PADS = [lilyPad(PAD.w, PAD.h, 5), lilyPad(PAD.w, PAD.h, 6), lilyPad(PAD.w, PAD.h, 7)];
/** the pads' top, rows under the water's edge */
const OUT = 46;
const LAST = LOTUS.length - 1;

function Lily({ social, index, x, y }: { social: (typeof SOCIALS)[number]; index: number; x: number; y: number }) {
  const [lit, bind] = useLit();
  const frame = useStep(lit ? LAST : 0, 70);
  // the flower stands on the pad's middle, its stem's foot just into it
  const fx = Math.round(PAD.w / 2) - LOTUS_STEM;
  const fy = PAD.h / 2 - LOTUS_H;
  return (
    <a
      {...linkProps(social.href)}
      {...bind}
      className={`rt-btn block ${lit ? "rt-lit" : ""}`}
      style={{ ...at(x, y + fy), width: PAD.w * PX, height: (PAD.h - fy + 7) * PX }}
    >
      <Art rows={PADS[index % PADS.length]} className="absolute left-0" style={{ top: -fy * PX }} />
      <Art rows={LOTUS[frame]} className="absolute top-0" style={{ left: fx * PX }} />
      <span
        className="rt-label absolute inset-x-0 flex items-center justify-center"
        style={{ top: (-fy + PAD.h + 1) * PX, height: 6 * PX }}
      >
        {social.label}
      </span>
    </a>
  );
}

function Scene({ preview, tagline }: { preview: ReactNode; tagline: ReactNode }) {
  const overlay = ({ cols, rows }: Size) => {
    const y = rows + SHORE + OUT;
    return (
      <>
        {SOCIALS.map((s, i) => (
          <Lily
            key={s.label}
            social={s}
            index={i}
            x={Math.round(cols * [0.18, 0.5, 0.82][i] - PAD.w / 2)}
            y={y + (i === 1 ? 4 : 0)}
          />
        ))}
        <div className="absolute inset-x-0 text-center" style={{ top: (rows + SHORE + WATER - 8) * PX }}>
          {tagline}
        </div>
      </>
    );
  };
  // the water across the whole page, behind the résumé's own patch of pond
  const underlay = ({ rows }: Size) => (
    <div aria-hidden className="absolute left-1/2 w-screen -translate-x-1/2" style={{ top: (rows + SHORE) * PX }}>
      <PixelArea pad={{ t: 0, r: 0, b: 0, l: 0 }} paint={paintWater}>
        <div style={{ height: WATER * PX }} />
      </PixelArea>
    </div>
  );

  return (
    <div className="mt-10">
      <PixelArea pad={POND_PAD} paint={paintPond} overlay={overlay} underlay={underlay}>
        {preview}
      </PixelArea>
    </div>
  );
}

function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0">
      <Drift kind="firefly" count={8} seed={12} className="inset-y-[12%] left-0 w-[20vw]" />
      <Drift kind="firefly" count={8} seed={15} className="inset-y-[12%] right-0 w-[20vw]" />
    </div>
  );
}

export const POND: ResumeTheme = { id: "pond", name: "Lotus pond", Scene, Backdrop, bleed: true };

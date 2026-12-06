"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { SOCIALS } from "@/lib/site";
import {
  MYCELIUM_PAD,
  SHROOM,
  SHROOM_H,
  SHROOM_W,
  SOIL,
  ZONE,
  bigShroom,
  myceliumLayout,
  paintMycelium,
  paintSoil,
} from "../art/mycelium";
import { Art, PX, PixelArea, at, linkProps, useLit, type Size } from "../pixel";
import type { ResumeTheme } from "../theme";

/**
 * "Mycelium wiring" — roots round the résumé, three mushrooms on the ground
 * under it for the links, and threads in the soil wiring each one to the
 * roots. Hovering one sends light along its thread and up to the résumé.
 */

const SHROOM_ART = bigShroom();
/** the light's tail behind its head, brightest first */
const TAIL = ["var(--glow-pale)", "var(--glow)", "var(--glow-deep)", "var(--glow-bronze)"];
/** how often the pulse moves a pixel, and the rest between pulses (in steps) */
const STEP_MS = 16;
const REST = 30;
/** the rows of soil band above the ground line (where its grass and ferns stand) */
const BAND_AIR = 12;

/** where along its path the light is, while `on` — looping, a pause between */
function usePulse(on: boolean, length: number) {
  const [head, setHead] = useState(0);
  const reduced = usePrefersReducedMotion();
  useEffect(() => {
    if (!on || reduced) return;
    let p = 0;
    const id = window.setInterval(() => {
      p = (p + 1) % (length + TAIL.length + REST);
      setHead(p);
    }, STEP_MS);
    return () => window.clearInterval(id);
  }, [on, length, reduced]);
  return on && !reduced ? head : -1;
}

function Shroom({
  social,
  x,
  y,
  path,
}: {
  social: (typeof SOCIALS)[number];
  x: number;
  y: number;
  path: readonly (readonly [number, number])[];
}) {
  const [lit, bind] = useLit();
  const head = usePulse(lit, path.length);
  const reduced = usePrefersReducedMotion();
  // reduced motion: the whole thread simply lit while it's hovered
  const cells =
    lit && reduced
      ? path.map((cell) => ({ cell, colour: TAIL[2] }))
      : TAIL.map((colour, i) => ({ cell: path[head - i], colour })).filter((c) => c.cell);

  return (
    <>
      {cells.map(({ cell: [cx, cy], colour }) => (
        <span
          key={`${cx},${cy}`}
          aria-hidden
          className="pointer-events-none"
          style={{ ...at(cx, cy), width: PX, height: PX, background: colour }}
        />
      ))}
      <a
        {...linkProps(social.href)}
        {...bind}
        className={`rt-btn block ${lit ? "rt-lit" : ""}`}
        style={{ ...at(x, y), width: SHROOM_W * PX, height: SHROOM_H * PX }}
      >
        <Art rows={SHROOM_ART} className="absolute inset-0" />
        <span
          className="rt-label rt-label-ink absolute inset-x-0 flex items-center justify-center"
          style={{ top: 2 * PX, height: (SHROOM.capH - 3) * PX }}
        >
          {social.label}
        </span>
      </a>
    </>
  );
}

function Scene({ preview, tagline }: { preview: ReactNode; tagline: ReactNode }) {
  const overlay = ({ cols, rows }: Size) => {
    const { shrooms, paths } = myceliumLayout(cols, rows);
    return (
      <>
        {SOCIALS.map((s, i) => (
          <Shroom key={s.label} social={s} x={shrooms[i].x} y={shrooms[i].y} path={paths[i]} />
        ))}
        <div className="absolute inset-x-0 text-center" style={{ top: (rows + ZONE + SOIL - 7) * PX }}>
          {tagline}
        </div>
      </>
    );
  };
  // the soil across the whole page, behind the résumé's own patch of it
  const underlay = ({ rows }: Size) => (
    <div
      aria-hidden
      className="absolute left-1/2 w-screen -translate-x-1/2"
      style={{ top: (rows + ZONE - BAND_AIR) * PX }}
    >
      <PixelArea pad={{ t: 0, r: 0, b: 0, l: 0 }} paint={paintSoil}>
        <div style={{ height: (BAND_AIR + SOIL) * PX }} />
      </PixelArea>
    </div>
  );

  return (
    <div className="mt-10">
      <PixelArea pad={MYCELIUM_PAD} paint={paintMycelium} overlay={overlay} underlay={underlay}>
        {preview}
      </PixelArea>
    </div>
  );
}

export const MYCELIUM: ResumeTheme = { id: "mycelium", name: "Mycelium wiring", Scene, bleed: true };

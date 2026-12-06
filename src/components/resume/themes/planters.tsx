"use client";

import type { ReactNode } from "react";
import { SOCIALS } from "@/lib/site";
import { PLANTERS_PAD, PLANTS, POT, RISE, paintPlanters, pot, shelf } from "../art/planters";
import { Art, PX, PixelArea, linkProps, useLit, useStep } from "../pixel";
import type { ResumeTheme } from "../theme";

/**
 * "Desk planters" — the résumé as a seed packet staked in a planter box,
 * the links three pots on a shelf (the desk's snake plant, its cactus, a
 * mushroom log), each growing up out of its pot when it's hovered.
 */

const POT_ART = pot();
const GAP = 14;
const SHELF = shelf(3 * POT.w + 2 * GAP + 12);

function Pot({ social, plant }: { social: (typeof SOCIALS)[number]; plant: readonly string[] }) {
  const [lit, bind] = useLit();
  const grown = useStep(lit ? RISE : 0);
  const pw = plant[0].length;
  const ph = plant.length;
  return (
    <a
      {...linkProps(social.href)}
      {...bind}
      className={`rt-btn relative block ${lit ? "rt-lit" : ""}`}
      style={{ width: POT.w * PX, height: (POT.h + ph - RISE) * PX }}
    >
      {/* the plant, coming up out of the soil under the rim */}
      <span
        className="absolute overflow-hidden"
        style={{ left: Math.round((POT.w - pw) / 2) * PX, bottom: (POT.h - 1) * PX, width: pw * PX, height: ph * PX }}
      >
        <Art rows={plant} className="absolute left-0" style={{ top: (RISE - grown) * PX }} />
      </span>
      <Art rows={POT_ART} className="absolute bottom-0 left-0" />
      <span
        className="rt-label absolute inset-x-0 flex items-center justify-center"
        style={{ bottom: 2 * PX, height: (POT.h - POT.rim - 3) * PX }}
      >
        {social.label}
      </span>
    </a>
  );
}

function Scene({ preview, tagline }: { preview: ReactNode; tagline: ReactNode }) {
  return (
    <>
      <div className="mt-10">
        <PixelArea pad={PLANTERS_PAD} paint={paintPlanters}>
          {preview}
        </PixelArea>
      </div>
      <div className="mx-auto mt-14 flex flex-col items-center">
        <div className="flex items-end" style={{ gap: GAP * PX }}>
          {SOCIALS.map((s, i) => (
            <Pot key={s.label} social={s} plant={PLANTS[i % PLANTS.length]} />
          ))}
        </div>
        <Art rows={SHELF} />
      </div>
      <div className="mt-10 text-center">{tagline}</div>
    </>
  );
}

export const PLANTERS: ResumeTheme = { id: "planters", name: "Desk planters", Scene };

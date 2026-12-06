"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { SOCIALS } from "@/lib/site";
import { GROVE_PAD, STONE, STONE_SPROUTS, paintGrove, stone, stoneTop } from "../art/grove";
import { GROUND_AIR, GROUND_SOIL, paintGround } from "../art/sprites";
import Drift from "../Drift";
import { Art, PX, PixelArea, linkProps, useLit, useStep } from "../pixel";
import type { ResumeTheme } from "../theme";

/**
 * "Mushroom grove" — the résumé in a frame of logs on a forest floor at
 * night, fireflies about, the links mossy boulders on the ground with
 * mushrooms that come up and puff spores when one's hovered.
 */

const STONES = [stone(3), stone(8), stone(14)];
const RISE = 6;

/** a puff of spores off the caps, replayed on every hover */
function Spores({ x, y, n }: { x: number; y: number; n: number }) {
  return Array.from({ length: 5 }, (_, i) => {
    const style = {
      left: (x + (i - 2) * 2) * PX,
      top: y * PX,
      "--dx": `${(i - 2) * 3 * PX}px`,
      "--dy": `${-(4 + ((i * 7 + n) % 4)) * PX}px`,
      "--delay": `${i * 70}ms`,
    } as CSSProperties;
    return <span key={`${n}-${i}`} aria-hidden className="rt-spore" style={style} />;
  });
}

function Boulder({ social, index }: { social: (typeof SOCIALS)[number]; index: number }) {
  const [lit, bind] = useLit();
  const grown = useStep(lit ? RISE : 0);
  const [puffs, setPuffs] = useState(0);
  const { at, rows: sprout } = STONE_SPROUTS[index % STONE_SPROUTS.length];
  const sw = sprout[0].length;
  const sh = sprout.length;
  // where the clump's middle stands on the boulder's crown
  const base = stoneTop(at + Math.floor(sw / 2));

  // a puff each time it's lit, once the mushrooms are up
  useEffect(() => {
    if (!lit) return;
    const id = window.setTimeout(() => setPuffs((p) => p + 1), RISE * 55);
    return () => window.clearTimeout(id);
  }, [lit]);

  return (
    <a
      {...linkProps(social.href)}
      {...bind}
      className={`rt-btn relative z-10 block ${lit ? "rt-lit" : ""}`}
      style={{ width: STONE.w * PX, height: STONE.h * PX }}
    >
      <span
        className="absolute overflow-hidden"
        style={{ left: at * PX, bottom: (STONE.h - base - 2) * PX, width: sw * PX, height: sh * PX }}
      >
        <Art rows={sprout} className="absolute left-0" style={{ top: (RISE - grown) * PX }} />
      </span>
      <Art rows={STONES[index % STONES.length]} className="absolute bottom-0 left-0" />
      <span
        className="rt-label absolute inset-x-0 flex items-center justify-center"
        style={{ bottom: 2 * PX, height: 7 * PX }}
      >
        {social.label}
      </span>
      {puffs > 0 && <Spores x={at + sw / 2} y={base + 2 - sh} n={puffs} />}
    </a>
  );
}

function Scene({ preview, tagline }: { preview: ReactNode; tagline: ReactNode }) {
  return (
    <>
      <div className="mt-10">
        <PixelArea pad={GROVE_PAD} paint={paintGrove}>
          {preview}
        </PixelArea>
      </div>
      <div className="relative z-10 mt-16 flex flex-wrap items-end justify-center gap-10">
        {SOCIALS.map((s, i) => (
          <Boulder key={s.label} social={s} index={i} />
        ))}
      </div>
      {/* the ground, across the whole page: its line just under the boulders */}
      <div className="relative left-1/2 w-screen -translate-x-1/2" style={{ marginTop: -(GROUND_AIR + 1) * PX }}>
        <PixelArea pad={{ t: 0, r: 0, b: 0, l: 0 }} paint={paintGround}>
          <div style={{ height: (GROUND_AIR + GROUND_SOIL) * PX }} />
        </PixelArea>
        <div className="absolute inset-x-0 text-center" style={{ top: (GROUND_AIR + 9) * PX }}>
          {tagline}
        </div>
      </div>
    </>
  );
}

function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0">
      <Drift kind="firefly" count={9} seed={4} className="inset-y-[10%] left-0 w-[20vw]" />
      <Drift kind="firefly" count={9} seed={9} className="inset-y-[10%] right-0 w-[20vw]" />
    </div>
  );
}

export const GROVE: ResumeTheme = { id: "grove", name: "Mushroom grove", Scene, Backdrop, bleed: true };

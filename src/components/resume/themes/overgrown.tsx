"use client";

import type { ReactNode } from "react";
import { SOCIALS } from "@/lib/site";
import { KEY, KEY_FACE, KEY_SPROUTS, OVERGROWN_PAD, keycap, paintOvergrown } from "../art/overgrown";
import { pineEdge } from "../art/sprites";
import { mirror } from "../art/canvas";
import { Art, PX, PixelArea, linkProps, useLit, useStep } from "../pixel";
import type { ResumeTheme } from "../theme";

/**
 * "Overgrown monitor" — the résumé on the glass of a desk monitor the forest
 * has taken back, pines either side, the links three keys in front of it
 * with mushrooms sprouting off their backs.
 */

const CAP = keycap();
/** how many pixels a key's mushrooms grow when it's hovered */
const RISE = 5;
const EDGE = pineEdge(60, 120, 5);
const EDGE_R = mirror(pineEdge(60, 120, 9));

function Key({ social, sprout }: { social: (typeof SOCIALS)[number]; sprout: readonly string[] }) {
  const [lit, bind] = useLit();
  const grown = useStep(lit ? RISE : 0);
  const sw = sprout[0].length;
  const sh = sprout.length;
  return (
    <a
      {...linkProps(social.href)}
      {...bind}
      className={`rt-btn relative block ${lit ? "rt-lit" : ""}`}
      style={{ width: KEY.w * PX, height: (KEY.h + sh - RISE) * PX }}
    >
      {/* the mushrooms, clipped where they come up from behind the key */}
      <span
        className="absolute overflow-hidden"
        style={{ left: (KEY.w - sw - 5) * PX, bottom: (KEY.h - 2) * PX, width: sw * PX, height: sh * PX }}
      >
        <Art rows={sprout} className="absolute left-0" style={{ top: (RISE - grown) * PX }} />
      </span>
      <Art rows={CAP} className="absolute bottom-0 left-0" />
      <span
        className="rt-label absolute flex items-center justify-center"
        style={{
          left: KEY_FACE.x * PX,
          bottom: (KEY.h - KEY_FACE.y - KEY_FACE.h) * PX,
          width: KEY_FACE.w * PX,
          height: KEY_FACE.h * PX,
        }}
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
        <PixelArea pad={OVERGROWN_PAD} paint={paintOvergrown}>
          {preview}
        </PixelArea>
      </div>
      <div className="mt-10 flex flex-wrap items-end justify-center gap-6">
        {SOCIALS.map((s, i) => (
          <Key key={s.label} social={s} sprout={KEY_SPROUTS[i % KEY_SPROUTS.length]} />
        ))}
      </div>
      <div className="mt-10 text-center">{tagline}</div>
    </>
  );
}

function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0">
      <Art rows={EDGE} className="absolute bottom-0 left-0" />
      <Art rows={EDGE_R} className="absolute right-0 bottom-0" />
    </div>
  );
}

export const OVERGROWN: ResumeTheme = { id: "overgrown", name: "Overgrown monitor", Scene, Backdrop };

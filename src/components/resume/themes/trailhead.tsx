"use client";

import type { CSSProperties, ReactNode } from "react";
import { SOCIALS } from "@/lib/site";
import { mirror } from "../art/canvas";
import { GROUND_AIR, GROUND_SOIL, paintGround, pineEdge } from "../art/sprites";
import {
  FIRE_BASE,
  FLAMES,
  FOOT_SPROUTS,
  POST,
  SIGN,
  SIGN_ROWS,
  TRAILHEAD_PAD,
  groundRow,
  paintTrailhead,
  post,
  sign,
} from "../art/trailhead";
import Drift from "../Drift";
import ResumeBody from "../ResumeBody";
import { Art, PX, PixelArea, at, linkProps, useLit, useStep, type Size } from "../pixel";
import type { ResumeTheme } from "../theme";

/**
 * "Trailhead board" — the résumé pinned to a trailhead's notice board under
 * a shingled roof, a lantern off its eave, a signpost under it pointing the
 * way to each link, and a campfire off in the margin.
 */

const SIGNS = { right: sign(true), left: sign(false) };
const POST_ART = post();
const RISE = 4;
const EDGE_R = mirror(pineEdge(56, 110, 17));

function Sign({
  social,
  index,
  postX,
  postTop,
  ground,
}: {
  social: (typeof SOCIALS)[number];
  index: number;
  postX: number;
  postTop: number;
  ground: number;
}) {
  const [lit, bind] = useLit();
  const slid = useStep(lit ? 2 : 0, 70);
  const grown = useStep(lit ? RISE : 0);
  const right = index % 2 === 0;
  const dir = right ? 1 : -1;
  const x = right ? postX - 2 : postX + POST.w + 2 - SIGN.w;
  const y = postTop + SIGN_ROWS[index];
  const sprout = FOOT_SPROUTS[index % FOOT_SPROUTS.length];
  const sw = sprout.rows[0].length;
  const sh = sprout.rows.length;

  return (
    <>
      {/* its mushroom at the post's foot, coming up out of the ground */}
      <span
        aria-hidden
        className={`rt-btn overflow-hidden ${lit ? "rt-lit" : ""}`}
        style={{ ...at(postX + sprout.dx, ground + 1 - sh), width: sw * PX, height: sh * PX }}
      >
        <Art rows={sprout.rows} className="absolute left-0" style={{ top: (RISE - grown) * PX }} />
      </span>
      <a
        {...linkProps(social.href)}
        {...bind}
        className={`rt-btn z-10 block ${lit ? "rt-lit" : ""}`}
        style={{ ...at(x + dir * slid, y), width: SIGN.w * PX, height: SIGN.h * PX }}
      >
        <Art rows={right ? SIGNS.right : SIGNS.left} className="absolute inset-0" />
        <span
          className="rt-label absolute flex items-center justify-center"
          style={{ left: (right ? 6 : 9) * PX, width: (SIGN.w - 15) * PX, top: PX, height: (SIGN.h - 2) * PX }}
        >
          {right ? `${social.label} →` : `← ${social.label}`}
        </span>
      </a>
    </>
  );
}

function Scene({ preview, tagline }: { preview: ReactNode; tagline: ReactNode }) {
  const overlay = ({ cols, rows }: Size) => {
    const ground = groundRow(rows);
    const postX = Math.round(cols / 2) - POST.w / 2;
    const postTop = ground - POST.h + 1;
    return (
      <>
        <Art rows={POST_ART} style={at(postX, postTop)} />
        {SOCIALS.map((s, i) => (
          <Sign key={s.label} social={s} index={i} postX={postX} postTop={postTop} ground={ground} />
        ))}
        <div className="absolute inset-x-0 text-center" style={{ top: (ground + 9) * PX }}>
          {tagline}
        </div>
      </>
    );
  };
  // the ground across the whole page, its line just under the posts, with
  // the campfire standing on it off in the left margin
  const underlay = ({ rows }: Size) => (
    <div
      aria-hidden
      className="absolute left-1/2 w-screen -translate-x-1/2"
      style={{ top: (groundRow(rows) + 1 - GROUND_AIR) * PX }}
    >
      <PixelArea pad={{ t: 0, r: 0, b: 0, l: 0 }} paint={paintGround}>
        <div style={{ height: (GROUND_AIR + GROUND_SOIL) * PX }} />
      </PixelArea>
      <Campfire />
    </div>
  );

  return (
    <div className="mt-16">
      <PixelArea pad={TRAILHEAD_PAD} paint={paintTrailhead} overlay={overlay} underlay={underlay}>
        {preview}
      </PixelArea>
    </div>
  );
}

/** a campfire, embers rising off it. Placed in the ground strip (not the
 *  fixed backdrop) so it scrolls with the page, its stones on the grass line. */
function Campfire() {
  return (
    <div
      className="pointer-events-none absolute left-[5vw]"
      style={{ width: FIRE_BASE[0].length * PX, bottom: GROUND_SOIL * PX }}
    >
      <Drift kind="ember" count={10} seed={6} className="bottom-[60px] left-[16px] h-[40vh] w-[48px]" />
      <div className="rt-flame relative" style={{ height: FLAMES[0].length * PX, marginLeft: 3 * PX }}>
        {FLAMES.map((f, i) => (
          <Art key={i} rows={f} className="absolute bottom-0 left-0" style={{ "--f": i } as CSSProperties} />
        ))}
      </div>
      <Art rows={FIRE_BASE} className="relative -mt-3" />
    </div>
  );
}

function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0">
      <Art rows={EDGE_R} className="absolute right-0 bottom-0" />
    </div>
  );
}

export const TRAILHEAD: ResumeTheme = { id: "trailhead", name: "Trailhead board", Scene, Backdrop, bleed: true };

/** The live `/resume` page wears this one for now. A server page can't dot
 *  into this client module for `TRAILHEAD.Scene`, so it renders this. */
export function TrailheadResume() {
  return <ResumeBody theme={TRAILHEAD} />;
}

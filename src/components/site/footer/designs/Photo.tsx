"use client";

import { useCallback, useRef, useState } from "react";
import CastStage, { type Leaves } from "../cast/CastStage";
import FooterLinks from "../FooterLinks";
import { useUp } from "../useUp";
import { CAMERA_H, CAMERA_W } from "./photoArt";
import { makePhoto } from "./photoScene";

/** the cast lined up for a photo (`photoScene`); the shutter's the way up */
export default function Photo() {
  const scene = useRef<Leaves>(null);
  const [flashes, setFlashes] = useState(0);
  const up = useUp(scene, useCallback(() => setFlashes((n) => n + 1), []));
  return (
    <>
      <FooterLinks />
      <CastStage rows={118} below={21} make={makePhoto} ref={scene}>
        <button type="button" onClick={up} className="ft-up" style={{ width: CAMERA_W * 3, height: (CAMERA_H + 9) * 3, right: 0, bottom: 21 * 3 }}>
          <span>Back to top</span>
        </button>
      </CastStage>
      {flashes > 0 && <div key={flashes} aria-hidden className="ft-flash" />}
    </>
  );
}

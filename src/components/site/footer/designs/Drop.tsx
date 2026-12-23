"use client";

import { useRef } from "react";
import CastStage from "../cast/CastStage";
import FooterLinks from "../FooterLinks";
import { useUp } from "../useUp";
import { LEVER_W, makeDrop, type DropScene } from "./dropScene";

/** the cast tumbling out of a hatch under the footer's words (`dropScene`) */
export default function Drop() {
  const scene = useRef<DropScene>(null);
  const up = useUp(scene);
  return (
    <>
      <FooterLinks />
      <CastStage rows={118} below={21} make={makeDrop} ref={scene}>
        <button type="button" onClick={up} className="ft-up" style={{ width: LEVER_W * 3 + 12, height: 108, right: -6, bottom: 21 * 3 }}>
          <span>
            Back
            <br />
            to top
          </span>
        </button>
      </CastStage>
    </>
  );
}

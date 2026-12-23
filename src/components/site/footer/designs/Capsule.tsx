"use client";

import { useRef } from "react";
import CastStage from "../cast/CastStage";
import FooterLinks from "../FooterLinks";
import { useUp } from "../useUp";
import { MACHINE_H, MACHINE_W } from "./capsuleArt";
import { LEVER_W, makeCapsule, type CapsuleScene } from "./capsuleScene";

const ROWS = 118;
const BELOW = 21;

/** a capsule machine with the cast in it (`capsuleScene`) */
export default function Capsule() {
  const scene = useRef<CapsuleScene>(null);
  const up = useUp(scene);
  return (
    <>
      <FooterLinks />
      <CastStage rows={ROWS} below={BELOW} make={makeCapsule} ref={scene}>
        {/* over the whole machine: nobody should have to aim for the knob */}
        <button
          type="button"
          onClick={() => scene.current?.turn()}
          aria-label="Turn the capsule machine's knob"
          className="ft-knob"
          style={{ width: MACHINE_W * 3, height: MACHINE_H * 3, left: 0, bottom: (BELOW + 1) * 3 }}
        />
        <button type="button" onClick={up} className="ft-up" style={{ width: LEVER_W * 3 + 12, height: 108, right: -6, bottom: BELOW * 3 }}>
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

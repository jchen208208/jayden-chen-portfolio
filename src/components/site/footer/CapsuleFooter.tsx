"use client";

import { useRef } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import MachineCanvas, { PX } from "./capsule/MachineCanvas";
import { DECK, MACHINE_W, PLATE } from "./capsule/machineArt";
import type { MachineScene } from "./capsule/machineScene";
import Peek from "./Peek";
import { toTop } from "./toTop";
import "./capsuleFooter.css";

/**
 * The footer's words in columns, and a capsule machine at the end of them
 * whose spout is level with their tops: whoever comes out of it walks along
 * those (`capsule/machineScene`). Its glass stands up past them, beside the
 * page's sign-off.
 */
export default function CapsuleFooter() {
  const columns = useRef<(HTMLElement | null)[]>([]);
  const walk = useRef<HTMLDivElement>(null);
  const machine = useRef<MachineScene>(null);
  const reduced = usePrefersReducedMotion();
  const up = () => {
    if (reduced) return toTop("instant");
    const go = () => toTop("smooth");
    if (!machine.current?.leave(go)) go();
  };
  return (
    <div className="cf">
      <div ref={walk} className="cf-walk" />
      <div className="cf-columns" style={{ marginRight: (MACHINE_W + 9) * PX }}>
        <Peek columns={columns} onPoint={(i) => machine.current?.call(i)} />
      </div>
      <MachineCanvas columns={columns} walk={walk} ref={machine} />
      {/* over the machine, down to its plate: nobody should have to aim for
          the knob */}
      <button
        type="button"
        aria-label="Turn the capsule machine's knob"
        onClick={() => machine.current?.turn()}
        onPointerEnter={() => machine.current?.point()}
        className="cf-knob"
        style={{ width: (MACHINE_W - 14) * PX, bottom: (PLATE.up + 3) * PX, top: `calc(var(--walk) - ${DECK * PX}px)` }}
      />
      <button
        type="button"
        onClick={up}
        className="cf-up"
        style={{ right: (MACHINE_W - PLATE.x - PLATE.w) * PX, bottom: (PLATE.up - PLATE.h) * PX, width: PLATE.w * PX, height: PLATE.h * PX, paddingLeft: 23 * PX }}
      >
        Back to top
      </button>
    </div>
  );
}

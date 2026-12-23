"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { Fields } from "../Card";
import Frame, { type DesignSpec, type ShowProps } from "../Frame";
import PixelCanvas, { type Stage } from "../PixelCanvas";
import Spots, { PX, Who } from "../Spots";
import { FLOOR, R } from "./ballArt";
import { makeBalls, type BallScene } from "./ballScene";

/** a basket of tennis balls visitors have signed, and theirs to throw in */
function Show({ items, fresh, played, reduced }: ShowProps) {
  const scene = useRef<BallScene | null>(null);
  const [at, setAt] = useState<Map<string, readonly [number, number]>>(new Map());
  const make = useCallback((stage: Stage) => (scene.current = makeBalls(stage, setAt)), []);
  const [thrown, setThrown] = useState<string | null>(null);
  const box = useRef<HTMLButtonElement>(null);
  const waiting = fresh !== null && thrown !== fresh && !reduced;

  useEffect(() => {
    if (reduced && fresh) played();
    scene.current?.show(items, reduced ? null : fresh, played);
  }, [items, fresh, played, reduced]);
  useEffect(() => {
    if (waiting) box.current?.focus({ preventScroll: true });
  }, [waiting]);

  const carry = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.parentElement!.getBoundingClientRect();
    scene.current?.carry((e.clientX - r.left) / PX, (e.clientY - r.top) / PX, e.timeStamp);
  };
  return (
    <>
      <PixelCanvas make={make} />
      {waiting && (
        <button
          ref={box}
          type="button"
          className="sv-throw"
          style={{ left: 0, top: (FLOOR - R * 2 - 16) * PX, height: (R * 2 + 16) * PX }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            carry(e);
          }}
          onPointerMove={(e) => e.buttons && carry(e)}
          onPointerUp={(e) => {
            scene.current?.letGo(e.timeStamp);
            setThrown(fresh);
          }}
          onPointerCancel={(e) => {
            scene.current?.letGo(e.timeStamp);
            setThrown(fresh);
          }}
          // from the keyboard: a press has already thrown it by now
          onClick={(e) => {
            if (e.detail) return;
            scene.current?.throwIt();
            setThrown(fresh);
          }}
        >
          Throw it in
        </button>
      )}
      <Spots
        marked={false}
        spots={items.flatMap((s) => {
          const p = at.get(s.id);
          return p ? [{ id: s.id, x: Math.round(p[0]) - R, y: Math.round(p[1]) - R, w: R * 2 + 1, h: R * 2 + 1, label: <Who of={s} /> }] : [];
        })}
      />
    </>
  );
}

function Form({ busy }: { busy: boolean }) {
  return <Fields send="Sign it" busy={busy} first />;
}

const SPEC: DesignSpec = { kind: "ball", leave: "Sign a ball", per: 16, Show, Form };
export default function Balls() {
  return <Frame {...SPEC} />;
}

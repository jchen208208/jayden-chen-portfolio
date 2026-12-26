"use client";

import type { CSSProperties, Ref } from "react";
import type { FigureHandle } from "../cast/Figure";
import { useLeft, type LeftId } from "../choice";
import type { Name } from "../cast/sprites";
import { Art, PX, Stood } from "./Bits";
import { CACTUS, DOME, FEW, HEX_ART, HEX_SIZE, HEXES, HUNG, PILE, RUN, WOOD } from "./room";

/** how far the hexagons are up off the shelf, px: over the last of the words */
const UP = 108;

const room = (w: number) => ({ "--w": `${w * PX}px` }) as CSSProperties;

/** the right end: three hexagons on the wall, somebody in the big one */
export function Hexagons({ who, ref }: { who?: Name; ref?: Ref<FigureHandle> }) {
  const { big, mid, small } = HEXES;
  const on = (h: typeof big) => ({ left: (h.x + (h.flat + h.half) / 2) * PX, bottom: (HEX_SIZE.h - h.y - h.half * 2 + WOOD + 1) * PX });
  return (
    <div className="bk-end" data-at="right" style={room(HEX_SIZE.w)}>
      <div className="bk-run">
        <Art rows={RUN.right} />
      </div>
      <Art rows={PILE} className="bk-pile" style={{ bottom: 0, left: `calc(var(--gap) + ${(HEX_SIZE.w - PILE[0].length) * PX}px)` }} />
      <div className="bk-hexes" style={{ bottom: UP, width: HEX_SIZE.w * PX, height: HEX_SIZE.h * PX }}>
        {(["big", "mid", "small"] as const).map((id) => (
          <Art key={id} rows={HEX_ART[id]} className="absolute" style={{ left: HEXES[id].x * PX, top: HEXES[id].y * PX }} />
        ))}
        <Art rows={FEW} className="absolute" style={{ ...on(mid), marginLeft: -Math.floor(FEW[0].length / 2) * PX }} />
        <Art rows={CACTUS} className="absolute" style={{ ...on(small), marginLeft: -Math.floor(CACTUS[0].length / 2) * PX }} />
        <Stood ref={ref} who={who} x={on(big).left} y={on(big).bottom} />
      </div>
    </div>
  );
}

function Hung({ who }: { who?: Name }) {
  const { w, h, at, rows } = HUNG;
  return (
    <div className="bk-piece" style={{ bottom: 40, width: w * PX, height: h * PX }}>
      <Art rows={rows} />
      <Art rows={FEW} className="absolute" style={{ left: 12 * PX, bottom: (h - at[1]) * PX }} />
      <Stood who={who} x={(w * PX) / 2} y={(h - at[0]) * PX} />
    </div>
  );
}

function Dome({ who }: { who?: Name }) {
  const { w, h, foot, rows, glass } = DOME;
  return (
    <div className="bk-piece" style={{ bottom: 0, width: w * PX, height: h * PX }}>
      <Art rows={rows} />
      <Stood who={who} x={(w * PX) / 2} y={foot * PX} />
      <Art rows={glass} className="pointer-events-none absolute inset-0 z-[4]" />
    </div>
  );
}

const WIDE: Record<LeftId, number> = { hung: HUNG.w, dome: DOME.w };

/** the left end: whichever of the two's being tried (`choice.ts`) */
export function LeftEnd({ who }: { who?: Name }) {
  const left = useLeft();
  return (
    <div className="bk-end" data-at="left" style={room(WIDE[left])}>
      <div className="bk-run">
        <Art rows={RUN.left} />
      </div>
      {left === "hung" ? <Hung who={who} /> : <Dome who={who} />}
    </div>
  );
}

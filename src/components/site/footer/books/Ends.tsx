"use client";

import type { Ref } from "react";
import type { FigureHandle } from "../cast/Figure";
import type { Name } from "../cast/sprites";
import { Art, PX, Stood } from "./Bits";
import { CACTUS, FEW, HEX_ART, HEX_SIZE, HEXES, HUNG, WOOD } from "./room";

/** the right end: three hexagons on the wall, somebody in the big one */
export function Hexagons({ who, ref }: { who?: Name; ref?: Ref<FigureHandle> }) {
  const { big, mid, small } = HEXES;
  const on = (h: typeof big) => ({ left: (h.x + (h.flat + h.half) / 2) * PX, bottom: (HEX_SIZE.h - h.y - h.half * 2 + WOOD + 1) * PX });
  return (
    <div className="bk-end bk-hexes" style={{ width: HEX_SIZE.w * PX, height: HEX_SIZE.h * PX }}>
      {(["big", "mid", "small"] as const).map((id) => (
        <Art key={id} rows={HEX_ART[id]} className="absolute" style={{ left: HEXES[id].x * PX, top: HEXES[id].y * PX }} />
      ))}
      <Art rows={FEW} className="absolute" style={{ ...on(mid), marginLeft: -Math.floor(FEW[0].length / 2) * PX }} />
      <Art rows={CACTUS} className="absolute" style={{ ...on(small), marginLeft: -Math.floor(CACTUS[0].length / 2) * PX }} />
      <Stood ref={ref} who={who} x={on(big).left} y={on(big).bottom} />
    </div>
  );
}

/** the left end: a little shelf hung off a nail, and somebody on it */
export function Hanging({ who }: { who?: Name }) {
  const { w, h, at, rows } = HUNG;
  return (
    <div className="bk-end bk-hung" style={{ width: w * PX, height: h * PX }}>
      <Art rows={rows} />
      <Art rows={FEW} className="absolute" style={{ left: 12 * PX, bottom: (h - at[1]) * PX }} />
      <Stood who={who} x={(w * PX) / 2} y={(h - at[0]) * PX} />
    </div>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DESK_FILL } from "@/components/desk/pixel/palette";
import { toPaths } from "@/components/desk/sections/pixelArt";
import { PARTS, type Part } from "@/lib/souvenirs/types";
import { Fields } from "../Card";
import Frame, { type DesignSpec, type ShowProps } from "../Frame";
import PixelCanvas, { type Stage } from "../PixelCanvas";
import Spots, { PX, Who } from "../Spots";
import { CELL_W, COLS, LETTER, PART, PART_ART, placeOf, ROWS } from "./boardArt";
import { makeBoard, type BoardScene } from "./boardScene";

/** a circuit board everybody adds a part to, with their name printed under it */
function Show({ items, before, fresh, played, reduced }: ShowProps) {
  const scene = useRef<BoardScene | null>(null);
  const make = useCallback((stage: Stage) => (scene.current = makeBoard(stage)), []);
  useEffect(() => {
    scene.current?.show(items, reduced ? null : fresh, played);
    if (reduced && fresh) played();
  }, [items, fresh, played, reduced]);
  return (
    <>
      <PixelCanvas make={make} />
      {items.map((s, i) => {
        const { x, y } = placeOf(i);
        return (
          <div key={s.id} aria-hidden className="sv-silk" data-fresh={s.id === fresh || undefined}>
            <i style={{ left: (x + PART.w + 2) * PX, top: y * PX - 4 }}>
              {LETTER[s.data as Part]}
              {before + i + 1}
            </i>
            <b style={{ left: x * PX, top: (y + PART.h) * PX, width: (CELL_W - 2) * PX }}>{s.name}</b>
          </div>
        );
      })}
      <Spots
        spots={items.map((s, i) => {
          const { x, y } = placeOf(i);
          return { id: s.id, x: x - 1, y: y - 1, w: CELL_W - 2, h: 20, label: <Who of={s} /> };
        })}
      />
    </>
  );
}

const NAMES: Record<Part, string> = { led: "LED", chip: "Chip", resistor: "Resistor", capacitor: "Capacitor", button: "Button" };

function Form({ busy }: { busy: boolean }) {
  const [part, setPart] = useState<Part>("led");
  return (
    <>
      <fieldset className="sv-parts">
        <legend className="sr-only">Pick a part</legend>
        {PARTS.map((p) => (
          <label key={p}>
            <input type="radio" name="data" value={p} checked={p === part} onChange={() => setPart(p)} data-first={p === "led" ? "" : undefined} />
            <svg aria-hidden viewBox={`0 0 ${PART.w} ${PART.h}`} width={PART.w * 3} height={PART.h * 3} shapeRendering="crispEdges">
              {toPaths(PART_ART[p], INK).map(({ letter, d }) => (
                <path key={letter} d={d} fill={INK[letter]} />
              ))}
            </svg>
            <span>{NAMES[p]}</span>
          </label>
        ))}
      </fieldset>
      <Fields send="Solder it on" busy={busy} />
    </>
  );
}
/** the two shades of the light the desk's own palette leaves out */
const INK: Record<string, string> = { ...DESK_FILL, o: "color-mix(in srgb, var(--glow-burnt) 28%, #000)", r: "var(--glow-burnt)" };

const SPEC: DesignSpec = {
  kind: "part",
  leave: "Solder a part",
  per: COLS * ROWS,
  stays: true,
  page: (n) => `Rev ${n < 26 ? String.fromCharCode(65 + n) : n + 1}`,
  Show,
  Form,
};
export default function Board() {
  return <Frame {...SPEC} />;
}

"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { PRINT } from "@/lib/souvenirs/types";
import { Fields } from "../Card";
import Frame, { type DesignSpec, type ShowProps } from "../Frame";
import PixelCanvas, { type Stage } from "../PixelCanvas";
import Pixels, { PRINT_INK } from "../Pixels";
import Spots, { PX, Who } from "../Spots";
import { CELL_W, COLS, placeOf, ROWS, TAG } from "./printArt";
import { makePrints, type PrintScene } from "./printScene";

const { side, inks } = PRINT;

/** a printer, and a shelf of what visitors have drawn for it to make */
function Show({ items, fresh, played, reduced }: ShowProps) {
  const scene = useRef<PrintScene | null>(null);
  const make = useCallback((stage: Stage) => (scene.current = makePrints(stage)), []);
  /** they're on the move, so the tags can't say whose is whose */
  const [moving, setMoving] = useState(false);
  useEffect(() => {
    if (reduced && fresh) played();
    scene.current?.show(items, reduced ? null : fresh, {
      moving: () => setMoving(true),
      done: () => {
        setMoving(false);
        played();
      },
    });
  }, [items, fresh, played, reduced]);

  // the one being printed isn't on the shelf yet
  const shelved = fresh && items[0]?.id === fresh ? items.slice(1) : items;
  return (
    <>
      <PixelCanvas make={make} />
      {!moving &&
        shelved.map((s, i) => (
          <b key={s.id} aria-hidden className="sv-tag" style={{ left: (placeOf(i).x - CELL_W / 2) * PX, top: (placeOf(i).y + TAG) * PX - 1, width: CELL_W * PX }}>
            {s.name}
          </b>
        ))}
      {!moving && (
        <Spots
          spots={shelved.map((s, i) => ({
            id: s.id,
            x: placeOf(i).x - side / 2 - 2,
            y: placeOf(i).y - side - 2,
            w: side + 4,
            h: side + 3,
            label: (
              <Who of={s}>
                <Pixels data={s.data} side={side} ink={PRINT_INK} px={8} className="sv-big" />
              </Who>
            ),
          }))}
        />
      )}
    </>
  );
}

/** screen px a pixel of the drawing's drawn at */
const CELL = 18;
const BLANK = "0".repeat(side * side);
const INKS = ["Pale", "Bright", "Dark"];

/** a sheet of squares to draw on, by pointer or with the arrows and space */
function Form({ busy }: { busy: boolean }) {
  const [data, setData] = useState(BLANK);
  const [ink, setInk] = useState(2);
  const [at, setAt] = useState<number | null>(null);
  const last = useRef<readonly [number, number] | null>(null);

  const dot = (i: number, colour: number) => setData((d) => d.slice(0, i) + colour + d.slice(i + 1));
  /** from the last place the pointer was, so a quick stroke has no gaps */
  const draw = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const to = [Math.floor(((e.clientX - r.left) / r.width) * side), Math.floor(((e.clientY - r.top) / r.height) * side)] as const;
    const from = last.current ?? to;
    const steps = Math.max(1, Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]));
    const colour = e.buttons & 2 ? 0 : ink;
    for (let k = 0; k <= steps; k++) {
      const [x, y] = [0, 1].map((n) => Math.round(from[n] + ((to[n] - from[n]) * k) / steps));
      if (x >= 0 && y >= 0 && x < side && y < side) dot(y * side + x, colour);
    }
    last.current = to;
  };
  const MOVES: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -side, ArrowDown: side };

  return (
    <div className="sv-draw">
      <div
        role="application"
        aria-label="Drawing. Arrows move, space fills a square."
        tabIndex={0}
        data-first=""
        className="sv-sheet"
        style={{ width: side * CELL, height: side * CELL, backgroundSize: `${CELL}px ${CELL}px` }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          last.current = null;
          setAt(null);
          draw(e);
        }}
        onPointerMove={(e) => e.buttons && draw(e)}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          const here = at ?? Math.floor((side * side) / 2 + side / 2);
          if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            setAt(here);
            dot(here, data[here] === String(ink) ? 0 : ink);
          } else if (e.key in MOVES) {
            e.preventDefault();
            const to = here + MOVES[e.key];
            const across = Math.abs(MOVES[e.key]) === 1;
            if (to >= 0 && to < side * side && (!across || Math.floor(to / side) === Math.floor(here / side))) setAt(to);
          }
        }}
      >
        <Pixels data={data} side={side} ink={PRINT_INK} px={CELL} />
        {at !== null && <i style={{ left: (at % side) * CELL, top: Math.floor(at / side) * CELL, width: CELL, height: CELL }} />}
      </div>
      <fieldset className="sv-inks">
        <legend className="sr-only">Colour</legend>
        {Array.from({ length: inks }, (_, i) => (
          <label key={i} title={INKS[i]}>
            <input type="radio" name="ink" checked={ink === i + 1} onChange={() => setInk(i + 1)} aria-label={INKS[i]} />
            <span style={{ background: PRINT_INK[i + 1] }} />
          </label>
        ))}
        <label title="Rubber">
          <input type="radio" name="ink" checked={ink === 0} onChange={() => setInk(0)} aria-label="Rubber" />
          <span className="sv-rubber" />
        </label>
        <button type="button" onClick={() => setData(BLANK)}>
          Clear
        </button>
      </fieldset>
      <input type="hidden" name="data" value={data} />
      <Fields send="Print it" busy={busy} />
    </div>
  );
}

const SPEC: DesignSpec = { kind: "print", leave: "Print something", per: COLS * ROWS, Show, Form };
export default function Prints() {
  return <Frame {...SPEC} />;
}

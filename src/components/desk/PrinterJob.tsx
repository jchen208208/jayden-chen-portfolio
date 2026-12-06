"use client";

import { useEffect, useMemo, useState } from "react";
import { PRINTER } from "./pixel/deskArt";
import { DESK_FILL, type Cells } from "./pixel/palette";
import { bendCells, cellPaths, frameAt, planPrint } from "./pixel/printJob";

/**
 * The 3D printer's moving parts — laid over the pixel desk's still printer,
 * inside `DeskSvg`'s art-pixel group, so every coordinate here is a pixel.
 *
 * At rest it's the printer as it always stood: the head parked over the
 * finished vase, and its dial — the print button — in the light. Pressed
 * (`DeskScene`), the dial lights up and a print runs (`printJob`): the bed
 * clears, the gantry drops, and the vase goes down a row of pixels at a time
 * from its foot up, the head sweeping each row and stepping up between
 * them, fresh plastic cooling from the light to grey, while the readout's
 * top line fills as a progress bar. Then the head glides home and this
 * calls `onDone`.
 *
 * Each print is its own mount (`DeskSvg` keys it by the print's number), so
 * the clock starts at zero every time.
 */

/** pixels to draw, one path per colour */
function Pixels({ cells }: { cells: Cells }) {
  return cells.map(([letter, d]) => <path key={letter} d={d} fill={DESK_FILL[letter]} />);
}

const pathOf = (cells: readonly (readonly [number, number])[]) =>
  cells.map(([x, y]) => `M${x} ${y}h1v1h-1z`).join("");

/** the vase and the filament, at rest */
const VASE = cellPaths(PRINTER.vase);
const BEND_REST = pathOf(bendCells(PRINTER, 0, 0));

export default function PrinterJob({
  printing,
  reduced,
  onDone,
}: {
  /** a print is running */
  printing: boolean;
  /** reduced motion: the head stays home and the vase builds a row at a time */
  reduced: boolean;
  /** the print's finished and the head's home */
  onDone: () => void;
}) {
  const plan = useMemo(() => planPrint(PRINTER, reduced), [reduced]);
  // time into the print, ms
  const [t, setT] = useState(0);

  useEffect(() => {
    if (!printing) return;
    let raf = 0;
    let start: number | undefined;
    const tick = (now: number) => {
      start ??= now;
      const elapsed = now - start;
      if (elapsed >= plan.total) {
        onDone();
        return;
      }
      setT(elapsed);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [printing, plan, onDone]);

  const f = printing ? frameAt(plan, PRINTER, t) : null;
  const dx = f?.dx ?? 0;
  const dy = f?.dy ?? 0;
  const bar = f ? PRINTER.readout.slice(0, Math.round(f.progress * PRINTER.readout.length)) : [];

  return (
    <g>
      {/* the X rail rides up and down the posts with the head */}
      <g transform={`translate(0 ${dy})`}>
        <Pixels cells={PRINTER.rail} />
      </g>
      <g transform={`translate(${dx} ${dy})`}>
        <Pixels cells={PRINTER.head} />
        {/* the hot end, lit while it's printing */}
        {f?.hot && <rect x={PRINTER.tip[0]} y={PRINTER.tip[1]} width={1} height={1} fill={DESK_FILL.x} />}
      </g>
      <Pixels cells={f ? cellPaths(f.cells) : VASE} />
      <path d={f ? pathOf(bendCells(PRINTER, dx, dy)) : BEND_REST} fill={DESK_FILL.b} />
      {/* the glass is in front of all of it */}
      <Pixels cells={PRINTER.glass} />
      {bar.length > 0 && <path d={pathOf(bar)} fill={DESK_FILL.x} />}
      <Pixels cells={printing ? PRINTER.dial.busy : PRINTER.dial.idle} />
    </g>
  );
}

import type { CSSProperties } from "react";
import { DESK_GRID, DESK_PX, DESK_VIEWBOX } from "@/lib/desk";
import {
  BULB_LIT,
  CHAIN_PULLED,
  CHAIN_REST,
  DESK_ART,
  NOTES,
  POWER_OFF,
  POWER_ON,
} from "./pixel/deskArt";
import { DESK_FILL, type Cells } from "./pixel/palette";
import DeskChair from "./DeskChair";
import PcFanLights from "./PcFanLights";
import PrinterJob from "./PrinterJob";

/**
 * "The Desk" — Jayden's setup as pixel art: the room in greys
 * (`pixel/palette`), lit from the upper left,
 * every object a dark body with a pale rim along its top and left edges and
 * a dimmer one along its bottom and right.
 *
 * Every object keeps the shape, size and place it had as line art: the
 * pixels are generated from that geometry, part by part, by
 * `scripts/desk-pixels.mjs` (`pixel/deskArt.ts`), one art pixel to
 * `DESK_PX` desk units:
 *
 *   tool wall → bookshelf → plant → 3D printer → desk → soldering station →
 *   cactus → speaker → lamp → four screens → PC tower → bin → chair
 *
 * The still scene is one image, drawn with its pixels kept square and sharp
 * at any size. Over it, in the theme's light, go the parts that change: the
 * lamp's bulb and pull chain, the PC's fans and power button, the 3D
 * printer's head, rail and vase and the dial that sets it printing (all
 * switched in `DeskScene`), the chair's top, which now and then swivels on
 * its base (`DeskChair`), and the notes rising off the speaker. Each screen's glass is
 * left open: what's on it is an HTML layer over the desk (`DeskScene`).
 */

const noop = () => {};

/** pixels to draw, one path per colour */
function Pixels({ cells }: { cells: Cells }) {
  return cells.map(([letter, d]) => <path key={letter} d={d} fill={DESK_FILL[letter]} />);
}

export default function DeskSvg({
  className,
  lampOn = false,
  chainPulled = false,
  pcFans = false,
  printRun = 0,
  printing = false,
  reduced = false,
  onPrinted,
  chairStill = false,
  chairNudge = 0,
  art,
}: {
  className?: string;
  /** another picture for the still scene, with no chair or printer on it
   *  (`moves/room`) */
  art?: string;
  /** which print this is — each one runs from the start */
  printRun?: number;
  /** the 3D printer is printing (`PrinterJob`) */
  printing?: boolean;
  /** reduced motion: the printer's head stays home while it prints */
  reduced?: boolean;
  /** the print's done */
  onPrinted?: () => void;
  /** the chair holds still (reduced motion, or a section over the desk) */
  chairStill?: boolean;
  /** counts up each time the pointer comes onto the chair, which swivels
   *  slightly (`DeskChair`) */
  chairNudge?: number;
  /** the PC's RGB fans are lit (`PcFanLights`) */
  pcFans?: boolean;
  /** lit, the bulb fills with the glow */
  lampOn?: boolean;
  /** mid-pull: the chain is yanked down, its beads spread (the light flips
   *  at the bottom of the pull, then the chain snaps back — timed in
   *  DeskScene) */
  chainPulled?: boolean;
}) {
  const { x, w, h } = DESK_VIEWBOX;

  return (
    <svg
      viewBox={`${x} 0 ${w} ${h}`}
      className={className}
      aria-hidden
      focusable="false"
      preserveAspectRatio="xMidYMid meet"
    >
      <image
        href={art ?? DESK_ART}
        x={DESK_GRID.x}
        y={DESK_GRID.y}
        width={DESK_GRID.cols * DESK_PX}
        height={DESK_GRID.rows * DESK_PX}
        preserveAspectRatio="none"
        style={{ imageRendering: "pixelated" }}
      />
      {/* the live parts, in art pixels */}
      <g
        transform={`translate(${DESK_GRID.x} ${DESK_GRID.y}) scale(${DESK_PX})`}
        shapeRendering="crispEdges"
      >
        {lampOn && <Pixels cells={BULB_LIT} />}
        {/* amber at its foot — the one thing here to grab */}
        <Pixels cells={chainPulled ? CHAIN_PULLED : CHAIN_REST} />
        <PcFanLights on={pcFans} />
        {/* the fans' switch, in the light, lit while they're on */}
        <Pixels cells={pcFans ? POWER_ON : POWER_OFF} />
        {!art && <PrinterJob key={printRun} printing={printing} reduced={reduced} onDone={onPrinted ?? noop} />}
        {!art && <DeskChair still={chairStill} nudge={chairNudge} />}
        {/* a couple of notes gliding up off the speaker and fading
            (`.speaker-note`, globals.css) — it's playing, and there to be
            played with */}
        {NOTES.map((n) => (
          <g key={`${n.x}-${n.delay}`} transform={`translate(${n.x} ${n.y})`}>
            <g className="speaker-note" style={{ animationDelay: `${n.delay}s` } as CSSProperties}>
              <Pixels cells={n.cells} />
            </g>
          </g>
        ))}
      </g>
    </svg>
  );
}

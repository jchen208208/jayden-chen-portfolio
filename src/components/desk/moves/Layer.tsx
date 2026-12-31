import type { ComponentProps, ReactNode } from "react";
import { DESK_GRID } from "@/lib/desk";
import DeskChair from "../DeskChair";
import PrinterJob from "../PrinterJob";
import type { Layers } from "./move";

/** a layer of the room (`moves/room`), over or under the desk's own, in its art
 *  pixels. `data-off` is how it's found to be moved */
function Layer({ href, off, children }: { href: string; off: "back" | "near" | "front"; children?: ReactNode }) {
  const { cols, rows } = DESK_GRID;
  return (
    <svg data-off={off} viewBox={`0 0 ${cols} ${rows}`} className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden focusable="false">
      <image href={href} width={cols} height={rows} preserveAspectRatio="none" style={{ imageRendering: "pixelated" }} />
      {children}
    </svg>
  );
}

/** what's up on the wall behind the desk */
export const Back = ({ href }: { href: string }) => <Layer href={href} off="back" />;

/** the 3D printer, a little in front of the desk, and what moves on it, which starts
 *  afresh each `run` */
export const Near = ({ href, run, ...job }: { href: string; run: number } & ComponentProps<typeof PrinterJob>) => (
  <Layer href={href} off="near">
    <PrinterJob key={run} {...job} />
  </Layer>
);

/** something to press or point at that goes with a layer, if there are any */
export const InLayer = ({ off, children }: { off: "near" | "front" | undefined; children: ReactNode }) =>
  off ? (
    <div data-off={off} className="pointer-events-none absolute inset-0 *:pointer-events-auto">
      {children}
    </div>
  ) : (
    children
  );

/** what's in front of the desk, and the chair */
export const Front = ({ href, ...chair }: { href: string; chair: Layers["chair"]; still: boolean; nudge: number }) => (
  <Layer href={href} off="front">
    <DeskChair {...chair} />
  </Layer>
);

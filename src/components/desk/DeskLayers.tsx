import type { ComponentProps, ReactNode } from "react";
import { DESK_GRID } from "@/lib/desk";
import DeskChair from "./DeskChair";
import { LAYERS } from "./pixel/deskArt";
import PrinterJob from "./PrinterJob";

/** a layer of the scene over or under the desk's own (`DeskSvg`), in its art
 *  pixels. What's nearer than the desk or further off grows faster or slower as
 *  you go in to it: `data-off` is how it's found to be moved (`moves/view`) */
function Layer({ off, children }: { off: "back" | "near" | "front"; children?: ReactNode }) {
  const { cols, rows } = DESK_GRID;
  return (
    <svg data-off={off} viewBox={`0 0 ${cols} ${rows}`} className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden focusable="false">
      <image href={LAYERS[off]} width={cols} height={rows} preserveAspectRatio="none" style={{ imageRendering: "pixelated" }} />
      {children}
    </svg>
  );
}

/** what's up on the wall behind the desk */
export const Back = () => <Layer off="back" />;

/** the 3D printer, a little in front of the desk, and what moves on it, which starts
 *  afresh each `run` */
export const Near = ({ run, ...job }: { run: number } & ComponentProps<typeof PrinterJob>) => (
  <Layer off="near">
    <PrinterJob key={run} {...job} />
  </Layer>
);

/** the plant, in front of the desk, and the chair */
export const Front = (chair: ComponentProps<typeof DeskChair>) => (
  <Layer off="front">
    <DeskChair {...chair} />
  </Layer>
);

/** something to press or point at that goes with a layer */
export const InLayer = ({ off, children }: { off: "near" | "front"; children: ReactNode }) => (
  <div data-off={off} className="pointer-events-none absolute inset-0 *:pointer-events-auto">
    {children}
  </div>
);

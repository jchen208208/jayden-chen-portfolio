"use client";

import { useSyncExternalStore, type CSSProperties, type ReactNode, type Ref } from "react";
import CastStage, { type Scene, type Stage } from "../cast/CastStage";
import type { DesignProps } from "../FooterDesign";
import Peek from "../Peek";
import Foot from "./Foot";
import "../capsuleFooter.css";
import "./designs.css";

/** how wide the corner is, in art pixels: the widest move there is */
export const CORNER_W = 104;
/** where they stand in it */
export const STAND = 52;

const NARROW = "(max-width: 1120px)";
const watch = (fn: () => void) => {
  const m = window.matchMedia(NARROW);
  m.addEventListener("change", fn);
  return () => m.removeEventListener("change", fn);
};
/** screen px per art pixel: the desk's, or a size down where there's less room */
const usePx = () =>
  useSyncExternalStore(
    watch,
    () => (window.matchMedia(NARROW).matches ? 2 : 3),
    () => 3,
  );

/**
 * A footer with its words in columns, and one of the cast in the corner past
 * the end of them, standing on the floor (or behind it).
 */
export default function Corner({
  copyright,
  walk,
  rows,
  below = 0,
  make,
  up,
  children,
  ref,
}: DesignProps & {
  /** the room over the words, px. With them and the foot it has to come to
   *  380 at the least (`FOOTER_TUCK`, `DeskStage`), so 100 */
  walk: number;
  rows: number;
  below?: number;
  make: (stage: Stage) => Scene;
  up: () => void;
  /** what else is in the corner, given the size of its pixels */
  children?: (px: number) => ReactNode;
  ref?: Ref<HTMLDivElement>;
}) {
  const px = usePx();
  return (
    <div ref={ref} className="fd">
      <div className="cf" style={{ "--walk": `${walk}px` } as CSSProperties}>
        {/* they take up less than their moves do, which can reach over the
            end of the words for as long as they last */}
        <div className="cf-columns" style={{ marginRight: (CORNER_W - 14) * px }}>
          <Peek />
        </div>
        <CastStage px={px} rows={rows} below={below} make={make} className="absolute right-0 z-[2]" style={{ width: CORNER_W * px, bottom: -below * px }}>
          {children?.(px)}
        </CastStage>
      </div>
      <Foot up={up}>{copyright}</Foot>
    </div>
  );
}

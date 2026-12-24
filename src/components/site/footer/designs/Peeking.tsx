"use client";

import type { DesignProps } from "../FooterDesign";
import Corner from "./Corner";
import { makePeeking, PEEK_ROWS } from "./peekScene";
import { useUp } from "./useUp";

/** someone hiding behind the floor in the corner, like the creatures behind
 *  the Experience pictures (`desk/sections/critters.ts`) */
export default function Peeking({ copyright }: DesignProps) {
  const up = useUp();
  return <Corner copyright={copyright} walk={104} rows={PEEK_ROWS} make={makePeeking} up={up} />;
}

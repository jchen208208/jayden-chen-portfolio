"use client";

import dynamic from "next/dynamic";
import type { ComponentType, ReactNode } from "react";
import { useDesign, type DesignId } from "./choice";

export type DesignProps = {
  /** the © line, which knows the year from the server */
  copyright: ReactNode;
};

const DESIGN: Record<DesignId, ComponentType<DesignProps>> = {
  capsule: dynamic(() => import("./designs/Now")),
  lights: dynamic(() => import("./designs/LightsOut")),
  peek: dynamic(() => import("./designs/Peeking")),
  sign: dynamic(() => import("./designs/Sign")),
  pick: dynamic(() => import("./designs/RandomPick")),
};

/** whichever of the footer's designs is on (`choice.ts`) */
export default function FooterDesign(props: DesignProps) {
  const On = DESIGN[useDesign()];
  return <On {...props} />;
}

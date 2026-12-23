"use client";

import dynamic from "next/dynamic";
import { useDesign, type DesignId } from "./choice";
import "./footer.css";

const DESIGN = {
  drop: dynamic(() => import("./designs/Drop")),
  capsule: dynamic(() => import("./designs/Capsule")),
  photo: dynamic(() => import("./designs/Photo")),
  lift: dynamic(() => import("./designs/Lift")),
} satisfies Record<DesignId, unknown>;

/** whichever of the footer's designs is on (`choice.ts`) */
export default function FooterDesign() {
  const On = DESIGN[useDesign()];
  return <On />;
}

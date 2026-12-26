"use client";

import dynamic from "next/dynamic";
import type { ComponentType, ReactNode } from "react";
import { useDesign, type DesignId } from "./choice";

export type DesignProps = {
  /** the © line, which knows the year from the server */
  copyright: ReactNode;
};

const DESIGN: Record<DesignId, ComponentType<DesignProps>> = {
  books: dynamic(() => import("./designs/books/Books")),
  drawer: dynamic(() => import("./designs/drawer/Drawer")),
  lamp: dynamic(() => import("./designs/lamp/Lamp")),
};

/** whichever of the footer's designs is on (`choice.ts`) */
export default function FooterDesign(props: DesignProps) {
  const On = DESIGN[useDesign()];
  return <On {...props} />;
}

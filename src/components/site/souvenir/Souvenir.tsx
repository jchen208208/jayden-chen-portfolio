"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, type ComponentType } from "react";
import type { Kind } from "@/lib/souvenirs/types";
import { DEV, useChoice } from "./choice";
import SouvenirSwitch from "./SouvenirSwitch";
import "./souvenir.css";

/** each loads on its own, and only in the browser: their dates are the
 *  visitor's */
const DESIGN: Record<Kind, ComponentType> = {
  note: dynamic(() => import("./designs/Notes"), { ssr: false }),
  part: dynamic(() => import("./designs/Board"), { ssr: false }),
  print: dynamic(() => import("./designs/Prints"), { ssr: false }),
  commit: dynamic(() => import("./designs/Commits"), { ssr: false }),
  ball: dynamic(() => import("./designs/Balls"), { ssr: false }),
  photo: dynamic(() => import("./designs/Photos"), { ssr: false }),
};

/**
 * Something for a visitor to leave behind, to the right of the page's
 * sign-off (`DeskStage`), and what the ones before them left. Which it is
 * comes from `choice`. It's two screens down, so nothing's fetched for it
 * until the page is first scrolled.
 */
export default function Souvenir() {
  const { kind } = useChoice();
  const [near, setNear] = useState(false);
  useEffect(() => {
    const look = () => {
      if (window.scrollY <= 0) return;
      setNear(true);
      window.removeEventListener("scroll", look);
    };
    look();
    window.addEventListener("scroll", look, { passive: true });
    return () => window.removeEventListener("scroll", look);
  }, []);

  if (!kind) return null;
  const On = DESIGN[kind];
  return (
    <>
      <div className="sv">{near && <On key={kind} />}</div>
      {DEV && <SouvenirSwitch />}
    </>
  );
}

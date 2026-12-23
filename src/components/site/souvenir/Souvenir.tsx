"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { DEV } from "./choice";
import SouvenirSwitch from "./SouvenirSwitch";
import "./souvenir.css";

/** only in the browser: its dates are the visitor's */
const Spot = dynamic(() => import("./Spot"), { ssr: false });

/**
 * Something for a visitor to leave behind, a photo or a note, round the
 * page's sign-off (`DeskStage`), and what the ones before them left. It's
 * two screens down, so nothing's fetched for it until the page is first
 * scrolled.
 */
export default function Souvenir() {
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

  if (!DEV) return null;
  return (
    <>
      <div className="sv">{near && <Spot />}</div>
      {near && <SouvenirSwitch />}
    </>
  );
}

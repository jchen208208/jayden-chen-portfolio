"use client";

import { Panorama } from "../../panorama";
import { Scenes } from "./Scenes";
import { lab } from "./lab";

/** Development only: what's behind Experience's list, and each role's own page. */
export function Backdrop() {
  const { backdrop } = lab.use();
  return backdrop === "scenes" ? <Scenes /> : <Panorama />;
}

"use client";

import { useParams } from "next/navigation";
import { Panorama } from "../../panorama";
import { LANDSCAPES } from "./landscapes";
import { lab } from "./lab";
import "./experience.css";

/** Development only: what's behind Experience. Its list keeps the skyline, and each
 *  role's own page has a landscape. */
export function Backdrop() {
  const { slug } = useParams<{ slug?: string }>();
  const { page } = lab.use();
  const map = slug && page === "land" ? LANDSCAPES[slug] : undefined;
  if (!map) return <Panorama />;
  return (
    <div className="xp-land">
      <Panorama map={map} />
    </div>
  );
}

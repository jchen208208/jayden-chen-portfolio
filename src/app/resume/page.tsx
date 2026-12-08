import type { Metadata } from "next";
import { TrailheadResume } from "@/components/resume/themes/trailhead";
import { PROFILE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Jayden Chen — Résumé",
  description: `Résumé for ${PROFILE.name} — ${PROFILE.tagline}.`,
};

// Trailhead for now; the other themes stay on trial at /dev/resume-themes.
export default function ResumePage() {
  return <TrailheadResume />;
}

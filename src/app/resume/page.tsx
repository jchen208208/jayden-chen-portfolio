import type { Metadata } from "next";
import ResumeBody from "@/components/resume/ResumeBody";
import { PROFILE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Jayden Chen — Résumé",
  description: `Résumé for ${PROFILE.name} — ${PROFILE.tagline}.`,
};

export default function ResumePage() {
  return <ResumeBody />;
}

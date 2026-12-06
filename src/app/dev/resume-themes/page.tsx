import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ResumeThemeBoard from "@/components/resume/ResumeThemeBoard";

/**
 * Dev only: the résumé page in each theme on trial, a tab apiece, to pick
 * one. Delete this route (and the themes that lose) once one's picked.
 */

export const metadata: Metadata = { title: "Résumé themes (dev)", robots: { index: false } };

export default async function ResumeThemesPage({
  searchParams,
}: {
  searchParams: Promise<{ t?: string | string[] }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const { t } = await searchParams;
  return <ResumeThemeBoard initial={typeof t === "string" ? t : undefined} />;
}

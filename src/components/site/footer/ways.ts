import { PROFILE, SECTION_ORDER, SECTIONS } from "@/lib/site";

/** the ways on from the end of the page */
export type Way = { label: string; href: string; away?: boolean };
export const PAGES: readonly Way[] = SECTION_ORDER.map((id) => ({ label: SECTIONS[id].deskLabel, href: SECTIONS[id].route }));
export const ELSEWHERE: readonly Way[] = [
  { label: "GitHub", href: PROFILE.github, away: true },
  { label: "LinkedIn", href: PROFILE.linkedin, away: true },
  { label: "Résumé", href: PROFILE.resume },
];
export const EMAIL: Way = { label: PROFILE.email, href: `mailto:${PROFILE.email}` };

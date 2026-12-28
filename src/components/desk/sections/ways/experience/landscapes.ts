import type { StaticImageData } from "next/image";
import c3m from "@/assets/experience/backdrops/c3m.png";
import findver from "@/assets/experience/backdrops/findver.png";
import itTechnician from "@/assets/experience/backdrops/it-technician.png";
import privateTutor from "@/assets/experience/backdrops/private-tutor.png";
import trace from "@/assets/experience/backdrops/trace.png";
import uwSpais from "@/assets/experience/backdrops/uw-spais.png";
import webDeveloper from "@/assets/experience/backdrops/web-developer.png";

/** Each role's landscape, by its slug: a grey picture, white where every dot's lit.
 *  Stand-ins for now. `python scripts/backdrop.py <photo> <slug>` puts another in
 *  its place; where these came from is in the pictures' own folder (CREDITS.md). */
export const LANDSCAPES: Record<string, StaticImageData | undefined> = {
  // Mount Fuji and the Chureito Pagoda
  findver,
  // the Matterhorn over Lake Stellisee
  trace,
  // the hills along the Li River, Guilin
  c3m,
  // Moraine Lake
  "uw-spais": uwSpais,
  // Yosemite Valley
  "it-technician": itTechnician,
  // Monument Valley
  "web-developer": webDeveloper,
  // Machu Picchu
  "private-tutor": privateTutor,
};

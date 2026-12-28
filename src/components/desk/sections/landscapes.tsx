"use client";

import type { StaticImageData } from "next/image";
import { useParams } from "next/navigation";
import c3m from "@/assets/experience/backdrops/c3m.png";
import findver from "@/assets/experience/backdrops/findver.png";
import itTechnician from "@/assets/experience/backdrops/it-technician.png";
import privateTutor from "@/assets/experience/backdrops/private-tutor.png";
import trace from "@/assets/experience/backdrops/trace.png";
import uwSpais from "@/assets/experience/backdrops/uw-spais.png";
import webDeveloper from "@/assets/experience/backdrops/web-developer.png";
import { Panorama } from "./panorama";

/**
 * What's behind Experience: its list has the skyline, and each role's own page a
 * landscape, by its slug, drawn in the same dots.
 */

type Landscape = {
  /** a grey picture, white where every dot's lit. `python scripts/backdrop.py
   *  <photo> <slug>` puts another in its place */
  map: StaticImageData;
  /** whose photo it's from, where its licence asks for that to be said. (Where all
   *  of them came from is in the pictures' own folder: CREDITS.md) */
  credit?: { of: string; by: string; page: string; licence: string; terms: string };
};

const LANDSCAPES: Record<string, Landscape | undefined> = {
  findver: {
    map: findver,
    credit: {
      of: "Mount Fuji and the Chureito Pagoda",
      by: "Stjepko Krehula",
      page: "https://commons.wikimedia.org/wiki/File:Chureito_Pagoda_and_Mount_Fuji_2023-03-07.jpg",
      licence: "CC BY 4.0",
      terms: "https://creativecommons.org/licenses/by/4.0/",
    },
  },
  // the Matterhorn over Lake Stellisee
  trace: { map: trace },
  c3m: {
    map: c3m,
    credit: {
      of: "the Li River, Guilin",
      by: "swithland",
      page: "https://commons.wikimedia.org/wiki/File:Li_River_Guilin_China_-_panoramio_(4).jpg",
      licence: "CC BY 3.0",
      terms: "https://creativecommons.org/licenses/by/3.0/",
    },
  },
  // Moraine Lake
  "uw-spais": { map: uwSpais },
  "it-technician": {
    map: itTechnician,
    credit: {
      of: "Yosemite Valley",
      by: "Tim Wilson",
      page: "https://commons.wikimedia.org/wiki/File:Tunnel_view_(5957083048).jpg",
      licence: "CC BY 2.0",
      terms: "https://creativecommons.org/licenses/by/2.0/",
    },
  },
  // Monument Valley
  "web-developer": { map: webDeveloper },
  // Machu Picchu
  "private-tutor": { map: privateTutor },
};

export function ExperienceBackdrop() {
  const { slug } = useParams<{ slug?: string }>();
  const landscape = slug ? LANDSCAPES[slug] : undefined;
  if (!landscape) return <Panorama />;
  return (
    <div className="landscape">
      <Panorama map={landscape.map} />
    </div>
  );
}

/** whose photo is behind a role's page, if that has to be said. (There's no
 *  landscape in a window as narrow as a phone's: `.panorama`) */
export function LandscapeCredit({ slug }: { slug: string }) {
  const credit = LANDSCAPES[slug]?.credit;
  if (!credit) return null;
  const { of, by, page, licence, terms } = credit;
  return (
    <p className="landscape-credit">
      Background drawn from{" "}
      <a href={page} target="_blank" rel="noreferrer">
        a photo of {of}
      </a>{" "}
      by {by},{" "}
      <a href={terms} target="_blank" rel="noreferrer">
        {licence}
      </a>
    </p>
  );
}

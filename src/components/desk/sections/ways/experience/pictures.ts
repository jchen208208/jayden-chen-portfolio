import type { StaticImageData } from "next/image";
import c3m from "@/assets/experience/backdrops/c3m.png";
import findver from "@/assets/experience/backdrops/findver.png";
import itTechnician from "@/assets/experience/backdrops/it-technician.png";
import privateTutor from "@/assets/experience/backdrops/private-tutor.png";
import trace from "@/assets/experience/backdrops/trace.png";
import uwSpais from "@/assets/experience/backdrops/uw-spais.png";
import webDeveloper from "@/assets/experience/backdrops/web-developer.png";
import { EXPERIENCE } from "@/lib/site";
import { tonesOf, type Tones } from "./dots";

/** Each role's scene: a grey picture, white where every dot's lit. `python
 *  scripts/backdrop.py <photo> <slug>` puts a photo in place of a drawn one. */
const PICTURES: Record<string, StaticImageData> = {
  findver,
  trace,
  c3m,
  "uw-spais": uwSpais,
  "it-technician": itTechnician,
  "web-developer": webDeveloper,
  "private-tutor": privateTutor,
};

async function read({ src }: StaticImageData): Promise<Tones> {
  const img = new Image();
  img.src = src;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("no 2d context");
  ctx.drawImage(img, 0, 0);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return tonesOf(canvas.width, canvas.height, (i) => data[i * 4]);
}

/** what's been read already, so a page opened from the list has its scene at once */
const kept = new Map<string, Tones>();
let reading: Promise<Tones[]> | null = null;

/** every role's scene in the list's order, if they're all in */
export function scenes() {
  const all = EXPERIENCE.map(({ slug }) => kept.get(slug));
  return all.every((tones) => tones !== undefined) ? all : null;
}

export function readScenes() {
  reading ??= Promise.all(
    EXPERIENCE.map(async ({ slug }) => {
      const tones = await read(PICTURES[slug]);
      kept.set(slug, tones);
      return tones;
    }),
  );
  return reading;
}

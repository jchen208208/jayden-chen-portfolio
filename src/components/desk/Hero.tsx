import { PROFILE } from "@/lib/site";
import { Icon } from "@/components/site/icons";
import HeroLinks from "./links/HeroLinks";
import NameArt from "./name/NameArt";
import HeroTagline from "./tagline/HeroTagline";

/**
 * The title card: name, study line, what he does, résumé, socials. This is the site's only
 * contact surface — there is no separate contact section.
 */
export default function Hero() {
  return (
    <div className="flex flex-col items-center px-6 text-center">
      <p className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.04] py-1.5 pr-3.5 pl-3 font-mono text-[10px] uppercase tracking-[0.25em] text-white/75 sm:text-[11px]">
        <Icon name="hardHat" size={15} className="text-white" />
        Under construction
      </p>
      {/* the name, spelled out in pixel-art objects */}
      <h1>
        <span className="sr-only">{PROFILE.name}</span>
        <NameArt text="Jayden Chen" />
      </h1>
      {/* where he studies and what he works on */}
      <HeroTagline />
      <HeroLinks />

      <p className="mt-5 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-white/25">
        Scroll
        <span aria-hidden className="scroll-cue">
          ↓
        </span>
      </p>
    </div>
  );
}

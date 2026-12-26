import Image from "next/image";
import type { CSSProperties } from "react";
import { ZoomButton } from "@/components/focus/ZoomButton";
import type { Project } from "@/lib/site";
import { INK, toPaths } from "./pixelArt";
import { ROTOM_DEX, ROTOM_SCREEN } from "./rotomDexArt";
import { ShotPlaceholder } from "./shared";

const W = ROTOM_DEX[0].length;
const H = ROTOM_DEX.length;
const PATHS = toPaths(ROTOM_DEX);

/** a length in art pixels, as a share of the art's width or height */
const share = (v: number, of: number) => `${(v / of) * 100}%`;

/**
 * RotomShell's own page shows it in its app's window, the Rotom Dex, in
 * place of the program window the other projects use (`ProjectWindow`; its
 * card in the Projects grid keeps that). The Dex is pixel art in the theme's
 * light (`rotomDexArt.ts`). The picture (`pageImage`, the app's own screen)
 * sits in the Dex's screen, under the art, which rounds its corners; a click
 * opens the app's whole window over the page (`openImage`). Dim
 * until the page lights it (`.proj-lit`), like the program window.
 */
export function RotomWindow({
  project: p,
  sizes,
  eager = false,
}: {
  project: Project;
  sizes: string;
  eager?: boolean;
}) {
  const s = ROTOM_SCREEN;
  const opens = p.openImage ?? p.pageImage;
  const screen: CSSProperties = {
    left: share(s.x, W),
    top: share(s.y, H),
    width: share(s.w, W),
    height: share(s.h, H),
  };

  return (
    <div className="rotom-window" style={{ aspectRatio: `${W} / ${H}` }}>
      <div className="rotom-screen" style={screen}>
        {p.pageImage ? (
          <Image
            src={p.pageImage}
            alt={p.name}
            fill
            loading={eager ? "eager" : undefined}
            sizes={sizes}
            className="object-cover"
          />
        ) : (
          <ShotPlaceholder slug={`${p.slug}-screen`} />
        )}
        <div className="proj-shade" />
      </div>
      <svg aria-hidden viewBox={`0 0 ${W} ${H}`} shapeRendering="crispEdges" className="rotom-art">
        {PATHS.map((stroke) => (
          <path key={stroke.letter} d={stroke.d} fill={INK[stroke.letter]} />
        ))}
      </svg>
      {opens && <ZoomButton image={opens} alt={p.name} />}
    </div>
  );
}

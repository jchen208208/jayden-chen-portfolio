import Link from "next/link";
import type { CSSProperties } from "react";
import { PROFILE } from "@/lib/site";
import { END_MS } from "../intro";
// (first, as what each one adds goes over it)
import "./links.css";
import { Folder } from "./folder";
import { GitHub, LinkedIn } from "./logos";

/**
 * The hero's buttons: GitHub's logo and LinkedIn's (`logos.tsx`), and between
 * them the résumé, a folder with the word on it (`folder.tsx`). They come in one
 * after another, quickly, as the name and the tagline are finishing, each in a way
 * of its own: the cat pops its head up, the folder lands and its page jumps, and
 * the chat bubble springs open.
 *
 * All of that is CSS. It's only the art in a link that moves, never the link:
 * `DeskStage` measures the résumé's.
 */

/** each one starts this long after the last, ms */
const NEXT_MS = 120;
/** and the first, late enough that the third is done at `END_MS`: it takes 380ms
 *  (`hl-open` in logos.css), and the other two are done by then */
const START_MS = END_MS - 2 * NEXT_MS - 380;

const nth = (n: number) => ({ className: "hl", style: { "--wait": `${START_MS + n * NEXT_MS}ms` } as CSSProperties });
const AWAY = { target: "_blank", rel: "noreferrer" };

export default function HeroLinks() {
  return (
    <div className="hl-row">
      <a href={PROFILE.github} aria-label="GitHub" {...AWAY} {...nth(0)}>
        <GitHub />
      </a>
      <Link href={PROFILE.resume} {...nth(1)}>
        <Folder />
      </Link>
      <a href={PROFILE.linkedin} aria-label="LinkedIn" {...AWAY} {...nth(2)}>
        <LinkedIn />
      </a>
    </div>
  );
}

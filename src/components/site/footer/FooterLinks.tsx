import Link from "next/link";
import { PROFILE, SECTION_ORDER, SECTIONS } from "@/lib/site";
import { Icon } from "../icons";
import { Copy, Peeking, WORD } from "./Peek";
import type { ThingId } from "./peekArt";

/** a link off the site, saying so */
function Out({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={WORD}>
      {children}
      <Icon name="openInNew" size={13} className="ml-1 inline align-[-0.05em] opacity-60" />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

/** who this was, for the left of a footer's words */
export function Who() {
  return (
    <div>
      <p className="font-title text-3xl leading-9 font-semibold text-ink">{PROFILE.name}</p>
      <p className="pk-study mt-1 text-base leading-7 whitespace-nowrap">
        <b>{PROFILE.program}</b> at the University of <b>Waterloo</b>
      </p>
    </div>
  );
}

/** the ways out of the site, and the address: things drop from under them */
export function Elsewhere() {
  return (
    <nav aria-label="Elsewhere" className="flex items-baseline gap-7">
      <Peeking id="github" under>
        <Out href={PROFILE.github}>GitHub</Out>
      </Peeking>
      <Peeking id="linkedin" under>
        <Out href={PROFILE.linkedin}>LinkedIn</Out>
      </Peeking>
      <Peeking id="resume" under>
        <Link href={PROFILE.resume} className={WORD}>
          Résumé
        </Link>
      </Peeking>
    </nav>
  );
}

/** a footer's words in two rows: the desk's sections, whose things rise over
 *  them (unless the design has a place of its own for those), and everything
 *  else, whose things drop from under */
export default function FooterLinks({ sections = true }: { sections?: boolean }) {
  return (
    <div className="relative z-10 flex flex-wrap items-end justify-between gap-x-8 gap-y-5 pt-12 pb-7 whitespace-nowrap">
      <Who />
      <div className="flex flex-col items-end gap-3">
        {sections && (
          <nav aria-label="Explore" className="flex items-baseline gap-9">
            {SECTION_ORDER.map((id) => (
              <Peeking key={id} id={id as ThingId} over>
                <Link href={SECTIONS[id].route} className={WORD}>
                  {SECTIONS[id].deskLabel}
                </Link>
              </Peeking>
            ))}
          </nav>
        )}
        <div className="flex items-baseline gap-7">
          <Elsewhere />
          <div className="flex items-baseline gap-3">
            <Peeking id="email" under>
              <a href={`mailto:${PROFILE.email}`} className={WORD}>
                {PROFILE.email}
              </a>
            </Peeking>
            <Copy className="" label="Copy" />
          </div>
        </div>
      </div>
    </div>
  );
}

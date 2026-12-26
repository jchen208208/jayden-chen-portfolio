"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { PROFILE, SECTION_ORDER, SECTIONS } from "@/lib/site";
import type { FigureHandle } from "../cast/Figure";
import { shuffled } from "../cast/shuffled";
import { NAMES, type Name } from "../cast/sprites";
import { useUp } from "../useUp";
import { AWAY, COVER, FRONT, HOLDER, OBI, OPEN, RIBBON, stamped, VOLUMES } from "./art";
import { Art, PX, Stood } from "./Bits";
import { Hexagons, LeftEnd } from "./Ends";
import "./books.css";

type VolumeId = keyof typeof VOLUMES;

/** who's out on the shelf: three of them, others each time the page is loaded */
let out: Name[] | null = null;
const whoIsOut = () => (out ??= shuffled(NAMES).slice(0, 3));
const never = () => () => {};
const useOut = () => useSyncExternalStore(never, whoIsOut, () => null);

/** a book, and what's stamped on it: in greys, then in the light (books.css) */
function Volume({ id }: { id: VolumeId }) {
  const { rows, trim, lit } = VOLUMES[id];
  return (
    <>
      <Art rows={rows} />
      <Art rows={trim} className="bk-trim" />
      <Art rows={lit} className="bk-lit" />
    </>
  );
}

const sized = (id: VolumeId, x = 0): CSSProperties => ({ width: VOLUMES[id].w * PX, height: VOLUMES[id].h * PX, marginLeft: x * PX });

/** a book of a stack that's a link: `x` is how far along it's been put down */
function Book({ id, href, x, at, onPoint, children, on }: { id: VolumeId; href: string; x: number; at: number; onPoint?: () => void; children: ReactNode; on?: ReactNode }) {
  const inside = (
    <>
      <Volume id={id} />
      <span className="bk-title" style={{ left: at * PX }}>
        {children}
      </span>
    </>
  );
  const props = { className: "bk-spine", onPointerEnter: onPoint, onFocus: onPoint };
  return (
    <li className="bk-book" style={sized(id, x)}>
      {href.startsWith("/") ? (
        <Link href={href} {...props}>
          {inside}
        </Link>
      ) : (
        <a href={href} target="_blank" rel="noreferrer" {...props}>
          {inside}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      )}
      {on}
    </li>
  );
}

/** a group of them, and its name on the edge of the shelf under it */
function Group({ title, className = "", children }: { title: string; className?: string; children: ReactNode }) {
  const id = `footer-${title.toLowerCase()}`;
  return (
    <nav aria-labelledby={id} className={`relative ${className}`}>
      <h2 id={id} className="bk-holder">
        <Art rows={HOLDER} />
        <span>{title}</span>
      </h2>
      {children}
    </nav>
  );
}

const Out = () => <Art rows={AWAY} className="ml-[9px]" />;

/** where each book of a stack's been put down, and where its title starts, in
 *  art pixels */
const SPOT: Record<string, { x: number; at: number }> = {
  projects: { x: 5, at: 13 },
  experience: { x: 0, at: 17 },
  skills: { x: 6, at: 14 },
  about: { x: 2, at: 18 },
};

/** the address, copied: a notebook with nothing else to say */
function CopyBook() {
  const [said, setSaid] = useState("");
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = async () => {
    let next = "Copied";
    try {
      await navigator.clipboard.writeText(PROFILE.email);
    } catch {
      next = "Couldn't copy";
    }
    setSaid(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSaid(""), 1600);
  };
  return (
    <div className="bk-book bk-copy" data-said={said || undefined} style={sized("copy", 5)}>
      <button type="button" onClick={copy} className="bk-spine">
        <Volume id="copy" />
        <span className="bk-title" style={{ left: 6 * PX }} aria-hidden={!!said}>
          {said || "Copy email"}
        </span>
      </button>
      <span aria-live="polite" className="sr-only">
        {said}
      </span>
    </div>
  );
}

/**
 * The bottom shelf of the room's bookcase, under the one with the souvenirs
 * and as wide as the window: every link's a book lying on it with its title
 * down the spine, his name's on the big one facing out. The words keep to the
 * desk's width; past them there's something else at each end (`Ends`), and
 * three of the cast stand about.
 */
export default function Books({
  copyright,
}: {
  /** the © line, which knows the year from the server */
  copyright: ReactNode;
}) {
  const up = useUp();
  const who = useOut();
  const [onGithub, inHexagon] = [useRef<FigureHandle>(null), useRef<FigureHandle>(null)];
  return (
    <div className="bk">
      <div className="bk-row">
        <LeftEnd who={who?.[0]} />

        <div className="bk-cover" style={{ width: COVER[0].length * PX, height: COVER.length * PX }}>
          <Art rows={COVER} />
          <p className="bk-name">
            <span className="sr-only">{PROFILE.name}</span>
            {PROFILE.name.split(" ").map((word) => (
              <Art key={word} rows={stamped(word)} />
            ))}
          </p>
          <p className="bk-obi" style={{ top: OBI.y * PX, height: OBI.h * PX, width: (FRONT + 2) * PX }}>
            {PROFILE.program} at the University of Waterloo
          </p>
        </div>

        <Group title="Explore">
          <ul>
            {SECTION_ORDER.map((id) => (
              <Book key={id} id={id as VolumeId} href={SECTIONS[id].route} {...SPOT[id]} on={id === "projects" && <Art rows={OPEN} className="bk-open" />}>
                {SECTIONS[id].deskLabel}
              </Book>
            ))}
          </ul>
          <Art rows={RIBBON} className="bk-ribbon" />
        </Group>

        <Group title="Elsewhere">
          <ul>
            <Book id="github" href={PROFILE.github} x={5} at={16} onPoint={() => onGithub.current?.play()} on={<Stood ref={onGithub} who={who?.[1]} x={87} y={VOLUMES.github.h * PX} />}>
              GitHub
              <Out />
            </Book>
            <Book id="linkedin" href={PROFILE.linkedin} x={0} at={9}>
              LinkedIn
              <Out />
            </Book>
            <Book id="resume" href={PROFILE.resume} x={1} at={14}>
              Résumé
            </Book>
          </ul>
        </Group>

        <Group title="Contact" className="flex flex-col-reverse">
          <div className="bk-book bk-tome" style={sized("contact")}>
            <Volume id="contact" />
            <p>Got a role or a question?</p>
            <a href={`mailto:${PROFILE.email}`} onPointerEnter={() => inHexagon.current?.play()} onFocus={() => inHexagon.current?.play()}>
              {PROFILE.email}
            </a>
          </div>
          <CopyBook />
        </Group>

        <Hexagons who={who?.[2]} ref={inHexagon} />
      </div>

      <div aria-hidden className="bk-shelf" />
      <div className="flex h-[63px] items-center gap-7 text-[1.25rem] leading-none">
        <p>{copyright}</p>
        <button type="button" onClick={up} className="bk-up">
          Back to top <span aria-hidden>↑</span>
        </button>
      </div>
    </div>
  );
}

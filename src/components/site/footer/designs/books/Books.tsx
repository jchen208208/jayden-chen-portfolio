"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode, type Ref } from "react";
import { DESK_FILL } from "@/components/desk/pixel/palette";
import { toPaths } from "@/components/desk/sections/pixelArt";
import { PROFILE, SECTION_ORDER, SECTIONS } from "@/lib/site";
import { Icon } from "../../../icons";
import Figure, { type FigureHandle } from "../../cast/Figure";
import { shuffled } from "../../cast/turns";
import { NAMES, sizeOf, type Name } from "../../cast/sprites";
import type { DesignProps } from "../../FooterDesign";
import { useUp } from "../useUp";
import { base, COVER, FRONT, HOLDER, OBI, OPEN, RIBBON, VOLUMES } from "./art";
import "./books.css";

/** screen px per art pixel: the souvenirs' shelf's, right above */
const PX = 2;

type VolumeId = keyof typeof VOLUMES;

/** who's out on the shelf: three of them, others each time the page is loaded */
let out: Name[] | null = null;
const whoIsOut = () => (out ??= shuffled(NAMES).slice(0, 3));
const never = () => () => {};
const useOut = () => useSyncExternalStore(never, whoIsOut, () => null);

function Art({ rows, className }: { rows: readonly string[]; className?: string }) {
  const [w, h] = [rows[0].length, rows.length];
  return (
    <svg aria-hidden viewBox={`0 0 ${w} ${h}`} width={w * PX} height={h * PX} shapeRendering="crispEdges" className={`bk-art ${className ?? ""}`}>
      {toPaths(rows, DESK_FILL).map(({ letter, d }) => (
        <path key={letter} d={d} fill={DESK_FILL[letter]} />
      ))}
    </svg>
  );
}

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

/** a figurine on its base, the middle of it `x` px along whatever it's on */
function Stood({ who, x, y = 0, ref }: { who?: Name; x: number; y?: number; ref?: Ref<FigureHandle> }) {
  if (!who) return null;
  const { w } = sizeOf(who);
  // as wide as its feet need, and an even number, so it's square under them
  const wide = Math.round(w * 0.38) * 2;
  return (
    <div className="absolute z-[3] flex flex-col items-center" style={{ left: Math.round(x - (w * PX) / 2), bottom: y, width: w * PX }}>
      <Figure ref={ref} who={who} px={PX} className="relative z-[1]" />
      <div style={{ marginLeft: (w - wide) % 2 ? PX : 0 }}>
        <Art rows={base(wide)} />
      </div>
    </div>
  );
}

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

const Out = () => <Icon name="openInNew" size={13} className="ml-1.5 inline align-[-0.05em] opacity-60" />;

/** where each book of a stack's been put down, and where its title starts, in
 *  art pixels */
const SPOT: Record<string, { x: number; at: number }> = {
  projects: { x: 5, at: 16 },
  experience: { x: 0, at: 25 },
  skills: { x: 7, at: 17 },
  about: { x: 2, at: 21 },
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
    <div className="bk-book bk-copy" data-said={said || undefined} style={sized("copy", 8)}>
      <button type="button" onClick={copy} className="bk-spine">
        <Volume id="copy" />
        <span className="bk-title" style={{ left: 11 * PX }} aria-hidden={!!said}>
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
 * The bottom shelf of the room's bookcase, under the one with the souvenirs:
 * every link's a book lying on it with its title down the spine, his name's
 * on the big one facing out, and three of the cast stand about on it.
 */
export default function Books({ copyright }: DesignProps) {
  const up = useUp();
  const who = useOut();
  const [onGithub, onContact] = [useRef<FigureHandle>(null), useRef<FigureHandle>(null)];
  return (
    <div className="bk">
      <div className="bk-row">
        <div className="bk-cover" style={{ width: COVER[0].length * PX, height: COVER.length * PX }}>
          <Art rows={COVER} />
          <p className="bk-name">{PROFILE.name}</p>
          <p className="bk-obi" style={{ top: OBI.y * PX, height: OBI.h * PX, width: FRONT * PX }}>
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
          <Stood who={who?.[0]} x={221} />
        </Group>

        <Group title="Elsewhere">
          <ul>
            <Book id="github" href={PROFILE.github} x={9} at={18} onPoint={() => onGithub.current?.play()} on={<Stood ref={onGithub} who={who?.[1]} x={108} y={VOLUMES.github.h * PX} />}>
              GitHub
              <Out />
            </Book>
            <Book id="linkedin" href={PROFILE.linkedin} x={0} at={13}>
              LinkedIn
              <Out />
            </Book>
            <Book id="resume" href={PROFILE.resume} x={3} at={13}>
              Résumé
            </Book>
          </ul>
        </Group>

        <Group title="Contact" className="flex flex-col-reverse">
          <div className="bk-book bk-tome" style={sized("contact")}>
            <Volume id="contact" />
            <p>Got a role or a question?</p>
            <a href={`mailto:${PROFILE.email}`} onPointerEnter={() => onContact.current?.play()} onFocus={() => onContact.current?.play()}>
              {PROFILE.email}
            </a>
          </div>
          <CopyBook />
          <Stood ref={onContact} who={who?.[2]} x={222} y={VOLUMES.contact.h * PX} />
        </Group>
      </div>

      <div aria-hidden className="bk-shelf" />
      <div className="flex h-[63px] items-center gap-7 text-sm">
        <p>{copyright}</p>
        <button type="button" onClick={up} className="bk-up">
          Back to top <span aria-hidden>↑</span>
        </button>
      </div>
    </div>
  );
}

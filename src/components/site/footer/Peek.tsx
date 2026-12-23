"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { DESK_FILL } from "@/components/desk/pixel/palette";
import { toPaths } from "@/components/desk/sections/pixelArt";
import { PROFILE, SECTION_ORDER, SECTIONS } from "@/lib/site";
import { Icon } from "../icons";
import { THINGS, type Thing, type ThingId } from "./peekArt";
import "./peek.css";

/** screen px per art pixel here: the things are small enough to want 3 */
const PX = 3;

/** how long (ms) a thing takes over its move: once it's started it stays up
 *  for all of it, however briefly the word was touched */
const PLAY = 1600;

function Art({ thing, id }: { thing: Thing; id: string }) {
  return (
    <svg
      className="pk-thing"
      viewBox={`0 0 ${thing.w} ${thing.h}`}
      width={thing.w * PX}
      height={thing.h * PX}
      shapeRendering="crispEdges"
    >
      {thing.parts.map(({ rows, x = 0, y = 0, move, clip }, i) => {
        const art = (
          <g className={move}>
            <g transform={`translate(${x} ${y})`}>
              {toPaths(rows, DESK_FILL).map(({ letter, d }) => (
                <path key={letter} d={d} fill={DESK_FILL[letter]} />
              ))}
            </g>
          </g>
        );
        if (clip === undefined) return <g key={i}>{art}</g>;
        const cut = `pk-${id}-${i}`;
        return (
          <g key={i} clipPath={`url(#${cut})`}>
            <clipPath id={cut}>
              <rect x={0} y={-4} width={thing.w} height={clip + 4} />
            </clipPath>
            {art}
          </g>
        );
      })}
    </svg>
  );
}

/** a word with something behind it, up beside it while it's hovered or
 *  focused — or out from `under` its line, or up `over` the word, where
 *  there's no room beside it */
export function Peeking({ id, under, over, children }: { id: ThingId; under?: boolean; over?: boolean; children: ReactNode }) {
  const [up, setUp] = useState(false);
  const since = useRef(0);
  const held = useRef({ pointer: false, focus: false });
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const hold = (by: "pointer" | "focus", on: boolean) => {
    held.current[by] = on;
    window.clearTimeout(timer.current);
    if (held.current.pointer || held.current.focus) {
      if (!up) since.current = Date.now();
      setUp(true);
    } else {
      timer.current = window.setTimeout(() => setUp(false), Math.max(0, since.current + PLAY - Date.now()));
    }
  };

  const thing = THINGS[id];
  return (
    <span
      className="pk"
      data-up={up || undefined}
      data-under={under || undefined}
      data-over={over || undefined}
      style={{ "--w": `${thing.w * PX}px` } as CSSProperties}
      onPointerEnter={() => hold("pointer", true)}
      onPointerLeave={() => hold("pointer", false)}
      // a click leaves the focus behind too, which shouldn't keep it up
      onFocus={(e) => e.target.matches(":focus-visible") && hold("focus", true)}
      onBlur={() => hold("focus", false)}
    >
      {children}
      <span aria-hidden className="pk-line" />
      <span aria-hidden className="pk-window">
        <Art thing={thing} id={id} />
      </span>
    </span>
  );
}

function Column({ title, children }: { title: string; children: ReactNode }) {
  const id = `footer-${title.toLowerCase()}`;
  return (
    <nav aria-labelledby={id}>
      <h2 id={id} className="mb-4 text-[13px] leading-4 font-bold tracking-[0.2em] text-[var(--glow)] uppercase">
        {title}
      </h2>
      {children}
    </nav>
  );
}

export const WORD = "pk-link font-title text-xl leading-7 font-medium";

function External({ id, href, children }: { id: ThingId; href: string; children: ReactNode }) {
  return (
    <Peeking id={id}>
      <a href={href} target="_blank" rel="noreferrer" className={WORD}>
        {children}
        <Icon name="openInNew" size={13} className="ml-1 inline align-[-0.05em] opacity-60" />
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </Peeking>
  );
}

/** the address, copied — for anyone whose mail link goes nowhere */
export function Copy({ className = "mt-3", label = "Copy email" }: { className?: string; label?: string }) {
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
    <div className={`${className} relative flex items-center gap-3 text-sm`}>
      <button type="button" onClick={copy} aria-label="Copy email" className="pk-copy min-w-[4.25rem] cursor-pointer px-2.5 py-0.5">
        {said || label}
      </button>
      <span aria-live="polite" className="sr-only">
        {said}
      </span>
    </div>
  );
}

/** the footer's words with something small behind every link */
export default function Peek() {
  return (
    <div className="flex flex-wrap justify-between gap-x-10 gap-y-8">
      <div>
        <p className="font-title text-3xl leading-9 font-semibold text-ink">{PROFILE.name}</p>
        <p className="pk-study mt-3 text-[17px] leading-7">
          <b>{PROFILE.program}</b> at the
          <br />
          University of <b>Waterloo</b>
        </p>
      </div>

      <Column title="Explore">
        <ul className="space-y-3.5">
          {SECTION_ORDER.map((id) => (
            <li key={id} className="h-7">
              <Peeking id={id as ThingId}>
                <Link href={SECTIONS[id].route} className={WORD}>
                  {SECTIONS[id].deskLabel}
                </Link>
              </Peeking>
            </li>
          ))}
        </ul>
      </Column>

      <Column title="Elsewhere">
        <ul className="space-y-3.5">
          <li className="h-7">
            <External id="github" href={PROFILE.github}>
              GitHub
            </External>
          </li>
          <li className="h-7">
            <External id="linkedin" href={PROFILE.linkedin}>
              LinkedIn
            </External>
          </li>
          <li className="h-7">
            <Peeking id="resume">
              <Link href={PROFILE.resume} className={WORD}>
                Résumé
              </Link>
            </Peeking>
          </li>
        </ul>
      </Column>

      <Column title="Contact">
        <p className="text-[15px] leading-7">Got a role or a question? Say hello.</p>
        <div className="mt-3.5">
          <Peeking id="email" under>
            <a href={`mailto:${PROFILE.email}`} className={`${WORD} border-b-2 border-[var(--glow)]/60`}>
              {PROFILE.email}
            </a>
          </Peeking>
        </div>
        <Copy />
      </Column>
    </div>
  );
}

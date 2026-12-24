"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref, type RefObject, type SyntheticEvent } from "react";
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
 *  focused — or out from `under` its line, where there's no room beside it */
function Peeking({ id, under, children }: { id: ThingId; under?: boolean; children: ReactNode }) {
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

/** a column of the footer, the line along its top the one the cast walk on
 *  (`capsule/machineScene`) — which moves it, so it's handed out by `ref` */
function Column({ title, onPoint, ref, children }: { title?: string; onPoint?: () => void; ref: Ref<HTMLDivElement>; children: ReactNode }) {
  const id = `footer-${title?.toLowerCase()}`;
  const linked = (e: SyntheticEvent) => (e.target as Element).closest("a") && onPoint?.();
  return (
    <div ref={ref} className="pk-column" onPointerOver={linked} onFocus={linked}>
      {title ? (
        <nav aria-labelledby={id}>
          <h2 id={id} className="mb-3.5 text-[13px] leading-4 font-bold tracking-[0.2em] text-[var(--glow)] uppercase">
            {title}
          </h2>
          {children}
        </nav>
      ) : (
        children
      )}
    </div>
  );
}

const WORD = "pk-link font-title text-xl leading-7 font-medium";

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
function Copy() {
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
    <div className="mt-3 flex items-center gap-3 text-sm">
      <button type="button" onClick={copy} className="pk-copy cursor-pointer px-2.5 py-0.5">
        Copy email
      </button>
      <span aria-live="polite" className="text-[var(--glow-pale)]">
        {said}
      </span>
    </div>
  );
}

/** the footer's words, in columns, with something small behind every link.
 *  `onPoint` says which column's link is being pointed at */
export default function Peek({ columns, onPoint }: { columns?: RefObject<(HTMLElement | null)[]>; onPoint?: (column: number) => void }) {
  const nth = (i: number) => ({
    ref: (el: HTMLDivElement | null) => {
      if (columns) columns.current[i] = el;
    },
    onPoint: () => onPoint?.(i),
  });
  return (
    <>
      <Column {...nth(0)}>
        <p className="font-title text-3xl leading-8 font-semibold text-ink">{PROFILE.name}</p>
        <p className="pk-study mt-2.5 text-base leading-7 whitespace-nowrap">
          <b>{PROFILE.program}</b> at the
          <br />
          University of <b>Waterloo</b>
        </p>
      </Column>

      <Column title="Explore" {...nth(1)}>
        <ul className="space-y-3">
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

      <Column title="Elsewhere" {...nth(2)}>
        <ul className="space-y-3">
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

      <Column title="Contact" {...nth(3)}>
        <p className="text-[15px] leading-7">Got a role or a question?</p>
        <div className="mt-2">
          <Peeking id="email" under>
            <a href={`mailto:${PROFILE.email}`} className="pk-link border-b-2 border-[var(--glow)]/60 font-title text-lg leading-7 font-medium">
              {PROFILE.email}
            </a>
          </Peeking>
        </div>
        <Copy />
      </Column>
    </>
  );
}

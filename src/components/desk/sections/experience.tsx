"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { EXPERIENCE, type Role } from "@/lib/site";
import { markFromList } from "@/lib/experienceNav";
import { useSlotReel, type ReelTiming } from "@/hooks/useSlotReel";
import { castFor } from "./critters";
import { Peeker, PixelBorder } from "./PixelFrame";
import { ShotPlaceholder, type SectionCard } from "./shared";
import { ExperienceTrial } from "./trial";

/**
 * Experience is one column down the middle: a card per role, each just its
 * picture with its title and dates under it. A click opens the role's own page
 * (`/experience/{slug}`, `RolePage`) with the whole story.
 *
 * At rest each picture is grey and dim. Hovering a card brings it up into
 * colour, and it hops and swings on an elastic overshoot like a Projects
 * window; the title slides a little right and the dates spin like the desk screens' slot reels before landing in
 * amber. All of it is CSS (`.xp-*` in globals.css); only the reel is script.
 *
 * Each picture has a pixel-art border with little bumps, and its own little
 * creature hiding behind it (`PixelFrame`, art in `critters.ts`): ears and
 * eyes over the top edge at rest, popping up to hook its paws over the
 * border when lit.
 *
 * Either side of the column, the panorama (`panorama.tsx`) fills the black.
 */

/** a picture about as wide as the EXPERIENCE heading over it (~33rem, once
 *  the list's and the card's padding are taken off) */
const LIST_MAX_WIDTH = "38rem";

/** px between the EXPERIENCE heading's box and the list, in the desk view —
 *  a little further than other sections' rows. The first picture ends up ~130px under
 *  the letters (the heading's box runs ~20px below them, and each card has
 *  10px of padding on top). */
const GAP_UNDER_HEADER = 100;

/** px the EXPERIENCE heading sits lower than other sections' headings, in
 *  the desk view (the list moves down with it) */
const HEADER_DROP = 24;

/** the dates' spin on hover — quicker than the desk screens' load-in.
 *  Module-level: `useSlotReel` restarts if this changes identity. */
const CARD_REEL: ReelTiming = {
  firstLandMs: 110,
  landWindowMs: 320,
  jitterMs: 15,
  fastMs: 40,
  slowMs: 130,
  decelMs: 200,
};

/** "FinDVer · June 2026 – Present" */
export function roleWhen(role: Role) {
  const dates = `${role.start} – ${role.end}`;
  return role.project ? `${role.project} · ${dates}` : dates;
}

/** a role's picture in its frame — in colour whenever an ancestor is lit
 *  (`.xp-card` hovered, or `.xp-lit`) — with its border and its creature,
 *  which are picked by the role's place in the list */
export function RoleShot({
  role,
  index,
  sizes,
  eager = false,
}: {
  role: Role;
  index: number;
  sizes: string;
  eager?: boolean;
}) {
  const cast = castFor(index);
  return (
    <span className="xp-shot">
      <Peeker cast={cast} />
      <span className="xp-frame">
        <span className="xp-photo">
          {role.image ? (
            <Image
              src={role.image}
              alt=""
              fill
              loading={eager ? "eager" : undefined}
              sizes={sizes}
              className="object-cover"
            />
          ) : (
            <ShotPlaceholder slug={role.slug} />
          )}
        </span>
      </span>
      <PixelBorder cast={cast} />
    </span>
  );
}

function RoleCard({ role, index }: { role: Role; index: number }) {
  // bumped on each hover (or keyboard focus) — every bump spins the dates
  const [spins, setSpins] = useState(0);
  const when = useSlotReel(roleWhen(role), { play: spins, timing: CARD_REEL });

  return (
    <li className="xp-item" style={{ "--i": index } as CSSProperties}>
      <Link
        href={`/experience/${role.slug}`}
        onClick={markFromList}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") setSpins((n) => n + 1);
        }}
        onFocus={(e) => {
          if (e.currentTarget.matches(":focus-visible")) setSpins((n) => n + 1);
        }}
        className="xp-card flex flex-col gap-2.5 px-5 py-2.5"
      >
        <RoleShot
          role={role}
          index={index}
          sizes="(min-width: 640px) 34rem, 100vw"
          eager={index === 0}
        />
        <span className="flex min-w-0 flex-col gap-2.5">
          <span className="xp-title font-title text-2xl uppercase leading-tight tracking-wide">
            {role.role}
          </span>
          {/* the reel's text is decoration while it spins — the real dates
              are what's read out */}
          <span className="xp-when font-screen text-xl uppercase leading-none">
            <span aria-hidden>{when}</span>
            <span className="sr-only">{roleWhen(role)}</span>
          </span>
          <span aria-hidden className="xp-go font-mono text-xs uppercase tracking-wide">
            View →
          </span>
        </span>
      </Link>
    </li>
  );
}

function ExperienceList() {
  return (
    // capped here too, so the stacked page's wider column keeps the same size
    <ul className="flex w-full max-w-[38rem] flex-col gap-12 px-[3%] pb-4">
      {EXPERIENCE.map((role, i) => (
        <RoleCard key={role.slug} role={role} index={i} />
      ))}
    </ul>
  );
}

export function experienceCards(): SectionCard[] {
  return [
    {
      key: "experience",
      title: "",
      body: (
        <>
          <ExperienceList />
          {ExperienceTrial && <ExperienceTrial />}
        </>
      ),
      maxWidth: LIST_MAX_WIDTH,
      bare: true,
      fitContent: true,
      ownEntrance: true,
      gapAbove: GAP_UNDER_HEADER,
      headerDrop: HEADER_DROP,
    },
  ];
}

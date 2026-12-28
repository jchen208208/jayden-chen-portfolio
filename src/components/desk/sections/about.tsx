"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import type { CSSProperties } from "react";
import crest from "@/assets/waterloo-crest.png";
import { PROFILE } from "@/lib/site";
import { pen } from "./hand/font";
import { HOLD } from "./next/chain/links";
import { Passage } from "./passage/Passage";
import { PhotoTrail } from "./photoTrail";
import type { CardOptions, SectionCard } from "./shared";

// (it's a long way down, and all drawings: the page doesn't wait for it, or come
// with it)
const Chain = dynamic(() => import("./next/chain/Chain").then((m) => m.Chain), { ssr: false });

/**
 * About, top to bottom: a few lines of intro; a roll of film, sliding across
 * the screen (`contactSheet.tsx` — negatives that develop on hover and lift out
 * as prints that come alive); through a laurel wreath (`passage/Passage.tsx`)
 * to a trophy case with the awards in it, and a notebook behind them
 * (`awards/`); and then the kitchen, some places and music
 * (`next/chain/Chain.tsx`), all of it moved on by the page's scrolling. In the
 * open space above the film, the roll's photos trail the pointer
 * (`photoTrail.tsx`). The first few parts drift in one after another once the
 * section's header has settled (`data-cards-revealed`); on the stacked page
 * they're simply there.
 */

const MAX_WIDTH = "72rem";

function About({ active }: CardOptions) {
  return (
    <div className="flex flex-col gap-14 px-[3%] pb-6">
      <div className="relative">
        {/* the photo trail's ground: the screen's full width, from the top of
            the screen (it reaches far up, and the section's scrolling view
            clips it there) down across the gap to the film's top edge. The
            photos keep clear of the title and the intro (`data-trail-avoid`). */}
        <PhotoTrail className="absolute -top-[150vh] -bottom-14 left-[calc(50%-50vw)] w-screen" />
        {/* TODO — user: the intro, in your own words */}
        <div
          data-trail-avoid
          className="about-in relative mx-auto max-w-[46rem] space-y-4 font-mono text-lg leading-relaxed text-white/85 md:text-xl"
          style={{ "--i": 0 } as CSSProperties}
        >
          <p>
            Hey there! I&apos;m Jayden, a {PROFILE.program} student at the{" "}
            <a href={PROFILE.schoolUrl} target="_blank" rel="noreferrer" className="school-mark whitespace-nowrap">
              {PROFILE.school}
              <Image src={crest} alt="" className="school-crest ml-1.5" />
            </a>
            . I like to build, and above all I like to learn! I love software like researching ML and
            AI, hardware like PCB design and soldering, and also the lower level systems and embedded
            firmware that live in between.
          </p>
          <p>
            Away from the desk I&apos;m on a tennis court, training MMA, or in the kitchen.
          </p>
        </div>
      </div>
      {/* (`--hold`: how many windows of the scrolling the last part's over the
          notebook for) */}
      <div className={pen.variable} style={{ "--hold": HOLD } as CSSProperties}>
        <Passage active={active} hold={HOLD} />
        <Chain />
      </div>
    </div>
  );
}

export function aboutCards(opts: CardOptions): SectionCard[] {
  return [
    {
      key: "about",
      title: "",
      body: <About {...opts} />,
      maxWidth: MAX_WIDTH,
      bare: true,
      fitContent: true,
      ownEntrance: true,
    },
  ];
}

"use client";

import type { ReactNode } from "react";
import { useChoice, type Text } from "../site/souvenir/choice";
import NameArt from "./name/NameArt";

/** how tall each way of laying them out is, px, on anything as wide as the desk */
export const WORDS_H: Record<Text, number> = { under: 187, beside: 146, line: 104, stack: 104 };

const HI = (
  <h2 id="after-desk" className="shrink-0">
    <span className="sr-only">Hi!</span>
    <NameArt text="Hi!" />
  </h2>
);
const WORK = "Like my work?";
const BUILD = "Let's build something together!";

/** an invitation, on one line or two */
const Invite = ({ two = false, className }: { two?: boolean; className: string }) => (
  <p className={`font-screen leading-[1.1] whitespace-nowrap text-white/80 ${className}`}>
    {WORK}
    {two ? <br /> : " "}
    {BUILD}
  </p>
);
/** what Jayden's looking for: update the term once it's filled */
const Open = ({ className }: { className: string }) => (
  <p className={`font-screen leading-[1.1] whitespace-nowrap text-white/65 ${className}`}>
    <span className="text-[var(--glow)]">#opentowork</span> · Looking for a Summer 2027 internship
  </p>
);

/** the ways to lay them out, being tried (`choice.ts`) */
const LAYOUTS: Record<Text, ReactNode> = {
  under: (
    <>
      {HI}
      <Invite className="mt-[18px] text-[1.75rem]" />
      <Open className="mt-2.5 text-[1.375rem]" />
    </>
  ),
  beside: (
    <>
      <div className="flex items-end gap-7">
        {HI}
        <Invite two className="pb-1 text-[1.75rem]" />
      </div>
      <Open className="mt-[18px] text-[1.375rem]" />
    </>
  ),
  line: (
    <div className="flex items-end gap-6">
      {HI}
      <div className="pb-1">
        <Invite className="text-[1.375rem]" />
        <Open className="mt-2 text-[1.1875rem]" />
      </div>
    </div>
  ),
  stack: (
    <div className="flex items-end gap-6">
      {HI}
      <div className="pb-1">
        <Invite two className="text-[1.75rem]" />
        <Open className="mt-2 text-[1.1875rem]" />
      </div>
    </div>
  ),
};

/**
 * The sign-off's words: a "Hi!" in pixel-art objects like the hero name
 * (`NameArt`), then, in the desk screens' face (VT323, `font-screen`, as their
 * `/projects`-style labels), an invitation and what Jayden's looking for, with
 * `#opentowork` in the one light (`--glow`).
 */
export default function SignOffWords() {
  const { text } = useChoice();
  return <div className="flex flex-col items-start text-left">{LAYOUTS[text]}</div>;
}

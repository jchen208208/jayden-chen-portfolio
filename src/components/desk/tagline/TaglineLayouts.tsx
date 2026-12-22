import type { ReactNode } from "react";
import { PROFILE } from "@/lib/site";
import BallArt from "./BallArt";

/**
 * Dev only: ways to set the two lines under the hero name, on trial on the
 * dev panel (`name/NameDevPanel`). All still — how they come in is for once
 * one's picked. Then its arrangement moves into `HeroTagline`, and this goes.
 */
export type TaglineLayout = "stacked" | "rules" | "lockup" | "branch" | "line" | "flanks" | "columns";

const [program, school] = PROFILE.studyShort.split(" @ ");
const [ai, embedded] = PROFILE.focus.split(" × ");

const Ball = () => (
  <span className="tl-ball">
    <span className="sr-only">@</span>
    <BallArt sprite="up" />
  </span>
);
const Study = () => (
  <>
    {program} <Ball /> {school}
  </>
);
const Focus = () => (
  <>
    {ai} <span className="tl-x">×</span> {embedded}
  </>
);

/** letters spread evenly across the whole width */
const Spread = ({ text }: { text: string }) => (
  <>
    <span className="sr-only">{text}</span>
    <span aria-hidden className="tll-spread">
      {[...text].map((c, i) => (
        <span key={i} className={c === "×" ? "tl-x" : undefined}>
          {c === " " ? "\u00a0" : c}
        </span>
      ))}
    </span>
  </>
);

const LAYOUTS: Record<TaglineLayout, ReactNode> = {
  // one over the other
  stacked: (
    <>
      <p className="tl-line-1">
        <Study />
      </p>
      <p className="tl-line-2">
        <Focus />
      </p>
    </>
  ),
  // the second line held between two hairlines, as wide as the first
  rules: (
    <>
      <p className="tl-line-1">
        <Study />
      </p>
      <p className="tl-line-2 tll-ruled">
        <span>
          <Focus />
        </span>
      </p>
    </>
  ),
  // the second line in small spaced capitals, exactly as wide as the first
  lockup: (
    <>
      <p className="tl-line-1">
        <Study />
      </p>
      <p className="tl-line-2">
        <Spread text={PROFILE.focus} />
      </p>
    </>
  ),
  // the program, forking into the two areas
  branch: (
    <>
      <p className="tl-line-1">
        <Study />
      </p>
      <span aria-hidden className="tll-fork" />
      <p className="tl-line-2 tll-pair">
        <span>{ai}</span> <span>{embedded}</span>
      </p>
    </>
  ),
  // all on one line, about as wide as the name
  line: (
    <>
      <p className="tl-line-1">
        <Study />
      </p>
      <span aria-hidden className="tll-bar" />
      <p className="tl-line-2">
        <Focus />
      </p>
    </>
  ),
  // the program in the middle, an area on either side
  flanks: (
    <>
      <p className="tl-line-2">{ai}</p>
      <span aria-hidden className="tll-bar" />
      <p className="tl-line-1">
        <Study />
      </p>
      <span aria-hidden className="tll-bar" />
      <p className="tl-line-2">{embedded}</p>
    </>
  ),
  // two short columns back to back
  columns: (
    <>
      <p className="tl-line-1">
        <span>{program}</span> <span>
          <Ball /> {school}
        </span>
      </p>
      <span aria-hidden className="tll-bar" />
      <p className="tl-line-2">
        <span>{ai}</span> <span>
          <span className="tl-x">×</span> {embedded}
        </span>
      </p>
    </>
  ),
};

export default function TaglineLayouts({ layout }: { layout: TaglineLayout }) {
  return <div className={`tl tll tll-${layout} font-title`}>{LAYOUTS[layout]}</div>;
}

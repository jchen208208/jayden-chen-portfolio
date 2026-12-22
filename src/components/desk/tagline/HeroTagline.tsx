"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { PROFILE } from "@/lib/site";
import { getChoice, SERVER_CHOICE, subscribe } from "../name/devChoice";
import { DESK_FILL } from "../pixel/palette";
import { toPaths } from "../sections/pixelArt";
import { bounceIn, PX, SPRITES, type Frame } from "./ball";
import "./tagline.css";

/**
 * The two lines under the hero name: where Jayden studies, then, smaller,
 * what he works on. As the name's last letters land, a tennis ball bounces in
 * along the top line (`ball.ts`), each word showing as it's hit, and ends up
 * in the line itself, standing in for its "@".
 *
 * The lines are plain text with the ball's place kept in them, so nothing
 * moves as it lands; in flight it's a picture laid over them. Everything
 * waits, hidden, for the ball, but only so long: if the page hasn't come
 * alive by then, its own CSS shows it (`tagline.css`).
 */
export default function HeroTagline() {
  if (process.env.NODE_ENV === "production") return <Tagline />;
  return <DevHeroTagline />;
}

/** in development, the dev panel's replay (`name/NameDevPanel`) plays this too */
function DevHeroTagline() {
  const { take } = useSyncExternalStore(subscribe, getChoice, () => SERVER_CHOICE);
  return <Tagline key={take} />;
}

/** when the ball sets off, ms after the first paint */
const START_MS = 1450;
/** how far behind the top line's words the ones under them show, ms */
const BEAT_MS = 180;
/** the top line's capitals' top, px from the line's (Chakra Petch at the size
 *  `tagline.css` sets it) */
const CAP = 6;

function Ball({ sprite }: { sprite: keyof typeof SPRITES }) {
  const rows = SPRITES[sprite];
  const w = rows[0].length;
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${w} ${rows.length}`}
      width={w * PX}
      height={rows.length * PX}
      shapeRendering="crispEdges"
    >
      {toPaths(rows, DESK_FILL).map(({ letter, d }) => (
        <path key={letter} d={d} fill={DESK_FILL[letter]} />
      ))}
    </svg>
  );
}

function Tagline() {
  const box = useRef<HTMLDivElement>(null);
  const [flying, setFlying] = useState<Frame | null>(null);

  useEffect(() => {
    const el = box.current;
    const place = el?.querySelector<HTMLElement>(".tl-ball");
    if (!el || !place) return;
    // reduced motion, or its wait ran out: it's all showing already
    if (getComputedStyle(place).opacity !== "0") return;

    const show = (e: HTMLElement) => {
      e.dataset.on = "";
    };
    const words = (line: number) => [...el.querySelectorAll<HTMLElement>(`.tl-line-${line} .tl-word`)];
    // the wait started with the first paint, so it's the clock
    const waited = Number(place.getAnimations()[0]?.currentTime ?? 0);
    const from = performance.now() + Math.max(0, START_MS - waited);

    let raf = 0;
    let plan: { run: ReturnType<typeof bounceIn>; due: { word: HTMLElement; at: number }[] } | null = null;
    // measured as it sets off, once the font's in
    const measure = () => {
      const top = words(1).map((word) => ({ word, l: word.offsetLeft, r: word.offsetLeft + word.offsetWidth }));
      const run = bounceIn(top, CAP, { x: place.offsetLeft, y: place.offsetTop });
      const under = (x: number) => {
        const i = top.findIndex(({ r }) => x <= r);
        return run.hits[i < 0 ? top.length - 1 : i];
      };
      return {
        run,
        due: [
          ...top.map(({ word }, i) => ({ word, at: run.hits[i] })),
          ...words(2).map((word) => ({ word, at: under(word.offsetLeft) + BEAT_MS })),
        ],
      };
    };

    let last = "";
    const tick = () => {
      const t = performance.now() - from;
      if (t >= 0) {
        plan ??= measure();
        for (const { word, at } of plan.due) if (t >= at) show(word);
        if (t >= plan.run.ms) {
          show(place);
          setFlying(null);
          return;
        }
        const next = plan.run.at(t);
        const key = `${next.sprite} ${next.x} ${next.y}`;
        if (key !== last) setFlying(next);
        last = key;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // the spaces are outside the words, so the text reads and copies whole
  const line = (text: string) =>
    text.split(" ").map((word, i) => (
      <span key={i}>
        {i > 0 && " "}
        {word === "@" ? (
          <span className="tl-ball">
            <span className="sr-only">@</span>
            <Ball sprite="up" />
          </span>
        ) : (
          <span className={word === "×" ? "tl-word tl-x" : "tl-word"}>{word}</span>
        )}
      </span>
    ));

  return (
    <div ref={box} className="tl font-title">
      <p className="tl-line-1">{line(PROFILE.studyShort)}</p>
      <p className="tl-line-2">{line(PROFILE.focus)}</p>
      {flying && (
        <span className="tl-flying" style={{ translate: `${flying.x}px ${flying.y}px` } as CSSProperties}>
          <Ball sprite={flying.sprite} />
        </span>
      )}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { PROFILE } from "@/lib/site";
import { END_MS, TAGLINE_MS } from "../intro";
import { bounceIn, type Frame } from "./ball";
import BallArt from "./BallArt";
import "./tagline.css";

/**
 * The line under the hero name: where Jayden studies, then, smaller, what he
 * works on. As the name starts dropping in, a tennis ball bounces in along it
 * (`ball.ts`): each word of the first half shows as it's hit, then the line
 * after them springs the ball back into its place among them, standing in for
 * their "@", and the second half comes out from behind the line.
 *
 * It's all plain text with the ball's place kept in it, so nothing moves as it
 * lands; in flight it's a picture laid over the text. Everything waits, hidden,
 * for the ball, but only so long: if the page hasn't come alive by then, its
 * own CSS shows it (`tagline.css`).
 */

/** the ball sets off at `TAGLINE_MS` and is home by `END_MS`. If the page comes
 *  alive late it goes that much faster, but never does its run in under this */
const LEAST_MS = 1500;
/** the second half's words: how long after the ball turns back the first one
 *  shows, and each one after it, ms */
const PUSH_MS = 70;
const PUSH_STAGGER_MS = 55;
/** the first half's capitals' top, px from the top of its line (Chakra Petch
 *  at the size `tagline.css` sets it) */
const CAP = 6;

export default function HeroTagline() {
  const box = useRef<HTMLDivElement>(null);
  const [flying, setFlying] = useState<Frame | null>(null);

  useEffect(() => {
    const el = box.current;
    const place = el?.querySelector<HTMLElement>(".hsub-ball");
    const bar = el?.querySelector<HTMLElement>(".hsub-bar");
    if (!el || !place || !bar) return;
    // reduced motion, or its wait ran out: it's all showing already
    if (getComputedStyle(place).opacity !== "0") return;

    // the wait started with the first paint, so it's the clock
    const waited = Number(place.getAnimations()[0]?.currentTime ?? 0);
    const off = Math.max(waited, TAGLINE_MS);
    const from = performance.now() + off - waited;
    const words = (half: string) => [...el.querySelectorAll<HTMLElement>(`${half} .hsub-word`)];

    // measured as it sets off, once the font's in
    const plan = () => {
      const study = words(".hsub-study");
      const edges = study.map((w) => ({ l: w.offsetLeft, r: w.offsetLeft + w.offsetWidth }));
      // the line's not there when the halves are stacked
      const post = bar.offsetWidth ? { x: bar.offsetLeft + bar.offsetWidth / 2, y: bar.offsetTop } : null;
      const run = bounceIn(edges, study[0].offsetTop + CAP, post, { x: place.offsetLeft, y: place.offsetTop });
      const cues = [
        ...study.map((w, i) => ({ at: run.hits[i], cue: () => (w.dataset.on = "") })),
        { at: run.hits[study.length - 1], cue: () => (bar.dataset.on = "") },
        { at: run.turn, cue: () => (bar.dataset.on = "hit") },
        ...words(".hsub-focus").map((w, i) => ({
          at: run.turn + PUSH_MS + i * PUSH_STAGGER_MS,
          cue: () => (w.dataset.on = ""),
        })),
        { at: run.ms, cue: () => (place.dataset.on = "") },
      ].sort((a, b) => a.at - b.at);
      return { run, cues };
    };

    let raf = 0;
    let playing: ReturnType<typeof plan> | null = null;
    let last = "";
    const tick = () => {
      const since = performance.now() - from;
      if (since >= 0) {
        playing ??= plan();
        const { run, cues } = playing;
        // where it is in its run, at whatever pace gets it home on time
        const t = (since * run.ms) / Math.max(END_MS - off, LEAST_MS);
        while (cues.length && t >= cues[0].at) cues.shift()!.cue();
        const next = t < run.ms ? run.at(t) : null;
        const key = next ? `${next.sprite} ${next.x} ${next.y}` : "";
        if (key !== last) setFlying(next);
        last = key;
        if (!next && !cues.length) return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div ref={box} className="hsub font-title">
      <p className="hsub-study">
        <Words text={PROFILE.studyShort} />
      </p>
      <span aria-hidden className="hsub-bar" />
      <p className="hsub-focus">
        <Words text={PROFILE.focus} />
      </p>
      {flying && (
        <span className="hsub-flying" style={{ translate: `${flying.x}px ${flying.y}px` }}>
          <BallArt sprite={flying.sprite} />
        </span>
      )}
    </div>
  );
}

/** a half's words, the ball in place of an "@" — the spaces outside them, so
 *  the text reads and copies whole */
function Words({ text }: { text: string }) {
  return text.split(" ").map((word, i) => (
    <span key={i}>
      {i > 0 && " "}
      {word === "@" ? (
        <span className="hsub-ball">
          <span className="sr-only">@</span>
          <BallArt sprite="up" />
        </span>
      ) : (
        <span className={word === "×" ? "hsub-word hsub-x" : "hsub-word"}>{word}</span>
      )}
    </span>
  ));
}

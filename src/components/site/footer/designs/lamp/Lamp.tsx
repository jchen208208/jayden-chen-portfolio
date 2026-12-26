"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type FocusEvent, type PointerEvent } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { PROFILE } from "@/lib/site";
import type { FigureHandle } from "../../cast/Figure";
import { NAMES, type Name } from "../../cast/sprites";
import { deck } from "../../cast/turns";
import type { DesignProps } from "../../FooterDesign";
import { toTop } from "../../toTop";
import { BOARD, OVER, PX, WORDS } from "./lampArt";
import { makeLamp, ROWS, type LampHandle, type Side } from "./lampStage";
import Wall, { Figures, GROUPS } from "./Wall";
import "./lamp.css";

/** where it is when nobody's pointing at anything: how to get in touch */
const HOME = 2;
/** where over a group the lamp hangs, px from its left */
const OVER_GROUP = 88;
/** the middle of where a figure stands, px from the left of that (`.ll-stand`) */
const MIDDLE = 59;
/** the canvas goes on past the shelf's end, for the light to (art px) */
const PAST = 20;

/** the mouse has to stay this long (ms) for the lamp to come, so it isn't
 *  sent for by one just passing over; and be gone this long for it to go back */
const MEANT = 130;
const GONE = 900;

/** the desk's lamp comes on as the top of the page is reached: this close to
 *  it (in windows), unless it hasn't been by this long after (ms) */
const CLOSE = 0.5;
const GIVE_UP = 4000;
/** the longest the page waits on this one (ms) */
const WAIT = 1000;

function lampOnArrival() {
  const done = () => {
    window.removeEventListener("scroll", look);
    window.clearTimeout(late);
    window.dispatchEvent(new Event("desk-lamp"));
  };
  const look = () => window.scrollY < window.innerHeight * CLOSE && done();
  const late = window.setTimeout(() => window.removeEventListener("scroll", look), GIVE_UP);
  window.addEventListener("scroll", look, { passive: true });
  look();
}

/* who's out, three of the ten: picked once, in the browser */
let picked: readonly Name[] | null = null;
const never = () => () => {};
const whosOut = (): readonly Name[] | null => {
  if (!picked) {
    const { next } = deck(NAMES);
    picked = GROUPS.map(() => next());
  }
  return picked;
};
const nobody = () => null;

/** how long the button says it's copied (ms) */
const SAY = 1600;

/**
 * A long low shelf under an anglepoise. Everything on it's grey — the words up
 * on the wall, the figurines standing among them — but for what the lamp's
 * over. It swings to whichever group is pointed at, and whoever's there wakes
 * up for their move; left alone, it goes back to how to get in touch. On the
 * way back to the top it goes out, and the one on the desk comes on.
 */
export default function Lamp({ copyright }: DesignProps) {
  const room = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const chain = useRef<HTMLButtonElement>(null);
  const post = useRef<HTMLDivElement>(null);
  const brightFigures = useRef<HTMLDivElement>(null);
  const brightWords = useRef<HTMLDivElement>(null);
  const groups = useRef<(HTMLDivElement | null)[]>([]);
  const stands = useRef<(HTMLDivElement | null)[]>([]);
  /** everybody twice: in grey, and in the light, always moving together */
  const grey = useRef<(FigureHandle | null)[]>([]);
  const gold = useRef<(FigureHandle | null)[]>([]);
  const lamp = useRef<LampHandle>(null);
  const timer = useRef<number>(undefined);
  const saying = useRef<number>(undefined);
  const [lit, setLit] = useState<number | null>(HOME);
  const [on, setOn] = useState(true);
  const [leaving, setLeaving] = useState(false);
  const [said, setSaid] = useState("");
  const reduced = usePrefersReducedMotion();
  const who = useSyncExternalStore(never, whosOut, nobody);

  const wake = useCallback((i: number) => {
    if (grey.current[i]?.play()) gold.current[i]?.play();
  }, []);

  useEffect(() => {
    const [box, cv, pull, figures, words] = [room.current, canvas.current, chain.current, brightFigures.current, brightWords.current];
    if (!box || !cv || !pull || !figures || !words) return;
    const made = makeLamp(cv, pull, [figures, words], {
      home: HOME,
      reduced,
      onLight: setLit,
      onOff: (now) => {
        setOn(now);
        if (now) setLeaving(false);
      },
      onArrive: wake,
      // the light on them from one side, or none: and nobody moves in the dark
      onSide: (i, side: Side) => {
        const el = stands.current[i];
        if (el) el.dataset.side = side;
        if (side === "lit") return;
        grey.current[i]?.stop();
        gold.current[i]?.stop();
      },
    });
    lamp.current = made;

    const lay = () => {
      const { left, width } = box.getBoundingClientRect();
      const from = (el: Element | null, more: number) => Math.round(((el?.getBoundingClientRect().left ?? 0) - left + more) / PX);
      const wide = Math.floor(width / PX);
      cv.width = wide + PAST;
      cv.style.width = `${cv.width * PX}px`;
      made.lay(from(post.current, 12), groups.current.map((g) => from(g, OVER_GROUP)), groups.current.map((g, i) => from(g, GROUPS[i].at + MIDDLE)), wide);
    };
    const sized = new ResizeObserver(lay);
    sized.observe(box);
    const seen = new IntersectionObserver(([e]) => !e.isIntersecting && made.reset());
    seen.observe(box);
    return () => {
      sized.disconnect();
      seen.disconnect();
      made.stop();
      lamp.current = null;
      window.clearTimeout(timer.current);
      window.clearTimeout(saying.current);
    };
  }, [reduced, wake, who]);

  const send = useCallback((to: number, wake: boolean, after: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => lamp.current?.aim(to, wake), after);
  }, []);
  const point = useCallback(
    (to: number | null, soon = false) => {
      if (to === null) window.clearTimeout(timer.current);
      else send(to, true, soon ? MEANT : 0);
    },
    [send],
  );
  const place = useCallback((i: number, el: HTMLDivElement | null) => {
    groups.current[i] = el;
  }, []);
  const inGrey = useCallback((i: number, f: FigureHandle | null) => {
    grey.current[i] = f;
  }, []);
  const inGold = useCallback((i: number, f: FigureHandle | null) => {
    gold.current[i] = f;
  }, []);
  const standing = useCallback((i: number, el: HTMLDivElement | null) => {
    stands.current[i] = el;
  }, []);

  /** the address, copied — for anyone whose mail link goes nowhere */
  const copy = async () => {
    let next = "Copied";
    try {
      await navigator.clipboard.writeText(PROFILE.email);
    } catch {
      next = "Can't copy";
    }
    setSaid(next);
    window.clearTimeout(saying.current);
    saying.current = window.setTimeout(() => setSaid(""), SAY);
  };

  const up = () => {
    let gone = false;
    const go = () => {
      if (gone) return;
      gone = true;
      toTop(reduced ? "instant" : "smooth");
      lampOnArrival();
    };
    window.clearTimeout(timer.current);
    if (!lamp.current?.leave(go)) return go();
    setLeaving(true);
    // however the lamp gets on, the page goes
    window.setTimeout(go, WAIT);
  };

  const words = { said, onCopy: copy };
  return (
    <div
      className="ll"
      data-leaving={(leaving && !on) || undefined}
      style={{ "--over": `${OVER * PX}px`, "--words": `${WORDS * PX}px`, "--board": `${BOARD * PX}px` } as CSSProperties}
      onPointerLeave={(e: PointerEvent) => e.pointerType === "mouse" && send(HOME, false, GONE)}
      onBlur={(e: FocusEvent) => !e.currentTarget.contains(e.relatedTarget) && send(HOME, false, GONE)}
    >
      <div ref={room} className="ll-room">
        <canvas ref={canvas} aria-hidden className="ll-lamp" height={ROWS} style={{ height: ROWS * PX }} />
        <div className="relative">
          {who && <Figures twin={false} who={who} figure={inGrey} stand={standing} />}
          {who && <Figures twin who={who} figure={inGold} ref={brightFigures} />}
          <Wall twin={false} {...words} onPoint={point} onTouch={(i) => lit === i && wake(i)} group={place} post={post} />
          <Wall twin {...words} ref={brightWords} />
        </div>
        <div aria-hidden className="ll-shelf" />
        {/* over the end of its chain, wherever that is (`lampStage`) */}
        <button ref={chain} type="button" aria-label="The footer's lamp" aria-pressed={on} onClick={() => lamp.current?.pull()} className="ll-chain" />
      </div>
      <div className="ll-foot">
        <p>{copyright}</p>
        <button type="button" onClick={up} className="ll-up">
          Back to top <span aria-hidden>↑</span>
        </button>
      </div>
    </div>
  );
}

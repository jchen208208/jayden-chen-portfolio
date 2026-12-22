"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { PROFILE } from "@/lib/site";
import { NAME_GREYS } from "../name/letters";
import { DESK_FILL } from "../pixel/palette";
import { toPaths } from "../sections/pixelArt";
import { ACTS, PX, type Act, type ActName, type Frame, type Layout, type Run } from "./paths";
import { SPRITES, type SpriteId } from "./sprites";

/**
 * The two lines under the hero name — where Jayden studies, then, smaller,
 * what he works on — and the little thing that brings them in (`paths.ts`),
 * which then parks beside them. Pointing at the lines sets it off again, and
 * it plays out once it's started.
 *
 * The lines are plain text, and the sprite is laid over them, so it never
 * moves them. Each word waits, hidden, for the sprite to reach it, but only
 * so long: if the page hasn't come alive by then, its own CSS shows it
 * (`tagline.css`).
 */

const INK: Record<string, string> = { ...DESK_FILL, ...NAME_GREYS };

/** the top line's capitals, top and foot, px from its top (Chakra Petch at
 *  the size `tagline.css` sets it) */
const CAPS = { cap: 6, base: 26 };

function Sprite({ id, className }: { id: SpriteId; className?: string }) {
  const rows = SPRITES[id];
  const w = Math.max(...rows.map((r) => r.length));
  return (
    <svg
      viewBox={`0 0 ${w} ${rows.length}`}
      width={w * PX}
      height={rows.length * PX}
      shapeRendering="crispEdges"
      className={className}
    >
      {toPaths(rows, INK).map(({ letter, d }) => (
        <path key={letter} d={d} fill={INK[letter]} />
      ))}
    </svg>
  );
}

/** `breath` only once it's parked: the picture its own takes turns with */
type Shown = Frame & { hit?: number | null; breath?: SpriteId };

export default function AnimatedTagline({ act: name }: { act: ActName }) {
  const reduced = usePrefersReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const act = useRef<Act | null>(null);
  const raf = useRef(0);
  const [frame, setFrame] = useState<Shown | null>(null);

  const words = (line: 1 | 2) => [...(box.current?.querySelectorAll<HTMLElement>(`[data-line="${line}"] .tl-word`) ?? [])];

  const park = useCallback(() => {
    if (act.current) setFrame(act.current.park);
  }, []);

  /** plays `run` out, then parks; `each` is told the time as it goes */
  const play = useCallback(
    (run: Run, delay: number, each?: (t: number) => void) => {
      const from = performance.now() + delay;
      let last = "";
      const tick = () => {
        const t = performance.now() - from;
        if (t >= run.ms) {
          raf.current = 0;
          each?.(Infinity);
          park();
          return;
        }
        if (t >= 0) {
          each?.(t);
          const next: Shown = { ...run.at(t), hit: run.hit?.(t) };
          const key = JSON.stringify(next);
          if (key !== last) setFrame(next);
          last = key;
        }
        raf.current = requestAnimationFrame(tick);
      };
      raf.current = requestAnimationFrame(tick);
    },
    [park],
  );

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const top = words(1);
      const layout: Layout = {
        ...CAPS,
        w: el.offsetWidth,
        h: el.offsetHeight,
        words: top.map((word) => ({ l: word.offsetLeft, r: word.offsetLeft + word.offsetWidth })),
      };
      act.current = ACTS[name](layout);
    };
    measure();

    const all = [...words(1), ...words(2)];
    // each word's own wait started with the first paint, so it's the clock
    const waited = Number(all[0]?.getAnimations()[0]?.currentTime ?? Infinity);
    const showing = all[0] ? getComputedStyle(all[0]).opacity !== "0" : true;
    if (reduced || showing) {
      raf.current = requestAnimationFrame(() => {
        raf.current = 0;
        park();
      });
    } else {
      const { load, shows, start } = act.current!;
      const due = [
        ...words(1).map((word) => ({ word, at: shows(word.offsetLeft) })),
        // the second line, a beat behind what's over it
        ...words(2).map((word) => ({ word, at: Math.min(load.ms, shows(word.offsetLeft) + 180) })),
      ];
      play(load, Math.max(0, start - waited), (t) => {
        for (const { word, at } of due) if (t >= at) word.dataset.on = "";
      });
    }

    // where it's parked follows the text, if the font arrives late or so
    const resize = new ResizeObserver(() => {
      measure();
      if (!raf.current) park();
    });
    resize.observe(el);
    return () => {
      resize.disconnect();
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    };
  }, [name, reduced, park, play]);

  const again = () => {
    if (reduced || raf.current || !act.current) return;
    play(act.current.hover, 0);
  };

  const line = (text: string, n: 1 | 2) => (
    <p className={`tl-line-${n}`} data-line={n}>
      {text.split(" ").map((word, i) => (
        // the spaces are outside the words, so the text reads and copies whole
        <span key={i}>
          {i > 0 && " "}
          <span className={["tl-word", word === "×" && "tl-x", n === 1 && frame?.hit === i && "tl-hit"].filter(Boolean).join(" ")}>
            {word}
          </span>
        </span>
      ))}
    </p>
  );

  return (
    <div ref={box} className="tl font-title" onPointerEnter={again}>
      {line(PROFILE.studyShort, 1)}
      {line(PROFILE.focus, 2)}
      {frame && (
        <span aria-hidden className="tl-stage">
          {frame.dots?.map((d, i) => (
            <span
              key={i}
              className="tl-dot"
              style={{ width: PX, height: PX, opacity: d.o, translate: `${d.x}px ${d.y}px` } as CSSProperties}
            />
          ))}
          <span
            className={frame.breath ? "tl-sprite tl-asleep" : "tl-sprite"}
            style={{ translate: `${frame.x}px ${frame.y}px` } as CSSProperties}
          >
            <Sprite id={frame.sprite} />
            {frame.breath && <Sprite id={frame.breath} />}
          </span>
        </span>
      )}
    </div>
  );
}
